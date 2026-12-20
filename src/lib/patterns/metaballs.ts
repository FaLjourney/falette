import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 4, max: 30, step: 1, default: 12 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Widest screen that shows exactly `count` balls; wider strips get proportionally more. */
const ASPECT = 2.2;
/** Most balls on any canvas: bounds render time on long strips (DEV-04). */
const MAX_BALLS = 80;
/** Mean ball radius at size 0 and 1, as a share of the side of the square each ball has to itself. */
const RADIUS_MIN = 0.35;
const RADIUS_MAX = 0.65;
/** Largest mean radius, as a share of the shorter side, so few balls on a strip stay inside it. */
const RADIUS_CAP = 0.3;
/** Smallest ball the seed can pick, as a share of the largest. */
const SHRINK = 0.35;
/** Tallest vertical stretch of a ball: wax in a lava lamp hangs in upright drops. */
const STRETCH = 1.45;
/** Candidate centres per ball; the one farthest from the balls before it wins. Two keeps some close pairs, which is where the melting shows. */
const CANDIDATES = 2;
/** Reach of each ball's field at softness 0 and 1, as a multiple of its radius: balls start to melt together at about 2.2 and 3 radii apart. */
const REACH_MIN = 1.25;
const REACH_MAX = 2.2;
/** Innermost layer of a lone ball, as a share of its radius: the layers step evenly in towards it. */
const CORE = 0.3;
/** Share of the room inside each layer that its centre moves towards the light: below 1, so cores stay inside their skins. */
const LIGHT = 0.55;
/** Direction of the light, up and to the left, as a unit vector. */
const LIGHT_X = -0.6;
const LIGHT_Y = -0.8;
/** Grid cells across the shorter side: crossings land on the true outline, and the straight run between two stays far under a pixel off it. */
const CELLS = 160;
/** Most grid cells, which bounds render time on long strips (their cells stay at 2 px): phones, squares and landscapes stay under it. */
const MAX_CELLS = 60_000;
/** Regula falsi steps that move each grid crossing onto the true outline. */
const REFINE = 2;
/** Smallest loop kept, as a share of the shorter side squared: specks and pinholes where a field barely tops a level. */
const MIN_AREA = 0.0004;

/** One ball of the field: centre, radius of a lone ball's outer layer and vertical stretch. */
export interface Ball {
	x: number;
	y: number;
	r: number;
	stretch: number;
}

