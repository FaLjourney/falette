import { hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { polygonEl, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 20, step: 1, default: 8 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. The background leads the ramp, as in gradient.ts, so the dark variant keeps a dark end. */
const COLORS = 5;
/** Largest shift of a grid point at irregularity 1, along each axis, as a share of the cell: below 0.5, so rows and columns never cross and every quad stays a simple polygon. */
const JITTER = 0.42;
/** Height of the relief at each grid point, either way, as a share of the cell: the folds that light and shade the facets. */
const RELIEF = 0.5;
/** Share of the way to white (facing the light) or black (facing away) per unit of tilt, at variation 1: light colors darken more than they lighten, so no facet burns out. */
const SHADE = 0.6;
/** Share of that shading left at variation 0, so the triangles still read on a flat ramp. */
const SHADE_MIN = 0.15;
/** Largest shift of one facet along the ramp at variation 1, either way, as a share of the ramp. */
const TINT = 0.08;
/** Strength of the noise that bends the ramp, as a share of the ramp. */
const WARP = 0.18;
/** Noise cycles of that bend across the shorter side. */
const WARP_SCALE = 1.1;
/** Each facet reaches this many pixels past its edges under its neighbours, so no hairline seam shows between them. */
const SEAM = 0.5;
/** Longest corner of a grown facet, as a multiple of SEAM: sharper corners are bevelled, so slivers grow no spikes. */
const MITER = 2;
/** Most quads on one canvas, which bounds render time and file size: only Custom strips past about 6:1 at the top densities reach it (DEV-04). */
const MAX_QUADS = 2400;

/** One triangle of the plane. `t` is its place on the ramp: 0 the background, 1 the last pattern color. `shade` is its tilt towards the light, about -1 to 1. */
export interface Facet {
	corners: [Point, Point, Point];
	t: number;
	shade: number;
}

/** Geometry of the plane: the ramp line from its background end to its far end, and every facet. */
export interface Layout {
	ramp: [Point, Point];
	facets: Facet[];
}

/** Independent stream of one grid position, so a point keeps its draws when the grid grows. */
const streamAt = (base: number, i: number, j: number) =>
	mulberry32((base ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca6b)) >>> 0);

/** Twice the signed area of the triangle p, q, r: positive for every facet of the grid. */
const cross = (p: Point, q: Point, r: Point) =>
	(q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);

const dist2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/**
 * Geometry of the facets. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const irregularity = Number(params.irregularity);
	const variation = Number(params.variation);

	// Seed: exactly 4 draws, in this order, before anything the params touch. Every grid position
	// then reads its own stream, so irregularity and variation only scale the same draws.
	const angle = 2 * Math.PI * rng();
	const light = 2 * Math.PI * rng();
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const base = (rng() * 2 ** 32) >>> 0;

	// Cells follow the shorter side, so wider screens show more facets, not wider ones (DEV-05).
	const unit = Math.min(width, height);
	let target = unit / Number(params.density);
	if ((width / target) * (height / target) > MAX_QUADS)
		target = Math.sqrt((width * height) / MAX_QUADS);
	const cols = Math.max(1, Math.round(width / target));
	const rows = Math.max(1, Math.round(height / target));
	const cw = width / cols;
	const ch = height / rows;

	// Points on the edges move only along them and the corners stay put, so the triangles tile the
	// canvas exactly and nothing reaches past it (ENG-01).
	const points: Point[] = [];
	const heights: number[] = [];
	const quadDraws: number[][] = [];
	const shift = irregularity * JITTER;
	for (let j = 0; j <= rows; j++) {
		for (let i = 0; i <= cols; i++) {
			const next = streamAt(base, i, j);
			const dx = shift * (2 * next() - 1);
			const dy = shift * (2 * next() - 1);
			points.push([
				i === 0 || i === cols ? i * cw : (i + dx) * cw,
				j === 0 || j === rows ? j * ch : (j + dy) * ch
			]);
			heights.push(RELIEF * ((cw + ch) / 2) * (2 * next() - 1));
			quadDraws.push([next(), next()]);
		}
	}

	// Ramp along the seed's direction across the whole canvas, bent by noise.
	const sx = Math.sin(angle);
	const sy = -Math.cos(angle);
	const extent = width * Math.abs(sx) + height * Math.abs(sy);
	const lx = Math.cos(light);
	const ly = Math.sin(light);
	const facet = (a: number, b: number, c: number, tint: number): Facet => {
		const [p, q, r] = [points[a], points[b], points[c]];
		const x = (p[0] + q[0] + r[0]) / 3;
		const y = (p[1] + q[1] + r[1]) / 3;
		const along = 0.5 + ((x - width / 2) * sx + (y - height / 2) * sy) / extent;
		const bend = WARP * fbm2D(noise, (x / unit) * WARP_SCALE, (y / unit) * WARP_SCALE, 2);
		const t = Math.min(1, Math.max(0, along + bend + variation * TINT * (2 * tint - 1)));
		// Normal of the facet lifted onto the relief; its sideways part along the light shades it.
		const [ux, uy, uz] = [q[0] - p[0], q[1] - p[1], heights[b] - heights[a]];
		const [vx, vy, vz] = [r[0] - p[0], r[1] - p[1], heights[c] - heights[a]];
		const nx = uy * vz - uz * vy;
		const ny = uz * vx - ux * vz;
		const nz = ux * vy - uy * vx;
		const shade = (nx * lx + ny * ly) / Math.hypot(nx, ny, nz);
		return { corners: [p, q, r], t, shade };
	};

	// Each quad splits along its shorter diagonal, which avoids slivers; the seed breaks ties on the
	// even grid. A quad bent inwards has one diagonal inside it, which then wins.
	const facets: Facet[] = [];
	const at = (i: number, j: number) => j * (cols + 1) + i;
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
			const [pa, pb, pc, pd] = [points[a], points[b], points[c], points[d]];
			const [tie, tint] = quadDraws[a];
			const ac = dist2(pa, pc);
			const bd = dist2(pb, pd);
			const acInside = cross(pa, pb, pc) > 0 && cross(pa, pc, pd) > 0;
			const bdInside = cross(pa, pb, pd) > 0 && cross(pb, pc, pd) > 0;
			const shorter = Math.abs(ac - bd) <= 1e-9 * (ac + bd) ? tie < 0.5 : ac < bd;
			if (!bdInside || (acInside && shorter)) {
				facets.push(facet(a, b, c, tint), facet(a, c, d, 1 - tint));
			} else {
				facets.push(facet(a, b, d, tint), facet(b, c, d, 1 - tint));
			}
		}
	}
	const half = extent / 2;
	return {
		ramp: [
			[width / 2 - sx * half, height / 2 - sy * half],
			[width / 2 + sx * half, height / 2 + sy * half]
		],
		facets
	};
}

/**
 * A facet grown by SEAM pixels on every side: each corner moves out along both edge normals,
 * mitred, or bevelled where the mitre would reach past MITER · SEAM.
 */
function grow(corners: readonly Point[]): Point[] {
	const n = corners.length;
	// Facets turn the positive way (see `cross`), so (dy, -dx) points out of each edge.
	const normals = corners.map(([x, y], k): Point => {
		const [qx, qy] = corners[(k + 1) % n];
		const length = Math.hypot(qx - x, qy - y) || 1;
		return [(qy - y) / length, (x - qx) / length];
	});
	const out: Point[] = [];
	for (let k = 0; k < n; k++) {
		const [ax, ay] = normals[(k + n - 1) % n];
		const [bx, by] = normals[k];
		const [x, y] = corners[k];
		const dot = ax * bx + ay * by;
		if (1 + dot >= 2 / MITER ** 2) {
			const s = SEAM / (1 + dot);
			out.push([x + (ax + bx) * s, y + (ay + by) * s]);
		} else {
			out.push([x + ax * SEAM, y + ay * SEAM], [x + bx * SEAM, y + by * SEAM]);
		}
	}
	return out;
}

/**
 * A plane broken into random triangles, each colored from a smooth ramp through the background and
 * the palette and lit like a folded surface (catalog #8).
 */
const lowPoly: PatternModule = {
	id: 'low-poly',
	name: 'Low-poly',
	category: 'geometry',
	params: { density: DENSITY, irregularity: IRREGULARITY, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const variation = Number(params.variation);
		const stops = [background, ...colors].map((color) => hexToOklab(color.slice(1)));
		const { ramp, facets } = layout(width, height, params, rng);
		// Under the facets lies the ramp itself: a preview scaled far down can leave hairlines between
		// facets narrower than SEAM, and there it shows a color close to theirs instead of the page.
		const [[x1, y1], [x2, y2]] = ramp;
		const body = [background, ...colors]
			.map((color, k) => el('stop', { offset: `${num((k / COLORS) * 100)}%`, 'stop-color': color }))
			.join('');
		const attrs = { gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 };
		// The ID comes from the gradient itself, so SVGs inlined on one page never borrow each other's.
		const id = `g${hashSeed(el('linearGradient', attrs, body)).toString(36)}`;
		let out =
			el('defs', {}, el('linearGradient', { id, ...attrs }, body)) +
			el('rect', { width, height, fill: `url(#${id})` });
		for (const { corners, t, shade } of facets) {
			const at = t * COLORS;
			const k = Math.min(Math.floor(at), COLORS - 1);
			const lab = mixOklch(stops[k], stops[k + 1], at - k);
			const s = (SHADE_MIN + (1 - SHADE_MIN) * variation) * SHADE * shade;
			lab.L += s * (s > 0 ? 1 - lab.L : lab.L);
			// Growing pushes edge facets past the canvas; polygonEl cuts them back (ENG-01).
			out += polygonEl(grow(corners), width, height, { fill: `#${oklabToHex(lab)}` });
		}
		return out;
	}
};

export default lowPoly;
