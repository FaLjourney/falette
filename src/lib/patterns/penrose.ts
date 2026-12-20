import { hexToOklab, oklabToHex } from '../engine/color';
import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 30, step: 1, default: 8 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.25 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.2 };
const STYLE: ChoiceParamDef = { type: 'choice', options: ['flow', 'facets'], default: 'flow' };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Step of the thin rhombs towards the background: the two tile shapes read apart in every palette, a 1-color one included, while keeping their color. */
const THIN_SHADE = 0.3;
/** Grout between tiles at gap 1, as a share of the edge: the 36 degree tips of thin rhombs still keep a visible body. */
const WALL_MAX = 0.16;
/** Pixels every tile reaches past its own outline, under its neighbours: at gap 0 no background hairline shows between tiles at any zoom. */
const SEAM = 0.4;
/** Mean tile area per squared edge: thick (sin 72°) and thin (sin 36°) rhombs mixed in the golden ratio. */
const MEAN_AREA = (Math.sin((2 * Math.PI) / 5) * 1.618034 + Math.sin(Math.PI / 5)) / 2.618034;
/** Most tiles on one canvas, which bounds render time and file size: only Custom strips past about 4:1 at the top counts reach it (DEV-04). */
const MAX_TILES = 5000;
/** Lowest noise frequency of the color field of flow, per shorter side: one broad flow. */
const FREQ_MIN = 0.35;
/** Highest noise frequency, on the same scale: a few patches, still several tiles wide at count 3. */
const FREQ_MAX = 1.1;
/** Strongest straight ramp under the noise of the field, per shorter side: bands that run across. */
const RAMP_MAX = 1.2;
/** Per-tile scatter of the color field at variation 1, as a share of its range: a loose mosaic. */
const DITHER_MAX = 1;
/** Share of facets tiles that take a random color at variation 1: the star motifs still show. */
const SWAP_MAX = 0.5;

/** The five grid directions of the pentagrid (de Bruijn), 72 degrees apart. */
const DIRS: readonly Point[] = [0, 1, 2, 3, 4].map((j) => [
	Math.cos((2 * Math.PI * j) / 5),
	Math.sin((2 * Math.PI * j) / 5)
]);

