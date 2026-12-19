import { clipPolygon, polygonEl, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num, type AttrValue } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 6 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.8 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Row height of the site lattice as a share of the spacing: odd rows shift by half a spacing, so irregularity 0 gives a honeycomb. */
const ROW = Math.sqrt(3) / 2;
/** Largest shift of a site from its lattice point at irregularity 1, along each axis, as a share of the spacing (rows: of the row height): every site keeps to its own box, so the neighbour search below stays exact. */
const JITTER = 0.5;
/** Gap between cells at gap 1, as a share of the spacing. */
const GAP_MAX = 0.18;
/** At gap 0 each cell reaches this many pixels past its edge under its neighbour, so no hairline seam shows between them; the drawn gap is always this much narrower on each side. */
const SEAM = 0.5;
/** How far a corner is rounded back along each edge at softness 1, as a share of the spacing; never past half an edge, so softness 1 rounds most cells into pebbles. */
const ROUND = 0.5;
/** Weight of the smooth noise against each cell's own draw in its color: neighbouring cells lean towards neighbouring palette colors, like a riverbed sorted by the current. */
const FIELD = 0.6;
/** Noise cycles of that field across the shorter side. */
const FIELD_SCALE = 1.2;
/** Largest distance of a flattened curve from the true one, in pixels, for cells cut at an edge. */
const FLAT = 0.05;
/** Lattice spacings around the canvas whose cells are built: each site keeps to its own tile of the lattice and the tiles fill the plane, so no circle free of sites is 2.5 spacings across, and a cell lies within 1.25 spacings of its site and 1.9 of its lattice point. */
const MARGIN = 2;
/** Lattice columns and rows searched for neighbours on each side: Voronoi neighbours lie within 2.5 spacings (see MARGIN), which these cover with the jitter boxes above. */
const RING_X = 3;
const RING_Y = 4;
/** Most cells on one canvas, which bounds render time and file size: only Custom strips past about 3:1 at the top densities, or past 20:1 at the default one, reach it (DEV-04). */
const MAX_CELLS = 850;

/** One cell after the gap: a convex polygon, in order, that may reach past the canvas. `band` indexes the pattern colors. */
export interface Cell {
	corners: Point[];
	band: number;
}

/** Geometry of the cells: the lattice spacing, which scales the rounding, and every cell that reaches the canvas. */
export interface Layout {
	spacing: number;
	cells: Cell[];
}

interface Site {
	x: number;
	y: number;
	/** Smooth part plus own part of the color pick, about -1 to 1. */
	pick: number;
}

/** Independent stream of one lattice point, so a site keeps its draws when the canvas grows. */
const streamAt = (base: number, i: number, j: number) =>
	mulberry32((base ^ Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca6b)) >>> 0);

/** A corner of a cell under construction, and the site whose bisector made the edge that starts there (-1: the starting box). */
interface Corner {
	at: Point;
	edge: number;
}

/** The part of a convex polygon where ux · x + uy · y <= c; the new edge belongs to `site`. */
function cut(poly: Corner[], ux: number, uy: number, c: number, site: number): Corner[] {
	const out: Corner[] = [];
	for (let k = 0; k < poly.length; k++) {
		const a = poly[k];
		const [ax, ay] = a.at;
		const [bx, by] = poly[(k + 1) % poly.length].at;
		const da = c - ux * ax - uy * ay;
		const db = c - ux * bx - uy * by;
		if (da >= 0) out.push(a);
		if (da >= 0 !== db >= 0) {
			const t = da / (da - db);
			// Leaving the half-plane starts the new edge; entering it continues the old one.
			out.push({ at: [ax + (bx - ax) * t, ay + (by - ay) * t], edge: da >= 0 ? site : a.edge });
		}
	}
	return out;
}

