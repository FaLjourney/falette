import { gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import type { Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SCALE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Most squares of the shorter side on the canvas before features grow: only strips wider than 4:1 get coarser hatching, which bounds their file size and render time. */
const MAX_SQUARES = 4;
/** Distance between neighbouring hatch lines at density 0 and 1, as a share of the unit. */
const SEP_MAX = 0.026;
const SEP_MIN = 0.008;
/** Closest spacing in pixels, so lines on small strips stay apart. */
const SEP_PX = 4;
/** Line width as a share of the spacing: five crossing layers darken to about two thirds ink. */
const WIDTH = 0.18;
/** Thinnest line in pixels. */
const MIN_WIDTH = 0.8;
/** Direction of each hatch layer, in degrees from the first: the classic order of a pen drawing, diagonal, its cross, then the in-betweens. */
const TURNS = [0, 90, 45, 135, 22.5];
/** The first layer's direction lies this many degrees either side of a 45 degree diagonal. */
const TILT = 20;
/** Share of the canvas the lightest and the darkest layer cover: the brightest fifth stays bare paper, and the darkest tone stays a small accent. */
const COVER_FIRST = 0.8;
const COVER_LAST = 0.14;
/** Period of the tone's noise at scale 0 and 1, as a share of the unit: many small shadows to a few broad forms. */
const PERIOD_MIN = 0.25;
const PERIOD_MAX = 1.1;
/** Noise layers of the tone: the third adds the uneven edges of a sketched shadow. */
const OCTAVES = 3;
/** Strength of the light falling across the canvas, against noise of strength 1: one side of the picture reads as lit, the other as in shade. */
const LIGHT = 0.4;
/** Cells of the tone grid per unit: the tone between them is interpolated, which is far cheaper than noise per sample. */
const GRID = 90;
/** Range of the seed's offset into the noise plane, in noise periods. */
const ORIGIN = 1000;
/** At irregularity 1: shift of each line's own threshold, as tone quantiles, so region borders fray like a hand stops a stroke. */
const FRAY = 0.06;
/** At irregularity 1: random overshoot or shortfall of each stroke end, in spacings. */
const OVERSHOOT = 1.6;
/** Shortest and longest pen stroke at irregularity 1, as a share of the unit; at 0 a stroke runs the whole region. */
const STROKE_MIN = 0.06;
const STROKE_MAX = 0.22;
/** At irregularity 1: gap between two strokes on one line, in spacings. */
const GAP = 0.6;
/** At irregularity 1: turn of a stroke off its layer's direction, in degrees, and its sideways shift, in spacings. */
const WOBBLE = 3;
const SHIFT = 0.25;
/** Shortest stroke kept, in spacings: shorter ones read as dots. */
const MIN_STROKE = 0.8;
/** Clearance in pixels between a stroke's butt ends and the canvas edges, for anti-aliasing. */
const EDGE = 0.5;
/** Least OKLab lightness difference between a line and the background: pale lines on paper would vanish, so those move away from the background in lightness only. */
const CONTRAST = 0.25;

/** One hatch layer: its palette slot and its strokes as `[start, end]` pairs, all on the canvas. */
export interface Hatch {
	band: number;
	strokes: [Point, Point][];
}

/** Geometry of the drawing: the shared line width and the layers, lightest (largest) first. */
export interface Layout {
	lineWidth: number;
	hatches: Hatch[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Part `[t0, t1]` of the segment from `a` to `b` inside the rectangle `[lo, hiX] x [lo, hiY]`
 * (Liang-Barsky), or null when it misses.
 */
function clip(a: Point, b: Point, lo: number, hiX: number, hiY: number): [number, number] | null {
	let t0 = 0;
	let t1 = 1;
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const sides: [number, number][] = [
		[-dx, a[0] - lo],
		[dx, hiX - a[0]],
		[-dy, a[1] - lo],
		[dy, hiY - a[1]]
	];
	for (const [p, q] of sides) {
		if (p === 0) {
			if (q < 0) return null;
			continue;
		}
		const r = q / p;
		if (p < 0) t0 = Math.max(t0, r);
		else t1 = Math.min(t1, r);
	}
	return t0 < t1 ? [t0, t1] : null;
}

/**
 * Geometry of the drawing. A noise tone field, lit from one side, decides where each hatch layer
 * goes: layer k covers the darkest share of the canvas its cover allows, so darker tones gather
 * more crossing directions, like pen shading. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const n = Number(params.layers);
	const irregular = Number(params.irregularity);

	// Seed: exactly 9 draws, in this order, before anything the params touch. Each of the
	// LAYERS.max slots gets its own stream for its strokes.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const originX = ORIGIN * rng();
	const originY = ORIGIN * rng();
	const tilt = TILT * (2 * rng() - 1);
	const lightAngle = 2 * Math.PI * rng();
	const streams = Array.from({ length: LAYERS.max }, () => (rng() * 2 ** 32) >>> 0);

	// Features follow the shorter side, so wider screens show more lines, not longer ones (DEV-05).
	const unit = Math.max(Math.min(width, height), Math.sqrt((width * height) / MAX_SQUARES));
	const sep = Math.max(SEP_PX, lerp(SEP_MAX, SEP_MIN, Number(params.density)) * unit);
	const lineWidth = Math.max(MIN_WIDTH, WIDTH * sep);
	const period = lerp(PERIOD_MIN, PERIOD_MAX, Number(params.scale)) * unit;

	// Tone on a grid; scale zooms around the centre, so the seed keeps its shadows.
	const cell = unit / GRID;
	const cols = Math.ceil(width / cell) + 1;
	const rows = Math.ceil(height / cell) + 1;
	const lx = Math.cos(lightAngle);
	const ly = Math.sin(lightAngle);
	const tone = new Float64Array(cols * rows);
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const x = i * cell - width / 2;
			const y = j * cell - height / 2;
			tone[j * cols + i] =
				fbm2D(noise, x / period + originX, y / period + originY, OCTAVES) +
				(LIGHT * (x * lx + y * ly)) / unit;
		}
	}
	const toneAt = (x: number, y: number) => {
		const fx = Math.min(cols - 1.001, Math.max(0, x / cell));
		const fy = Math.min(rows - 1.001, Math.max(0, y / cell));
		const i = Math.floor(fx);
		const j = Math.floor(fy);
		const u = fx - i;
		const v = fy - j;
		const k = j * cols + i;
		return lerp(lerp(tone[k], tone[k + 1], u), lerp(tone[k + cols], tone[k + cols + 1], u), v);
	};
	// Thresholds by rank, so each layer covers the same share of the canvas at every seed.
	const sorted = Float64Array.from(tone).sort();
	const quantile = (q: number) =>
		sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)))];

	const lo = lineWidth / 2 + EDGE;
	const hiX = width - lo;
	const hiY = height - lo;
	const cx = width / 2;
	const cy = height / 2;
	const reach = Math.hypot(width, height) / 2;
	const sample = Math.min(cell, sep) / 2;
	const strokeMin = MIN_STROKE * sep;
	const hatches: Hatch[] = [];
	for (let k = 0; k < n; k++) {
		const next = mulberry32(streams[k]);
		const cover = lerp(COVER_FIRST, COVER_LAST, k / (n - 1));
		const angle = ((45 + tilt + TURNS[k]) * Math.PI) / 180;
		const dx = Math.cos(angle);
		const dy = Math.sin(angle);
		const strokes: [Point, Point][] = [];
		const lines = Math.ceil(reach / sep);
		for (let l = -lines; l <= lines; l++) {
			// Each line's draws come first, so the strokes of one line never shift its neighbours.
			const own = mulberry32((next() * 2 ** 32) >>> 0);
			const threshold = quantile(1 - cover + irregular * FRAY * (2 * own() - 1));
			const ox = cx - dy * l * sep;
			const oy = cy + dx * l * sep;
			const span = clip(
				[ox - dx * reach, oy - dy * reach],
				[ox + dx * reach, oy + dy * reach],
				lo,
				hiX,
				hiY
			);
			if (!span) continue;
			const t0 = -reach + 2 * reach * span[0];
			const t1 = -reach + 2 * reach * span[1];
			// Runs of the line where the tone is dark enough for this layer.
			const runs: [number, number][] = [];
			let start = NaN;
			const steps = Math.max(1, Math.ceil((t1 - t0) / sample));
			for (let s = 0; s <= steps; s++) {
				const t = lerp(t0, t1, s / steps);
				const dark = toneAt(ox + dx * t, oy + dy * t) >= threshold;
				if (dark && Number.isNaN(start)) start = t;
				if ((!dark || s === steps) && !Number.isNaN(start)) {
					runs.push([start, t]);
					start = NaN;
				}
			}
			for (const [a0, a1] of runs) {
				const from = a0 + irregular * OVERSHOOT * sep * (2 * own() - 1);
				const to = a1 + irregular * OVERSHOOT * sep * (2 * own() - 1);
				// Long runs break into pen strokes when irregular; at 0 one ruled stroke per run.
				let t = from;
				while (t < to) {
					const length =
						irregular > 0 ? (lerp(STROKE_MIN, STROKE_MAX, own()) * unit) / irregular : Infinity;
					const end = Math.min(to, t + length);
					const turn = (irregular * WOBBLE * (2 * own() - 1) * Math.PI) / 180;
					const shift = irregular * SHIFT * sep * (2 * own() - 1);
					const mid = (t + end) / 2;
					const half = (end - t) / 2;
					const ex = Math.cos(angle + turn);
					const ey = Math.sin(angle + turn);
					const mx = ox + dx * mid - dy * shift;
					const my = oy + dy * mid + dx * shift;
					const a: Point = [mx - ex * half, my - ey * half];
					const b: Point = [mx + ex * half, my + ey * half];
					const part = clip(a, b, lo, hiX, hiY);
					if (part && (part[1] - part[0]) * 2 * half >= strokeMin) {
						strokes.push([
							[lerp(a[0], b[0], part[0]), lerp(a[1], b[1], part[0])],
							[lerp(a[0], b[0], part[1]), lerp(a[1], b[1], part[1])]
						]);
					}
					t = end + irregular * GAP * sep * own();
				}
			}
		}
		hatches.push({ band: k, strokes });
	}
	return { lineWidth, hatches };
}

/** The color as a line on `ground`: unchanged unless its lightness lies within CONTRAST of the background's. */
function lineColor(color: string, ground: Oklab): string {
	const lab = hexToOklab(color.slice(1));
	if (Math.abs(lab.L - ground.L) >= CONTRAST) return color;
	const up = lab.L >= ground.L ? ground.L + CONTRAST <= 1 : ground.L - CONTRAST < 0;
	const L = up ? ground.L + CONTRAST : ground.L - CONTRAST;
	return `#${oklabToHex(gamutMap({ L, a: lab.a, b: lab.b }))}`;
}

/** Straight strokes as one path: an absolute move and a relative line each. */
function strokesPath(strokes: readonly [Point, Point][]): string {
	let d = '';
	for (const [[x1, y1], [x2, y2]] of strokes) {
		const ex = num(x2) === num(x1) && num(y2) === num(y1);
		if (ex) continue;
		d += `M${num(x1)} ${num(y1)}l${num(x2 - x1)} ${num(y2 - y1)}`;
	}
	return d.replace(/ -/g, '-');
}

/**
 * Crossing layers of pen hatching that build up shadows, like a pen-and-ink sketch: each darker
 * tone adds a hatch in a new direction. Strokes stop short of the edges by half their width, so
 * their butt ends stay on the canvas (ENG-01) (catalog #57).
 */
const crosshatch: PatternModule = {
	id: 'crosshatch',
	name: 'Crosshatch',
	category: 'lines-flow',
	params: { layers: LAYERS, density: DENSITY, scale: SCALE, irregularity: IRREGULARITY },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		const ground = hexToOklab(background.slice(1));
		// Shading must darken with tone, so layers take the colors in order of their lightness
		// distance from the background: the darkest tone gets the strongest ink. This orders by
		// color value on purpose, like picking the line color most different from the background.
		const ink = colors
			.map((color) => ({ color, gap: Math.abs(hexToOklab(color.slice(1)).L - ground.L) }))
			.map((c, i) => ({ ...c, i }))
			.sort((p, q) => p.gap - q.gap || p.i - q.i)
			.map((c) => c.color);
		let out = el('rect', { width, height, fill: background });
		for (const { band, strokes } of shape.hatches) {
			const d = strokesPath(strokes);
			if (d === '') continue;
			out += el('path', {
				d,
				fill: 'none',
				stroke: lineColor(ink[band], ground),
				'stroke-width': shape.lineWidth
			});
		}
		return out;
	}
};

export default crosshatch;
