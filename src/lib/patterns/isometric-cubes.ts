import { hexToOklab, oklabToHex } from '../engine/color';
import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 20, step: 1, default: 6 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0 };
const DENSITY: NumberParamDef = { type: 'number', min: 0.4, max: 1, step: 0.05, default: 1 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.25 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** OKLab lightness step between the top, left and right faces: reads as one light from the upper left. */
const SHADE = 0.11;
/** Brightest and darkest face lightness: the three levels shift together to fit, so pale and deep colors keep all three. */
const L_TOP = 0.97;
const L_BOTTOM = 0.16;
/** Share of each cube removed at gap 1, so the background shows as an even lattice between cubes. */
const SHRINK_MAX = 0.3;
/** At gap 0 every cube grows this share of its edge under its neighbours: no background hairlines. */
const EXTEND = 0.02;
/** Most cubes on one canvas, which bounds render time and file size: only extreme strips reach it (DEV-04). */
const MAX_CUBES = 4000;
/** Lowest and highest noise frequency of the color field, per shorter side. */
const FREQ_MIN = 0.35;
const FREQ_MAX = 1.1;
/** Strongest straight ramp under the noise of the field, per shorter side: bands that run across. */
const RAMP_MAX = 1.2;
/** Per-cube scatter of the color field at variation 1, as a share of its range: a loose mosaic. */
const DITHER_MAX = 1;
/** Noise frequency of the field that decides which cubes go missing: holes in a few clusters. */
const HOLE_FREQ = 1.6;
/** Weight of per-cube chance against the clustering noise when cubes go missing. */
const HOLE_SCATTER = 0.5;

/** The three faces of one cube, already cut to the canvas. `band` indexes the pattern colors. */
export interface Cube {
	/** The whole hexagon, painted in the left face's shade under the other two faces. */
	base: Point[];
	/** Right half of the hexagon, under the top face, so no seam shows between the faces. */
	right: Point[];
	top: Point[];
	band: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Rank of each value from 0 (lowest) to 1 (highest); ties keep their order. */
function ranks(values: readonly number[]): number[] {
	const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b] || a - b);
	const out = new Array<number>(values.length);
	const last = Math.max(1, values.length - 1);
	order.forEach((i, k) => (out[i] = k / last));
	return out;
}