/** One filled layer, outermost first: `band` indexes the colors, `loops` fill with even-odd. */
export interface Layer {
	band: number;
	loops: Point[][];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Kernel of one ball at squared distance `s` over its reach: smooth, and 0 from the reach out. */
const kernel = (s: number) => (s < 1 ? (1 - s) * (1 - s) * (1 - s) : 0);

/** Balls placed by best candidate from one stream, so count only adds or removes the last ones. */
export function balls(width: number, height: number, count: number, size: number, stream: number) {
	const unit = Math.min(width, height);
	const aspect = Math.max(width, height) / unit;
	const n = Math.min(MAX_BALLS, Math.round(count * Math.max(1, aspect / ASPECT)));
	const room = Math.sqrt((width * height) / n);
	const largest = Math.min(lerp(RADIUS_MIN, RADIUS_MAX, size) * room, RADIUS_CAP * unit);
	const next = mulberry32(stream);
	const out: Ball[] = [];
	for (let b = 0; b < n; b++) {
		const r = largest * lerp(SHRINK, 1, next());
		const stretch = lerp(1, STRETCH, next());
		let best = -1;
		let x = 0;
		let y = 0;
		for (let c = 0; c < CANDIDATES; c++) {
			const cx = next() * width;
			const cy = next() * height;
			let gap = Infinity;
			for (const o of out) gap = Math.min(gap, Math.hypot(cx - o.x, cy - o.y) / (o.r + r));
			if (gap > best) [x, y, best] = [cx, cy, gap];
		}
		out.push({ x, y, r, stretch });
	}
	return out;
}

/**
 * Closed outlines where `values` (on a grid of `nx` by `ny` cells whose border nodes are 0) reach
 * `level` (marching squares). Saddles split by the centre value, so outlines never cross.
 */
function trace(
	values: Float64Array,
	nx: number,
	ny: number,
	level: number,
	at: (i: number, j: number) => Point,
	field: (x: number, y: number) => number
): Point[][] {
	const row = nx + 1;
	const horizontal = nx * (ny + 1);
	const total = horizontal + row * ny;
	const linkA = new Int32Array(total).fill(-1);
	const linkB = new Int32Array(total).fill(-1);
	const touched: number[] = [];
	const link = (e: number, f: number) => {
		if (linkA[e] < 0) {
			linkA[e] = f;
			touched.push(e);
		} else linkB[e] = f;
	};
	const join = (e: number, f: number) => {
		link(e, f);
		link(f, e);
	};
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const a = values[j * row + i];
			const b = values[j * row + i + 1];
			const c = values[(j + 1) * row + i + 1];
			const d = values[(j + 1) * row + i];
			const index =
				(a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
			if (index === 0 || index === 15) continue;
			const top = j * nx + i;
			const bottom = (j + 1) * nx + i;
			const left = horizontal + j * row + i;
			const right = left + 1;
			const high = (a + b + c + d) / 4 >= level;
			switch (index) {
				case 1:
				case 14:
					join(left, bottom);
					break;
				case 2:
				case 13:
					join(bottom, right);
					break;
				case 3:
				case 12:
					join(left, right);
					break;
				case 4:
				case 11:
					join(top, right);
					break;
				case 6:
				case 9:
					join(top, bottom);
					break;
				case 7:
				case 8:
					join(top, left);
					break;
				case 5:
					if (high) {
						join(top, left);
						join(right, bottom);
					} else {
						join(top, right);
						join(left, bottom);
					}
					break;
				case 10:
					if (high) {
						join(top, right);
						join(left, bottom);
					} else {
						join(top, left);
						join(right, bottom);
					}
					break;
			}
		}
	}

	// Linear interpolation along the grid edge, then REFINE steps of regula falsi on the field.
	// Edges on the grid border lie outside the canvas and are cut away, so they skip the refining.
	const point = (e: number): Point => {
		let i: number;
		let j: number;
		let k: number;
		let across: boolean;
		if (e < horizontal) {
			j = Math.floor(e / nx);
			i = e - j * nx;
			k = j * row + i + 1;
			across = true;
		} else {
			j = Math.floor((e - horizontal) / row);
			i = e - horizontal - j * row;
			k = (j + 1) * row + i;
			across = false;
		}
		const [x0, y0] = at(i, j);
		const [x1, y1] = across ? at(i + 1, j) : at(i, j + 1);
		let [t0, f0] = [0, values[j * row + i] - level];
		let [t1, f1] = [1, values[k] - level];
		let t = t0 - (f0 * (t1 - t0)) / (f1 - f0);
		const border = i === 0 || j === 0 || i + (across ? 1 : 0) === nx || j + (across ? 0 : 1) === ny;
		for (let step = 0; step < (border ? 0 : REFINE); step++) {
			const f = field(lerp(x0, x1, t), lerp(y0, y1, t)) - level;
			if (f === 0) break;
			if (f < 0 === f0 < 0) [t0, f0] = [t, f];
			else [t1, f1] = [t, f];
			t = t0 - (f0 * (t1 - t0)) / (f1 - f0);
		}
		return [lerp(x0, x1, t), lerp(y0, y1, t)];
	};

	const seen = new Uint8Array(total);
	const out: Point[][] = [];
	for (const start of touched) {
		if (seen[start]) continue;
		const loop: Point[] = [];
		let previous = -1;
		let current = start;
		do {
			seen[current] = 1;
			loop.push(point(current));
			const next = linkA[current] === previous ? linkB[current] : linkA[current];
			previous = current;
			current = next;
		} while (current !== start && current >= 0);
		out.push(loop);
	}
	return out;
}

