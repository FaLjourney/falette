import { gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import { polygonEl, ribbon, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const LEVELS: NumberParamDef = { type: 'number', min: 6, max: 30, step: 1, default: 14 };
const SCALE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: the levels run through every palette slot from the lowest to the highest. */
const COLORS = 5;
/** Period of the coarsest noise layer at scale 0, as a share of the shorter side: many small hills. */
const PERIOD_MIN = 0.35;
/** Period of the coarsest noise layer at scale 1, as a share of the shorter side: one broad massif. */
const PERIOD_MAX = 1.4;
/** Most squares of one period on the canvas: scale 0 on a phone shows about 18. Screens wider than about 3:1 start the scale range at this many and keep its top, which keeps their file size and render time in budget while every scale step still changes the map. */
const MAX_PERIODS = 24;
/** Noise layers of the height field: enough for natural, wandering lines without jitter. */
const OCTAVES = 3;
/** Grid cells per period of the coarsest layer: 20 per period of the finest, so the straight pieces between grid crossings stay well below any visible bend. */
const CELLS = 80;
/** Regula falsi steps that move each grid crossing onto the true contour. */
const REFINE = 2;
/** Most grid cells, which bounds render time: it binds below scale 0.3 on phones and 0.25 on landscape screens, and at every scale on 24:1 strips, where the grid still keeps about 9 cells per period of the finest layer. */
const MAX_CELLS = 30000;
/** Line width at thickness 0 and 1, as a share of the shorter side. */
const WIDTH_MIN = 0.0015;
const WIDTH_MAX = 0.005;
/** Thinnest line in pixels at thickness 0, twice that at 1: lines on small screens and strips stay visible, and thickness still counts there. */
const MIN_WIDTH = 1;
/** Every INDEX-th level is an index contour, drawn INDEX_WIDTH times as wide, as on survey maps. */
const INDEX = 5;
const INDEX_WIDTH = 2;
/** Shortest closed loop kept, as a share of the shorter side: smaller ones would read as dots. */
const LOOP_MIN = 0.05;
/** ...and at least this many times its own line width, so thick lines never close into dots. */
const LOOP_WIDTHS = 12;
/** Largest distance in pixels a dropped grid crossing may lie off the simplified line: about the corner cutting of the smoothing on a phone, so lines lose nothing visible and small features lose most of their points. */
const SIMPLIFY = 0.25;
/** Largest distance in pixels between a cut line and its true curve, far below what anti-aliasing shows. */
const TOLERANCE = 0.05;
/** Range of the seed's offset into the noise plane, in noise periods. */
const ORIGIN = 1000;
/** Least OKLab lightness difference between a line and the background: thin lines in pale colors (pastels on a light background) would vanish, so those move away from the background in lightness only, keeping their hue and chroma. */
const CONTRAST = 0.22;

/**
 * One contour line. `level` counts from the lowest level. `points` are the corners of its
 * control polygon on the height field's grid, the first and last ones outside the canvas for an
 * open line; the drawn line is their quadratic B-spline (see `pieces`).
 */
export interface Contour {
	level: number;
	closed: boolean;
	points: Point[];
}

/** Geometry of the map: the number of levels, the width of a plain line and every contour line. */
export interface Layout {
	levels: number;
	lineWidth: number;
	contours: Contour[];
}

/** A quadratic Bézier piece of a line: start, control point and end. */
export type Piece = [Point, Point, Point];

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Width of the lines at `level`: index contours are wider. */
export const widthOf = (shape: Layout, level: number) =>
	shape.lineWidth * (level % INDEX === INDEX - 1 ? INDEX_WIDTH : 1);

/**
 * The contour lines of the height field at `level` on a grid of `nx` by `ny` cells (marching
 * squares). Saddle cells are split by the value at the centre, so lines never cross. Every grid
 * edge a line crosses is shared by exactly two cells, or one on the grid border, which links the
 * segments of all cells into open lines from border to border and closed loops.
 */
function trace(
	values: Float64Array,
	nx: number,
	ny: number,
	level: number,
	at: (i: number, j: number) => Point,
	field: (x: number, y: number) => number
): { closed: boolean; points: Point[] }[] {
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
					// b and d high: a high centre joins them and cuts off a and c.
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

	// Where the line crosses a grid edge: linear interpolation between its two corners, then
	// REFINE steps of regula falsi on the field itself, kept inside the edge, so lines in flat
	// land do not wobble with the interpolation error.
	const point = (e: number): Point => {
		let i: number;
		let j: number;
		let k: number;
		let horizontalEdge: boolean;
		if (e < horizontal) {
			j = Math.floor(e / nx);
			i = e - j * nx;
			k = j * row + i + 1;
			horizontalEdge = true;
		} else {
			j = Math.floor((e - horizontal) / row);
			i = e - horizontal - j * row;
			k = (j + 1) * row + i;
			horizontalEdge = false;
		}
		const [x0, y0] = at(i, j);
		const [x1, y1] = horizontalEdge ? at(i + 1, j) : at(i, j + 1);
		let [t0, f0] = [0, values[j * row + i] - level];
		let [t1, f1] = [1, values[k] - level];
		let t = t0 - (f0 * (t1 - t0)) / (f1 - f0);
		for (let step = 0; step < REFINE; step++) {
			const f = field(lerp(x0, x1, t), lerp(y0, y1, t)) - level;
			if (f === 0) break;
			if (f < 0 === f0 < 0) [t0, f0] = [t, f];
			else [t1, f1] = [t, f];
			t = t0 - (f0 * (t1 - t0)) / (f1 - f0);
		}
		return [lerp(x0, x1, t), lerp(y0, y1, t)];
	};

	const seen = new Uint8Array(total);
	const out: { closed: boolean; points: Point[] }[] = [];
	const walk = (start: number) => {
		const points: Point[] = [];
		let previous = -1;
		let current = start;
		for (;;) {
			seen[current] = 1;
			points.push(point(current));
			const next = linkA[current] === previous ? linkB[current] : linkA[current];
			previous = current;
			current = next;
			if (current < 0) return out.push({ closed: false, points });
			if (current === start) return out.push({ closed: true, points });
		}
	};
	// Open lines first, from the border edge they start on; what is left are closed loops.
	for (const e of touched) if (!seen[e] && linkB[e] < 0) walk(e);
	for (const e of touched) if (!seen[e]) walk(e);
	return out;
}

/**
 * Geometry of the map. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const levels = Number(params.levels);

	// Seed: exactly 3 draws, in this order, before anything the params touch.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const originX = ORIGIN * rng();
	const originY = ORIGIN * rng();

	// Features follow the shorter side, so wider screens show more hills, not wider ones (DEV-05),
	// up to MAX_PERIODS. Scale zooms around the centre of the canvas, so the seed keeps its terrain.
	const unit = Math.min(width, height);
	const lowest = Math.max(PERIOD_MIN * unit, Math.sqrt((width * height) / MAX_PERIODS));
	const period = lerp(lowest, Math.max(PERIOD_MAX * unit, lowest), Number(params.scale));
	const field = (x: number, y: number) =>
		fbm2D(noise, (x - width / 2) / period + originX, (y - height / 2) / period + originY, OCTAVES);

	// The grid reaches one cell past every edge, so open lines run on past the canvas and the cut
	// at the edge is exact (see `generate`).
	const cell = Math.max(period / CELLS, Math.sqrt((width * height) / MAX_CELLS));
	const across = Math.max(1, Math.round(width / cell));
	const down = Math.max(1, Math.round(height / cell));
	const cx = width / across;
	const cy = height / down;
	const nx = across + 2;
	const ny = down + 2;
	const at = (i: number, j: number): Point => [(i - 1) * cx, (j - 1) * cy];
	const values = new Float64Array((nx + 1) * (ny + 1));
	let lo = Infinity;
	let hi = -Infinity;
	for (let j = 0; j <= ny; j++) {
		for (let i = 0; i <= nx; i++) {
			const v = field((i - 1) * cx, (j - 1) * cy);
			values[j * (nx + 1) + i] = v;
			// Levels split the range seen on the canvas, so every level shows and every color is used.
			if (i > 0 && i < nx && j > 0 && j < ny) {
				lo = Math.min(lo, v);
				hi = Math.max(hi, v);
			}
		}
	}

	const thickness = Number(params.thickness);
	const lineWidth = Math.max(
		MIN_WIDTH * (1 + thickness),
		lerp(WIDTH_MIN, WIDTH_MAX, thickness) * unit
	);
	const shape: Layout = { levels, lineWidth, contours: [] };
	for (let k = 0; k < levels; k++) {
		const value = lerp(lo, hi, (k + 0.5) / levels);
		const loopMin = Math.max(LOOP_MIN * unit, LOOP_WIDTHS * widthOf(shape, k));
		for (const { closed, points } of trace(values, nx, ny, value, at, field)) {
			if (closed && perimeter(points) < loopMin) continue;
			const kept = closed ? simplify([...points, points[0]]).slice(0, -1) : simplify(points);
			shape.contours.push({ level: k, closed, points: kept });
		}
	}
	return shape;
}

/** The polyline without the points that lie within SIMPLIFY of it (Douglas-Peucker); both ends stay. */
function simplify(points: readonly Point[]): Point[] {
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack: [number, number][] = [[0, points.length - 1]];
	while (stack.length > 0) {
		const [i, j] = stack.pop()!;
		const [ax, ay] = points[i];
		const dx = points[j][0] - ax;
		const dy = points[j][1] - ay;
		const length = Math.hypot(dx, dy);
		let far = -1;
		let farthest = SIMPLIFY;
		for (let k = i + 1; k < j; k++) {
			const [px, py] = points[k];
			const d =
				length > 0
					? Math.abs((px - ax) * dy - (py - ay) * dx) / length
					: Math.hypot(px - ax, py - ay);
			if (d > farthest) [far, farthest] = [k, d];
		}
		if (far >= 0) {
			keep[far] = 1;
			stack.push([i, far], [far, j]);
		}
	}
	return points.filter((_, k) => keep[k] === 1);
}

/** Length of a closed polygon. */
function perimeter(points: readonly Point[]): number {
	let sum = 0;
	for (let i = 0; i < points.length; i++) {
		const [x0, y0] = points[i];
		const [x1, y1] = points[(i + 1) % points.length];
		sum += Math.hypot(x1 - x0, y1 - y0);
	}
	return sum;
}

/**
 * The line as quadratic pieces through the midpoints of its control polygon, each bending towards
 * a corner: a smooth curve that stays inside the polygon's hull and cuts the grid's corners. Open
 * lines start and end with a straight piece to their first and last corner, outside the canvas.
 * `corners[i]` lists the polygon corners that hold piece i.
 */
export function pieces({ closed, points }: Contour): { piece: Piece; corners: Point[] }[] {
	const n = points.length;
	const out: { piece: Piece; corners: Point[] }[] = [];
	if (closed) {
		for (let i = 0; i < n; i++) {
			const a = points[(i + n - 1) % n];
			const b = points[i];
			const c = points[(i + 1) % n];
			out.push({ piece: [mid(a, b), b, mid(b, c)], corners: [a, b, c] });
		}
		return out;
	}
	if (n < 2) return out;
	const first = mid(points[0], points[1]);
	out.push({ piece: [points[0], mid(points[0], first), first], corners: [points[0], points[1]] });
	for (let i = 1; i < n - 1; i++) {
		const a = points[i - 1];
		const b = points[i];
		const c = points[i + 1];
		out.push({ piece: [mid(a, b), b, mid(b, c)], corners: [a, b, c] });
	}
	const last = mid(points[n - 2], points[n - 1]);
	out.push({
		piece: [last, mid(last, points[n - 1]), points[n - 1]],
		corners: [points[n - 2], points[n - 1]]
	});
	return out;
}

/** The color as a line on `ground`: unchanged unless its lightness lies within CONTRAST of the background's (see CONTRAST). */
function lineColor(color: string, ground: Oklab): string {
	const lab = hexToOklab(color.slice(1));
	if (Math.abs(lab.L - ground.L) >= CONTRAST) return color;
	// Away from the background on the color's own side, unless that side has no room.
	const up = lab.L >= ground.L ? ground.L + CONTRAST <= 1 : ground.L - CONTRAST < 0;
	const L = up ? ground.L + CONTRAST : ground.L - CONTRAST;
	return `#${oklabToHex(gamutMap({ L, a: lab.a, b: lab.b }))}`;
}

/** Points along quadratic pieces, close enough that the straight lines between them stay within TOLERANCE. */
function flatten(run: readonly Piece[]): Point[] {
	const out: Point[] = [run[0][0]];
	for (const [p0, p1, p2] of run) {
		const bend = Math.hypot(p0[0] - 2 * p1[0] + p2[0], p0[1] - 2 * p1[1] + p2[1]);
		const steps = Math.max(1, Math.ceil(Math.sqrt(bend / (4 * TOLERANCE))));
		for (let s = 1; s <= steps; s++) {
			const t = s / steps;
			const u = 1 - t;
			out.push([
				u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
				u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
			]);
		}
	}
	return out;
}

/**
 * Contour lines of a noise height field, like a topographic map. Lines are strokes where their full
 * width stays on the canvas; the runs near or past an edge become outlines cut exactly at the edge
 * (ENG-01), so nothing is drawn outside the viewBox (catalog #14).
 */
const topography: PatternModule = {
	id: 'topography',
	name: 'Topography',
	category: 'landscape',
	params: { levels: LEVELS, scale: SCALE, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		const ground = hexToOklab(background.slice(1));
		const inks = colors.map((color) => lineColor(color, ground));
		const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
		// Strokes share one path per palette slot and width (never per color value, which two slots
		// can share in one variant only); outlines of cut runs come after them.
		const strokes = new Map<string, string>();
		let cut = '';
		for (const contour of shape.contours) {
			const band = Math.floor((contour.level * COLORS) / shape.levels);
			const lineWidth = widthOf(shape, contour.level);
			// A piece is safe when its corners keep half the width (and a pixel of anti-aliasing)
			// from every edge: the piece stays in their hull, so its stroke stays on the canvas.
			const inset = lineWidth / 2 + 1;
			const safe = (p: Point) =>
				p[0] >= inset && p[0] <= width - inset && p[1] >= inset && p[1] <= height - inset;
			const list = pieces(contour);
			const flags = list.map(({ corners }) => corners.every(safe));
			// Runs of pieces with the same flag; a closed loop starts its first run after a change.
			let start = 0;
			if (contour.closed) {
				const change = flags.findIndex(
					(f, i) => f !== flags[(i + flags.length - 1) % flags.length]
				);
				start = Math.max(0, change);
			}
			const runs: { safe: boolean; run: Piece[] }[] = [];
			for (let s = 0; s < list.length; s++) {
				const i = (start + s) % list.length;
				const last = runs[runs.length - 1];
				if (last && last.safe === flags[i]) last.run.push(list[i].piece);
				else runs.push({ safe: flags[i], run: [list[i].piece] });
			}
			const key = `${band} ${num(lineWidth)}`;
			for (const { safe: isSafe, run } of runs) {
				if (isSafe) {
					let d = `M${at(run[0][0])}Q`;
					d += run.map(([, c, e]) => `${at(c)} ${at(e)}`).join(' ');
					if (runs.length === 1 && contour.closed) d += 'Z';
					strokes.set(key, (strokes.get(key) ?? '') + d);
				} else {
					// A whole loop cut at an edge repeats its first piece, so its two ends overlap.
					const all = runs.length === 1 && contour.closed ? [...run, run[0]] : run;
					cut += polygonEl(ribbon(flatten(all), lineWidth), width, height, { fill: inks[band] });
				}
			}
		}
		let out = el('rect', { width, height, fill: background });
		for (const [key, d] of strokes) {
			const [band, lineWidth] = key.split(' ');
			out += el('path', {
				d,
				fill: 'none',
				stroke: inks[Number(band)],
				'stroke-width': lineWidth,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round'
			});
		}
		return out + cut;
	}
};

export default topography;