/**
 * Geometry of the cubes, row by row, every face cut to the canvas. It depends only on the canvas
 * size, the params and the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Cube[] {
	const gap = Number(params.gap);
	const density = Number(params.density);
	const variation = Number(params.variation);

	// Seed: exactly 7 draws, in this order, before anything the params touch.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();
	const ditherSeed = (rng() * 2 ** 32) >>> 0;
	const holes = createNoise2D((rng() * 2 ** 32) >>> 0);
	const holeSeed = (rng() * 2 ** 32) >>> 0;
	const [dx, dy] = [ramp * Math.cos(angle), ramp * Math.sin(angle)];

	// Cubes are pointy hexagons on a honeycomb: `pitch` is the width of one cube, `edge` its
	// side. The pitch follows the shorter side, so wider screens show more cubes (DEV-05).
	const unit = Math.min(width, height);
	const rowRatio = Math.sqrt(3) / 2;
	const target = Math.max(
		unit / Number(params.count),
		Math.sqrt((width * height) / (MAX_CUBES * rowRatio))
	);
	const n = Math.max(1, Math.round(width / target));
	const pitch = width / n;
	const edge = pitch / Math.sqrt(3);
	const rowPitch = 1.5 * edge;
	// Rows centred vertically, so the top and bottom edges cut the same way.
	const rows = Math.ceil((height / 2 + edge) / rowPitch);

	const scale = gap > 0 ? 1 - SHRINK_MAX * gap : 1 + EXTEND;
	const r = edge * scale;
	const h = (r * Math.sqrt(3)) / 2;
	// Corners: top, upper right, lower right, bottom, lower left, upper left.
	const hex: Point[] = [
		[0, -r],
		[h, -r / 2],
		[h, r / 2],
		[0, r],
		[-h, r / 2],
		[-h, -r / 2]
	];
	const [T, UR, LR, B, , UL] = hex;
	const C: Point = [0, 0];
	const shapes = { base: hex, right: [C, T, UR, LR, B], top: [C, UL, T, UR] };

	const slots: { x: number; y: number; scatter: number; chance: number }[] = [];
	const values: number[] = [];
	const holeValues: number[] = [];
	for (let m = -rows; m <= rows; m++) {
		const y = height / 2 + m * rowPitch;
		const odd = Math.abs(m) % 2 === 1;
		for (let k = odd ? 0 : -1; k <= n; k++) {
			const x = (k + (odd ? 0 : 0.5)) * pitch;
			if (x + h < 0 || x - h > width || y + r < 0 || y - r > height) continue;
			// Per-cube draws from the grid position, so they do not depend on the drawing order.
			const hash = (Math.imul(k + 7, 0x9e3779b1) ^ Math.imul(m + 7919, 0x85ebca77)) >>> 0;
			const scatter = 2 * mulberry32(ditherSeed ^ hash)() - 1;
			const chance = mulberry32(holeSeed ^ hash)();
			const [u, v] = [x / unit, y / unit];
			values.push(noise(u * freq, v * freq) + u * dx + v * dy);
			holeValues.push(
				HOLE_SCATTER * chance +
					(1 - HOLE_SCATTER) * (0.5 + 0.5 * holes(u * HOLE_FREQ, v * HOLE_FREQ))
			);
			slots.push({ x, y, scatter, chance });
		}
	}

	// Ranks turn the field into even shares: every color gets a fifth of the cubes, in field
	// order, so neighbouring palette colors meet; the scatter loosens the borders between them.
	const range = Math.max(...values) - Math.min(...values);
	const dither = DITHER_MAX * variation * range;
	const bands = ranks(values.map((value, i) => value + dither * slots[i].scatter)).map((rank) =>
		Math.min(COLORS - 1, Math.floor(rank * COLORS))
	);
	const kept = ranks(holeValues);

	const cubes: Cube[] = [];
	slots.forEach(({ x, y }, i) => {
		if (density < 1 && kept[i] >= density) return;
		const place = (points: Point[]) =>
			clipPolygon(
				points.map(([px, py]) => [x + px, y + py] as Point),
				width,
				height
			);
		const base = place(shapes.base);
		if (base.length === 0) return;
		cubes.push({ base, right: place(shapes.right), top: place(shapes.top), band: bands[i] });
	});
	return cubes;
}

/**
 * Isometric cubes on a honeycomb, each built from three rhombi in three levels of lightness, the
 * colors following a smooth field across the canvas (catalog #23).
 */
const isometricCubes: PatternModule = {
	id: 'isometric-cubes',
	name: 'Isometric cubes',
	category: 'geometry',
	params: { count: COUNT, gap: GAP, density: DENSITY, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		// Three lightness levels per color in OKLab, shifted together so the brightest stays
		// below white and the darkest above black: pale and deep colors keep all three faces.
		// Order per color: left (base), right, top.
		const fills = colors.map((color) => {
			const c = hexToOklab(color.slice(1));
			const shift = Math.min(0, L_TOP - (c.L + SHADE)) + Math.max(0, L_BOTTOM - (c.L - SHADE));
			return [0, -1, 1].map((level) => `#${oklabToHex({ ...c, L: c.L + shift + level * SHADE })}`);
		});
		// One path per face and color: layer by layer, bases first, so the faces of a cube never
		// show a seam and the file stays small.
		const paths = [0, 1, 2].map(() => colors.map(() => ''));
		for (const { base, right, top, band } of layout(width, height, params, rng)) {
			paths[0][band] += polygonPath(base);
			if (right.length > 0) paths[1][band] += polygonPath(right);
			if (top.length > 0) paths[2][band] += polygonPath(top);
		}
		let out = el('rect', { width, height, fill: background });
		paths.forEach((layer, face) =>
			layer.forEach((d, band) => {
				if (d !== '') out += el('path', { d, fill: fills[band][face] });
			})
		);
		return out;
	}
};

export default isometricCubes;