/**
 * Geometry of the cells. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const irregularity = Number(params.irregularity);

	// Seed: exactly 4 draws, in this order, before anything the params touch. Every lattice point
	// then reads its own stream, so irregularity only scales the same shifts.
	const phaseX = rng();
	const phaseY = rng();
	const base = (rng() * 2 ** 32) >>> 0;
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);

	// Cells follow the shorter side, so wider screens show more cells, not wider ones (DEV-05).
	const unit = Math.min(width, height);
	const spacing = Math.max(
		unit / Number(params.density),
		Math.sqrt((width * height) / (MAX_CELLS * ROW))
	);
	const rowHeight = spacing * ROW;
	const shift = irregularity * JITTER;
	// Half the gap: each cell moves back this far from every edge, and the seam overlap less.
	const half = (Number(params.gap) * GAP_MAX * spacing) / 2;

	const i0 = Math.floor(-MARGIN - phaseX) - RING_X;
	const i1 = Math.ceil(width / spacing + MARGIN) + RING_X;
	const j0 = Math.floor(-MARGIN / ROW - phaseY) - RING_Y;
	const j1 = Math.ceil((height + MARGIN * spacing) / rowHeight) + RING_Y;
	const cols = i1 - i0 + 1;
	const sites: Site[] = [];
	for (let j = j0; j <= j1; j++) {
		for (let i = i0; i <= i1; i++) {
			const next = streamAt(base, i, j);
			const x = (i + phaseX + (j & 1) / 2) * spacing;
			const y = (j + phaseY) * rowHeight;
			// The smooth part reads the lattice point, so irregularity does not recolor the cells.
			const field = fbm2D(noise, (x / unit) * FIELD_SCALE, (y / unit) * FIELD_SCALE, 2);
			sites.push({
				x: x + shift * spacing * (2 * next() - 1),
				y: y + shift * rowHeight * (2 * next() - 1),
				pick: FIELD * field + (1 - FIELD) * (2 * next() - 1)
			});
		}
	}
	const indexAt = (i: number, j: number) => (j - j0) * cols + (i - i0);
	/** Cuts `poly` by the bisector of sites p and q moved `by` towards p; the new edge belongs to q. */
	const cutBy = (poly: Corner[], p: Site, q: number, by: number) => {
		const { x, y } = sites[q];
		const d = Math.hypot(x - p.x, y - p.y);
		const [ux, uy] = [(x - p.x) / d, (y - p.y) / d];
		return cut(poly, ux, uy, ux * p.x + uy * p.y + d / 2 - by, q);
	};

	// Each cell starts as a box around its site and is cut by the half-planes of its neighbours,
	// nearest first, until no farther neighbour can reach it. Every edge remembers its neighbour.
	// The gap comes later, so it changes neither which cells touch nor which cells are found.
	const found: { corners: Corner[]; site: number }[] = [];
	const box = MARGIN * spacing;
	for (let j = j0 + RING_Y; j <= j1 - RING_Y; j++) {
		for (let i = i0 + RING_X; i <= i1 - RING_X; i++) {
			const p = sites[indexAt(i, j)];
			const near: { d: number; site: number }[] = [];
			for (let dj = -RING_Y; dj <= RING_Y; dj++) {
				for (let di = -RING_X; di <= RING_X; di++) {
					const site = indexAt(i + di, j + dj);
					const d = Math.hypot(sites[site].x - p.x, sites[site].y - p.y);
					if (d > 1e-9) near.push({ d, site });
				}
			}
			near.sort((a, b) => a.d - b.d);
			let poly: Corner[] = [
				{ at: [p.x - box, p.y - box], edge: -1 },
				{ at: [p.x + box, p.y - box], edge: -1 },
				{ at: [p.x + box, p.y + box], edge: -1 },
				{ at: [p.x - box, p.y + box], edge: -1 }
			];
			let far = box * Math.SQRT2;
			for (const { d, site } of near) {
				if (d / 2 + SEAM >= far) break;
				// The site itself stays inside every cut, so the cell never vanishes.
				poly = cutBy(poly, p, site, -SEAM);
				far = Math.max(...poly.map(({ at: [x, y] }) => Math.hypot(x - p.x, y - p.y)));
			}
			const xs = poly.map(({ at }) => at[0]);
			const ys = poly.map(({ at }) => at[1]);
			if (Math.max(...xs) <= 0 || Math.min(...xs) >= width) continue;
			if (Math.max(...ys) <= 0 || Math.min(...ys) >= height) continue;
			found.push({ corners: poly, site: indexAt(i, j) });
		}
	}

	// Colors by rank of the pick, so each palette color covers about a fifth of the cells. Then,
	// in order, a cell whose color an earlier neighbour already has takes the nearest free one, so
	// touching cells stay apart at gap 0 and the field still sorts the colors. Where it can, it also
	// leaves the colors of its later neighbours alone, so one change does not recolor a long trail
	// of cells after it when the irregularity slider moves.
	const cellOf = new Map(found.map(({ site }, k) => [site, k]));
	const neighbours = found.map(({ corners }) =>
		corners.map(({ edge }) => cellOf.get(edge)).filter((n) => n !== undefined)
	);
	const pickOf = (k: number) => sites[found[k].site].pick;
	const byPick = found.map((_, k) => k).sort((a, b) => pickOf(a) - pickOf(b));
	const bands = new Array<number>(found.length);
	byPick.forEach((k, rank) => (bands[k] = Math.floor((rank * COLORS) / found.length)));
	/** The color nearest cell k's own that none of its earlier neighbours (or none at all) has, or -1. */
	const nearest = (k: number, all: boolean) => {
		const taken = new Set(neighbours[k].filter((n) => all || n < k).map((n) => bands[n]));
		const steps = [0, -1, 1, -2, 2, -3, 3, -4, 4];
		return steps.map((s) => bands[k] + s).find((b) => b >= 0 && b < COLORS && !taken.has(b)) ?? -1;
	};
	found.forEach((_, k) => {
		const free = nearest(k, false);
		if (free === bands[k] || free < 0) return;
		const clear = nearest(k, true);
		bands[k] = clear >= 0 ? clear : free;
	});

	// The gap: each cell moves back from every edge, which is the same cell as cutting by every
	// neighbour moved back, as farther neighbours stay out of reach. The canvas border never moves:
	// the frame simply crops the cells. At gap 0 the cells keep their SEAM overlap as they are.
	// Starting-box edges (-1) only survive on canvases a few pixels wide, where SEAM beats spacing.
	const cells: Cell[] = [];
	found.forEach(({ corners, site }, k) => {
		let poly = corners;
		for (const { edge } of half > 0 ? corners : []) {
			if (edge >= 0) poly = cutBy(poly, sites[site], edge, half - SEAM);
		}
		if (poly.length >= 3) cells.push({ corners: poly.map(({ at }) => at), band: bands[k] });
	});
	return { spacing, cells };
}