/** One rhomb, cut to the canvas. `band` indexes the pattern colors; `thin` picks the shaded fill. */
export interface Tile {
	points: Point[];
	band: number;
	thin: boolean;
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

/** A convex polygon moved inwards by `d` on every side (outwards when `d` is negative). */
function inset(points: readonly Point[], d: number): Point[] {
	const n = points.length;
	let area = 0;
	for (let i = 0; i < n; i++) {
		const [x0, y0] = points[i];
		const [x1, y1] = points[(i + 1) % n];
		area += x0 * y1 - x1 * y0;
	}
	const turn = area > 0 ? 1 : -1;
	// Inward unit normal of the side from point i to point i + 1.
	const normal = (i: number): Point => {
		const [x0, y0] = points[i];
		const [x1, y1] = points[(i + 1) % n];
		const length = Math.hypot(x1 - x0, y1 - y0) || 1;
		return [(-(y1 - y0) / length) * turn, ((x1 - x0) / length) * turn];
	};
	return points.map(([x, y], i) => {
		const a = normal((i + n - 1) % n);
		const b = normal(i);
		const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
		return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
	});
}

/**
 * Geometry of the tiling, every rhomb cut to the canvas. It depends only on the canvas size, the
 * params and the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Tile[] {
	const facets = params.style === 'facets';
	const variation = Number(params.variation);
	const gap = Number(params.gap);

	// Seed: exactly 10 draws, in this order, before anything the params touch.
	const turn = ((2 * Math.PI) / 5) * rng();
	const shifts = [rng(), rng(), rng(), rng()];
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();
	const tileSeed = (rng() * 2 ** 32) >>> 0;
	// Grid offsets that sum to zero give a true Penrose tiling; the seed picks which patch of it.
	const gamma = [...shifts, -shifts.reduce((sum, s) => sum + s, 0)];

	// The edge follows the shorter side, so wider screens show more tiles, not bigger ones
	// (DEV-05), up to MAX_TILES.
	const unit = Math.min(width, height);
	const edge = Math.max(
		unit / Number(params.count),
		Math.sqrt((width * height) / (MAX_TILES * MEAN_AREA))
	);
	const cos = Math.cos(turn);
	const sin = Math.sin(turn);
	const toCanvas = ([px, py]: Point): Point => [
		width / 2 + edge * (px * cos - py * sin),
		height / 2 + edge * (px * sin + py * cos)
	];

	// A tile vertex is P = Σ K_j e_j, about 2.5 z for grid point z, give or take the offsets: the
	// grid box is the canvas mapped back, with room for that slack.
	const margin = 3;
	const reach = Math.hypot(width, height) / 2 / edge / 2.5 + margin;
	const project = (j: number, x: number, y: number) => x * DIRS[j][0] + y * DIRS[j][1] + gamma[j];

	const slots: { points: Point[]; thin: boolean; key: number; facet: number }[] = [];
	const values: number[] = [];
	for (let r = 0; r < 5; r++) {
		for (let s = r + 1; s < 5; s++) {
			const [ar, br] = DIRS[r];
			const [as, bs] = DIRS[s];
			const det = ar * bs - br * as;
			const thin = s - r === 2 || s - r === 3;
			// Each of the five orientations of a shape gets its own facet color.
			const facet = s - r === 4 || s - r === 3 ? s : r;
			const lo = (j: number) => Math.floor(gamma[j] - reach);
			const hi = (j: number) => Math.ceil(gamma[j] + reach);
			for (let kr = lo(r); kr <= hi(r); kr++) {
				for (let ks = lo(s); ks <= hi(s); ks++) {
					// Where line kr of grid r crosses line ks of grid s.
					const u = kr - gamma[r];
					const v = ks - gamma[s];
					const x = (u * bs - v * br) / det;
					const y = (ar * v - as * u) / det;
					if (Math.hypot(x, y) > reach) continue;
					const K = [0, 1, 2, 3, 4].map((j) => Math.ceil(project(j, x, y)));
					K[r] = kr;
					K[s] = ks;
					let px = 0;
					let py = 0;
					K.forEach((k, j) => {
						px += k * DIRS[j][0];
						py += k * DIRS[j][1];
					});
					const corners: Point[] = [
						[px, py],
						[px + ar, py + br],
						[px + ar + as, py + br + bs],
						[px + as, py + bs]
					].map((p) => toCanvas(p as Point));
					// Every outline turns the same way, so tiles that overlap in one path stay filled.
					if (det < 0) corners.reverse();
					if (clipPolygon(corners, width, height).length === 0) continue;
					const cx = corners.reduce((sum, p) => sum + p[0], 0) / 4 / unit;
					const cy = corners.reduce((sum, p) => sum + p[1], 0) / 4 / unit;
					values.push(
						noise(cx * freq, cy * freq) + ramp * (cx * Math.cos(angle) + cy * Math.sin(angle))
					);
					// The tile's own draw comes from its grid lines, so it keeps it at every size.
					const hash =
						(tileSeed ^
							Math.imul(r * 5 + s + 1, 0x27d4eb2f) ^
							Math.imul(kr + 4096, 0x9e3779b1) ^
							Math.imul(ks + 4096, 0x85ebca77)) >>>
						0;
					slots.push({ points: corners, thin, key: hash, facet });
				}
			}
		}
	}

	// Flow: ranks turn the field into even shares, one color per fifth of the tiles, so
	// neighbouring palette colors meet; the scatter loosens the borders. Facets: each orientation
	// has its color, so the fivefold stars show; variation hands some tiles a random one.
	const range = values.length ? Math.max(...values) - Math.min(...values) : 0;
	const dither = DITHER_MAX * variation * range;
	const flow = ranks(
		values.map((value, i) => value + dither * (2 * mulberry32(slots[i].key)() - 1))
	).map((rank) => Math.min(COLORS - 1, Math.floor(rank * COLORS)));

	const wall = (WALL_MAX * gap * edge) / 2 - SEAM;
	const tiles: Tile[] = [];
	slots.forEach(({ points, thin, key, facet }, i) => {
		let band = flow[i];
		if (facets) {
			const next = mulberry32(key ^ 0x5bd1e995);
			band = next() < SWAP_MAX * variation ? Math.floor(next() * COLORS) : facet;
		}
		const cut = clipPolygon(inset(points, wall), width, height);
		if (cut.length > 0) tiles.push({ points: cut, band, thin });
	});
	return tiles;
}

/**
 * Thick and thin rhombs that cover the plane without ever repeating exactly, built with de
 * Bruijn's pentagrid; colors follow a smooth field or the five tile orientations (catalog #45).
 */
const penrose: PatternModule = {
	id: 'penrose',
	name: 'Penrose tiling',
	category: 'tiles-textiles',
	params: { count: COUNT, gap: GAP, variation: VARIATION, style: STYLE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		// Thin rhombs move their color straight towards the background in OKLab, so the shade
		// follows the variant: lighter on light backgrounds, darker on dark ones.
		const bg = hexToOklab(background.slice(1));
		const fills = colors.flatMap((color) => {
			const c = hexToOklab(color.slice(1));
			const t = THIN_SHADE;
			const thin = { L: lerp(c.L, bg.L, t), a: lerp(c.a, bg.a, t), b: lerp(c.b, bg.b, t) };
			return [color, `#${oklabToHex(thin)}`];
		});
		// One path per fill: far less text than a fill on every tile.
		const paths = fills.map(() => '');
		for (const { points, band, thin } of layout(width, height, params, rng)) {
			paths[band * 2 + (thin ? 1 : 0)] += polygonPath(points);
		}
		let out = el('rect', { width, height, fill: background });
		paths.forEach((d, i) => {
			if (d !== '') out += el('path', { d, fill: fills[i] });
		});
		return out;
	}
};

export default penrose;
