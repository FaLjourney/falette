import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const SHAPE: ChoiceParamDef = { type: 'choice', options: ['shards', 'pebbles'], default: 'shards' };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Radius of the largest chip at size 0 and 1, as a share of the shorter side. */
const R_MIN = 0.03;
const R_MAX = 0.1;
/** Smallest chip at variation 1, as a share of the largest: the specks between the stones. */
const RATIO_MIN = 0.08;
/** Candidate chips per chip-sized area at density 0 and 1: past about 2 most late candidates find no room, so only the gaps fill. */
const FILL_MIN = 0.35;
const FILL_MAX = 6;
/** Least space between the bounding circles of two chips, as a share of the largest radius. */
const SPACE = 0.08;
/** A chip that does not fit may shrink to this share of its target size, then it is left out. */
const SHRINK = 0.35;
/** Most candidate chips, which bounds render time and file size (ENG-07): small sizes at high density on large screens and strips reach it, and there every chip grows a little (DEV-04). */
const MAX_CANDIDATES = 20_000;
/** Fewest and most corners of one chip. */
const CORNERS_MIN = 5;
const CORNERS_MAX = 8;
/** Share of a corner's angular slot it may wander: below 1, so corners keep their order and the outline never crosses itself. */
const ANGLE_JITTER = 0.75;
/** Shortest corner of a shard and of a pebble, as a share of the radius: shards are jagged, pebbles round. */
const SHARD_INNER = 0.5;
const PEBBLE_INNER = 0.78;
/** Flattest chip, as the ratio of its short axis to its long one. */
const FLAT = 0.5;
/** Straight pieces per curved side of a pebble cut at an edge. */
const FLATTEN = 8;

/** One chip of stone. `corners` outline a shard, or the control polygon of a pebble's curve. */
export interface Chip {
	corners: Point[];
	/** Bounding circle, which keeps chips apart. */
	x: number;
	y: number;
	r: number;
	band: number;
}

/** Fixed draws of one candidate, so a chip keeps its place, size and color when params change. */
interface Candidate {
	x: number;
	y: number;
	u: number;
	band: number;
	shape: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Corners of a chip of unit radius around the origin, from the chip's own stream. */
function outline(seed: number, inner: number): Point[] {
	const next = mulberry32(seed);
	const n = CORNERS_MIN + Math.floor(next() * (CORNERS_MAX - CORNERS_MIN + 1));
	const rot = 2 * Math.PI * next();
	const flat = lerp(FLAT, 1, next());
	const c = Math.cos(rot);
	const s = Math.sin(rot);
	const out: Point[] = [];
	for (let i = 0; i < n; i++) {
		const a = (2 * Math.PI * (i + ANGLE_JITTER * (next() - 0.5))) / n;
		const d = lerp(inner, 1, next());
		const px = Math.cos(a) * d;
		const py = Math.sin(a) * d * flat;
		out.push([px * c - py * s, px * s + py * c]);
	}
	return out;
}

/**
 * Geometry of the floor: chips placed largest first so none overlap. It depends only on the canvas
 * size, the params and the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Chip[] {
	const density = Number(params.density);
	const size = Number(params.size);
	const variation = Number(params.variation);
	const pebbles = params.shape === 'pebbles';

	// Seed: exactly 1 draw before anything the params touch. Candidate k then reads the k-th five
	// draws of its stream, so more density adds chips without moving the others.
	const next = mulberry32((rng() * 2 ** 32) >>> 0);

	// Sizes follow the shorter side, so wider screens show more chips, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	let rMax = unit * lerp(R_MIN, R_MAX, size);
	const ratio = RATIO_MIN ** variation;
	// Mean squared radius of a log-uniform size between ratio and 1.
	const mean2 = ratio > 0.999 ? 1 : (1 - ratio ** 2) / (2 * Math.log(1 / ratio));
	let total = (lerp(FILL_MIN, FILL_MAX, density) * width * height) / (Math.PI * rMax ** 2 * mean2);
	if (total > MAX_CANDIDATES) {
		rMax *= Math.sqrt(total / MAX_CANDIDATES);
		total = MAX_CANDIDATES;
	}
	total = Math.max(1, Math.round(total));

	const candidates: Candidate[] = [];
	for (let k = 0; k < total; k++) {
		candidates.push({
			x: next() * width,
			y: next() * height,
			u: next(),
			band: Math.floor(next() * COLORS),
			shape: (next() * 2 ** 32) >>> 0
		});
	}
	// Largest first, so the big stones settle and the small ones fill the gaps between them.
	candidates.sort((a, b) => a.u - b.u);

	const space = SPACE * rMax;
	const cell = 2 * rMax + space;
	const cols = Math.ceil(width / cell);
	const rows = Math.ceil(height / cell);
	const grid: Chip[][] = Array.from({ length: cols * rows }, () => []);
	const chips: Chip[] = [];
	const inner = pebbles ? PEBBLE_INNER : SHARD_INNER;
	for (const { x, y, u, band, shape } of candidates) {
		const target = rMax * ratio ** u;
		let r = target;
		const ix = Math.min(cols - 1, Math.floor(x / cell));
		const iy = Math.min(rows - 1, Math.floor(y / cell));
		search: for (let i = Math.max(0, ix - 1); i <= Math.min(cols - 1, ix + 1); i++) {
			for (let j = Math.max(0, iy - 1); j <= Math.min(rows - 1, iy + 1); j++) {
				for (const d of grid[j * cols + i]) {
					r = Math.min(r, Math.hypot(d.x - x, d.y - y) - d.r - space);
					if (r < SHRINK * target) break search;
				}
			}
		}
		if (r < SHRINK * target || r <= 0) continue;
		const corners = outline(shape, inner).map(([px, py]): Point => [x + px * r, y + py * r]);
		const chip = { corners, x, y, r, band };
		chips.push(chip);
		grid[iy * cols + ix].push(chip);
	}
	return chips;
}

/** Points rounded as they are written, so relative steps add up to exact corners. */
const round = (v: number) => Number(num(v));

/** A closed polygon as compact relative path data. */
function shardPath(points: readonly Point[]): string {
	let [cx, cy] = [round(points[0][0]), round(points[0][1])];
	let d = `M${num(cx)} ${num(cy)}l`;
	for (let i = 1; i < points.length; i++) {
		const [x, y] = [round(points[i][0]), round(points[i][1])];
		d += `${i > 1 ? ' ' : ''}${num(x - cx)} ${num(y - cy)}`;
		[cx, cy] = [x, y];
	}
	return `${d}z`;
}

const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];