/** Area of a polygon, unsigned. */
function area(points: readonly Point[]): number {
	let sum = 0;
	for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
		sum += (points[j][0] + points[i][0]) * (points[j][1] - points[i][1]);
	}
	return Math.abs(sum) / 2;
}

/**
 * Geometry of the metaballs: one field summed over all balls, cut at `layers` levels from the
 * outer skin in to the core. It depends only on the canvas size, the params and the seed, never
 * on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layer[] {
	const layers = Number(params.layers);
	const reach = lerp(REACH_MIN, REACH_MAX, Number(params.softness));

	// Seed: exactly 1 draw, the stream every ball takes its size, stretch and place from.
	const stream = (rng() * 2 ** 32) >>> 0;
	const all = balls(width, height, Number(params.count), Number(params.size), stream);

	// Grid one cell past every edge; its border nodes stay 0, so every outline closes off the canvas.
	const unit = Math.min(width, height);
	const cell = Math.max(unit / CELLS, Math.sqrt((width * height) / MAX_CELLS));
	const nx = Math.ceil(width / cell) + 2;
	const ny = Math.ceil(height / cell) + 2;
	const row = nx + 1;
	const at = (i: number, j: number): Point => [(i - 1) * cell, (j - 1) * cell];

	// Layer k outlines a lone ball at a share of its radius from 1 down to CORE, its centre moved
	// towards the light by LIGHT of the room the share leaves, so the cores sit like highlights.
	const out: Layer[] = [];
	for (let k = 0; k < layers; k++) {
		const share = lerp(1, CORE, k / (layers - 1));
		const level = kernel((share / reach) ** 2);
		const shift = LIGHT * (1 - share);
		const moved = all.map((b) => ({
			...b,
			x: b.x + LIGHT_X * shift * b.r,
			y: b.y + LIGHT_Y * shift * b.r * b.stretch
		}));
		const values = new Float64Array(row * (ny + 1));
		for (const { x, y, r, stretch } of moved) {
			const R = r * reach;
			const i0 = Math.max(1, Math.ceil((x - R) / cell) + 1);
			const i1 = Math.min(nx - 1, Math.floor((x + R) / cell) + 1);
			const j0 = Math.max(1, Math.ceil((y - R * stretch) / cell) + 1);
			const j1 = Math.min(ny - 1, Math.floor((y + R * stretch) / cell) + 1);
			for (let j = j0; j <= j1; j++) {
				const dy = ((j - 1) * cell - y) / stretch;
				for (let i = i0; i <= i1; i++) {
					const dx = (i - 1) * cell - x;
					values[j * row + i] += kernel((dx * dx + dy * dy) / (R * R));
				}
			}
		}
		const field = (px: number, py: number) => {
			let sum = 0;
			for (const { x, y, r, stretch } of moved) {
				const R = r * reach;
				const dx = px - x;
				const dy = (py - y) / stretch;
				sum += kernel((dx * dx + dy * dy) / (R * R));
			}
			return sum;
		};
		const loops: Point[][] = [];
		for (const loop of trace(values, nx, ny, level, at, field)) {
			const cut = clipPolygon(loop, width, height);
			if (cut.length >= 3 && area(cut) >= MIN_AREA * unit * unit) loops.push(cut);
		}
		out.push({ band: k, loops });
	}
	return out;
}

/** Balls of wax that melt into one another where they meet, as in a lava lamp (catalog #51). */
const metaballs: PatternModule = {
	id: 'metaballs',
	name: 'Metaballs',
	category: 'organic',
	params: { count: COUNT, size: SIZE, softness: SOFTNESS, layers: LAYERS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		let out = el('rect', { width, height, fill: background });
		for (const { band, loops } of layout(width, height, params, rng)) {
			if (loops.length === 0) continue;
			const d = loops.map(polygonPath).join('');
			out += el('path', { d, fill: colors[band], 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default metaballs;