/**
 * One cell with its corners rounded `round` pixels back along each edge (at most half an edge) by
 * quadratic curves. A cell inside the canvas keeps its curves; a cell at an edge is flattened
 * within FLAT and cut there, so nothing is drawn outside the viewBox (ENG-01). The curves stay
 * inside the convex cell, as their control points are its corners.
 */
function stone(
	corners: readonly Point[],
	round: number,
	width: number,
	height: number,
	attrs: Record<string, AttrValue>
): string {
	const n = corners.length;
	if (round <= 0) return polygonEl(corners, width, height, attrs);
	const pieces = corners.map((c, k): [Point, Point, Point] => {
		const toward = (q: Point): Point => {
			const length = Math.hypot(q[0] - c[0], q[1] - c[1]);
			const s = length > 0 ? Math.min(round, length / 2) / length : 0;
			return [c[0] + (q[0] - c[0]) * s, c[1] + (q[1] - c[1]) * s];
		};
		return [toward(corners[(k + n - 1) % n]), c, toward(corners[(k + 1) % n])];
	});
	if (corners.every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height)) {
		const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
		let d = `M${at(pieces[0][0])}`;
		let last = at(pieces[0][0]);
		for (const [a, c, b] of pieces) {
			if (at(a) !== last) d += `L${at(a)}`;
			last = at(b);
			d += `Q${at(c)} ${last}`;
		}
		return el('path', { d: `${d}Z`, ...attrs });
	}
	const outline: Point[] = [];
	for (const [a, c, b] of pieces) {
		const bend = Math.hypot(a[0] - 2 * c[0] + b[0], a[1] - 2 * c[1] + b[1]);
		const steps = Math.max(1, Math.ceil(Math.sqrt(bend / (4 * FLAT))));
		for (let s = 0; s <= steps; s++) {
			const t = s / steps;
			const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
			outline.push([u * a[0] + v * c[0] + w * b[0], u * a[1] + v * c[1] + w * b[1]]);
		}
	}
	const clipped = clipPolygon(outline, width, height);
	return clipped.length < 3 ? '' : el('path', { d: polygonPath(clipped), ...attrs });
}

/**
 * A plane divided into irregular cells around seeded points, each cell the area closest to its
 * point: like living cells, or river stones when the corners are rounded (catalog #19).
 */
const voronoi: PatternModule = {
	id: 'voronoi',
	name: 'Voronoi',
	category: 'organic',
	params: { density: DENSITY, irregularity: IRREGULARITY, gap: GAP, softness: SOFTNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { spacing, cells } = layout(width, height, params, rng);
		const round = Number(params.softness) * ROUND * spacing;
		let out = el('rect', { width, height, fill: background });
		for (const { corners, band } of cells) {
			out += stone(corners, round, width, height, { fill: colors[band] });
		}
		return out;
	}
};

export default voronoi;