/** A pebble: quadratic curves through the side midpoints, with the corners as control points. */
function pebblePath(points: readonly Point[]): string {
	const n = points.length;
	const start = mid(points[n - 1], points[0]);
	let [cx, cy] = [round(start[0]), round(start[1])];
	let d = `M${num(cx)} ${num(cy)}q`;
	for (let i = 0; i < n; i++) {
		const [qx, qy] = [round(points[i][0]), round(points[i][1])];
		const m = mid(points[i], points[(i + 1) % n]);
		const [ex, ey] = [round(m[0]), round(m[1])];
		d += `${i > 0 ? ' ' : ''}${num(qx - cx)} ${num(qy - cy)} ${num(ex - cx)} ${num(ey - cy)}`;
		[cx, cy] = [ex, ey];
	}
	return `${d}z`;
}

/** The pebble's curve as a fine polygon, for chips cut at an edge. */
function pebblePolygon(points: readonly Point[]): Point[] {
	const n = points.length;
	const out: Point[] = [];
	for (let i = 0; i < n; i++) {
		const a = mid(points[(i + n - 1) % n], points[i]);
		const b = points[i];
		const c = mid(points[i], points[(i + 1) % n]);
		for (let s = 0; s < FLATTEN; s++) {
			const t = s / FLATTEN;
			const [wa, wb, wc] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
			out.push([wa * a[0] + wb * b[0] + wc * c[0], wa * a[1] + wb * b[1] + wc * c[1]]);
		}
	}
	return out;
}

/** Small chips of stone scattered over a plain ground, like a terrazzo floor (catalog #29). */
const terrazzo: PatternModule = {
	id: 'terrazzo',
	name: 'Terrazzo',
	category: 'tiles-textiles',
	params: { shape: SHAPE, density: DENSITY, size: SIZE, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const pebbles = params.shape === 'pebbles';
		// One path per color keeps the file small: chips never overlap, so order does not matter.
		const paths: string[] = Array.from({ length: COLORS }, () => '');
		for (const chip of layout(width, height, params, rng)) {
			const { x, y, r, corners } = chip;
			if (x - r >= 0 && x + r <= width && y - r >= 0 && y + r <= height) {
				paths[chip.band] += pebbles ? pebblePath(corners) : shardPath(corners);
			} else {
				const cut = clipPolygon(pebbles ? pebblePolygon(corners) : corners, width, height);
				if (cut.length >= 3) paths[chip.band] += polygonPath(cut);
			}
		}
		let out = el('rect', { width, height, fill: background });
		paths.forEach((d, band) => {
			if (d !== '') out += el('path', { d, fill: colors[band] });
		});
		return out;
	}
};

export default terrazzo;
