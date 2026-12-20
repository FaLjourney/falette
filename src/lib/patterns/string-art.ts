import { deltaEOK, gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import { circleEl, type Point } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = {
	type: 'choice',
	options: ['star', 'grid', 'circle'],
	default: 'star'
};
const COUNT: NumberParamDef = { type: 'number', min: 8, max: 48, step: 1, default: 24 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: stitches take the palette slots in turn. */
const COLORS = 5;
/** Clearance of every nail from the canvas edges, as a share of the unit. */
const MARGIN = 0.06;
/** Air between neighbouring cells, as a share of the unit. */
const GAP = 0.05;
/** Widest star or circle cell, long side / short side: phones and 16:9 screens hold one motif, strips several. */
const CELL_ASPECT = 2.2;
/** Widest circle cell: phones stack two circles. */
const CIRCLE_ASPECT = 1.5;
/** Side of a grid cell as a share of the unit: two cells across a phone. */
const GRID_CELL = 0.5;
/** Most cells on any canvas: only strips wider than about 20:1 reach it, which bounds file size. */
const MAX_CELLS = 40;
/** Fewest and most spokes of a star: at least five, so every palette slot gets a sector. */
const SPOKES_MIN = 5;
const SPOKES_MAX = 8;
/** Largest shift of a spoke from even spacing, as a share of the even angle: lively but no slivers. */
const SPOKE_JITTER = 0.3;
/** Largest shift of a star centre from the cell centre, as a share of the cell's shorter side. */
const CENTRE_JITTER = 0.12;
/** Palette step from the star sector of the same index to a corner fan: a second color weaves in. */
const CORNER_SHIFT = 2;
/** Arm of the corner fans along the frame, as a share of the cell's shorter side. */
const CORNER_ARM = 0.4;
/** Nails per thread count on a circle: dense enough for the envelope to read as a curve. */
const CIRCLE_PINS = 6;
/** Circle radius as a share of half the cell's shorter side. */
const CIRCLE_FILL = 0.94;
/** Multipliers of the circle threads, pin i to pin m * i: cardioid, nephroid and their kin. */
const MULTIPLIERS = [2, 2, 3, 3, 4];
/** Line width at thickness 0 and 1, as a share of the unit, and the thinnest in pixels. */
const WIDTH_MIN = 0.001;
const WIDTH_MAX = 0.003;
const WIDTH_PX = 0.6;
/** Closest nails along an arm, in line widths: denser nails would melt the threads into a fill. */
const PIN_GAP = 3;
/** Nail radius in line widths, and the smallest in pixels. */
const NAIL = 1.3;
const NAIL_PX = 0.8;
/** Thread opacity: crossings of threads show as darker knots, like real thread. */
const THREAD_ALPHA = 0.85;
/** Least OKLab lightness difference between a thread and the background, so thin pale threads stay visible. */
const CONTRAST = 0.22;

/** One straight thread from nail to nail. `band` indexes the pattern colors. */
export interface Thread {
	from: Point;
	to: Point;
	band: number;
}

/** Geometry of the string art: the line width, every thread and every nail. */
export interface Layout {
	lineWidth: number;
	nailRadius: number;
	threads: Thread[];
	nails: Point[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Rectangle as `[x0, y0, x1, y1]`. */
type Box = [number, number, number, number];

/** Splits the box into `n` equal cells along its long side, GAP apart. */
function cellsAlong(box: Box, n: number, gap: number): Box[] {
	const [x0, y0, x1, y1] = box;
	const wide = x1 - x0 >= y1 - y0;
	const span = (wide ? x1 - x0 : y1 - y0) - gap * (n - 1);
	const step = span / n;
	return Array.from({ length: n }, (_, i) => {
		const a = (wide ? x0 : y0) + i * (step + gap);
		return wide ? [a, y0, a + step, y1] : [x0, a, x1, a + step];
	});
}

/** Where a ray from `o` at `angle` leaves the box. */
function rayExit(o: Point, angle: number, [x0, y0, x1, y1]: Box): Point {
	const dx = Math.cos(angle);
	const dy = Math.sin(angle);
	let t = Infinity;
	if (dx > 1e-9) t = Math.min(t, (x1 - o[0]) / dx);
	if (dx < -1e-9) t = Math.min(t, (x0 - o[0]) / dx);
	if (dy > 1e-9) t = Math.min(t, (y1 - o[1]) / dy);
	if (dy < -1e-9) t = Math.min(t, (y0 - o[1]) / dy);
	return [o[0] + dx * t, o[1] + dy * t];
}

/**
 * Geometry of the string art. It depends only on the canvas size, the params and the seed, never
 * on colors, so light and dark variants match (MODE-01). Each cell draws from its own stream, so
 * the count and thickness sliders and other screens keep every motif's character.
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const type = String(params.type);
	const count = Number(params.count);
	const thickness = Number(params.thickness);

	// Seed: exactly 2 draws, in this order, before anything the params touch.
	const cellSeed = (rng() * 2 ** 32) >>> 0;
	const shift = Math.floor(rng() * COLORS);

	// Sizes follow the shorter side, so wider screens show more motifs, not wider ones (DEV-05).
	const unit = Math.min(width, height);
	const lineWidth = Math.max(WIDTH_PX, lerp(WIDTH_MIN, WIDTH_MAX, thickness) * unit);
	const nailRadius = Math.max(NAIL_PX, NAIL * lineWidth);
	const m = MARGIN * unit;
	const gap = GAP * unit;
	const frame: Box = [m, m, width - m, height - m];
	const fw = width - 2 * m;
	const fh = height - 2 * m;

	const threads: Thread[] = [];
	const nails = new Map<string, Point>();
	const nail = (p: Point) => nails.set(`${num(p[0])},${num(p[1])}`, p);
	const pinGap = PIN_GAP * lineWidth;

	/**
	 * Classic curve stitching: nails along the arms A-O and O-B, the k-th nail from A joined to the
	 * k-th nail from O. The threads trace the quadratic Bézier A, O, B without any curve drawn.
	 */
	const stitch = (a: Point, o: Point, b: Point, band: number) => {
		const arm = Math.min(
			Math.hypot(a[0] - o[0], a[1] - o[1]),
			Math.hypot(b[0] - o[0], b[1] - o[1])
		);
		const n = Math.max(2, Math.min(count, Math.floor(arm / pinGap) - 1));
		for (let i = 1; i <= n; i++) {
			const t = i / (n + 1);
			const p: Point = [lerp(a[0], o[0], t), lerp(a[1], o[1], t)];
			const q: Point = [lerp(o[0], b[0], t), lerp(o[1], b[1], t)];
			threads.push({ from: p, to: q, band });
			nail(p);
			nail(q);
		}
	};

	if (type === 'grid') {
		const cell = Math.max(GRID_CELL * unit, Math.sqrt((fw * fh) / MAX_CELLS));
		const cols = Math.max(1, Math.round(fw / cell));
		const rows = Math.max(1, Math.round(fh / cell));
		const cw = (fw - gap * (cols - 1)) / cols;
		const ch = (fh - gap * (rows - 1)) / rows;
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const next = mulberry32(hashSeed(`${i},${j}`) ^ cellSeed);
				const kind = next();
				const turn = Math.floor(next() * 4);
				const tint = Math.floor(next() * COLORS);
				const x0 = m + i * (cw + gap);
				const y0 = m + j * (ch + gap);
				const c: Point[] = [
					[x0, y0],
					[x0 + cw, y0],
					[x0 + cw, y0 + ch],
					[x0, y0 + ch]
				];
				// Which corners get a stitch: all four (a curved star), an opposite pair (an eye),
				// three, or an adjacent pair (a wave), turned by the seed.
				const corners =
					kind < 0.35 ? [0, 1, 2, 3] : kind < 0.65 ? [0, 2] : kind < 0.85 ? [0, 1, 2] : [0, 1];
				corners.forEach((k, s) => {
					const at = (k + turn) % 4;
					stitch(c[(at + 3) % 4], c[at], c[(at + 1) % 4], (shift + tint + s) % COLORS);
				});
			}
		}
	} else {
		const aspect = type === 'circle' ? CIRCLE_ASPECT : CELL_ASPECT;
		const ratio = Math.max(fw, fh) / Math.min(fw, fh);
		const n = Math.min(MAX_CELLS, Math.max(1, Math.round(ratio / aspect)));
		cellsAlong(frame, n, gap).forEach((box, idx) => {
			const next = mulberry32(hashSeed(`${idx}`) ^ cellSeed);
			const [x0, y0, x1, y1] = box;
			const short = Math.min(x1 - x0, y1 - y0);
			if (type === 'circle') {
				const mult = MULTIPLIERS[Math.floor(next() * MULTIPLIERS.length)];
				const turn = next() * 2 * Math.PI;
				const r = (CIRCLE_FILL * short) / 2;
				const o: Point = [(x0 + x1) / 2, (y0 + y1) / 2];
				const fit = Math.floor((2 * Math.PI * r) / pinGap);
				const pins = Math.max(12, Math.min(CIRCLE_PINS * count, fit));
				const at = (i: number): Point => {
					const a = turn + (2 * Math.PI * i) / pins;
					return [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)];
				};
				for (let i = 0; i < pins; i++) {
					nail(at(i));
					const j = (mult * i) % pins;
					if (j === i) continue;
					const band = (shift + Math.floor((COLORS * i) / pins)) % COLORS;
					threads.push({ from: at(i), to: at(j), band });
				}
			} else {
				const spokes = SPOKES_MIN + Math.floor(next() * (SPOKES_MAX - SPOKES_MIN + 1));
				const turn = next() * 2 * Math.PI;
				const o: Point = [
					(x0 + x1) / 2 + CENTRE_JITTER * short * (2 * next() - 1),
					(y0 + y1) / 2 + CENTRE_JITTER * short * (2 * next() - 1)
				];
				const jitters = Array.from({ length: SPOKES_MAX }, () => SPOKE_JITTER * (2 * next() - 1));
				const ends = jitters
					.slice(0, spokes)
					.map((jit, k) => rayExit(o, turn + (2 * Math.PI * (k + jit)) / spokes, box));
				const corners: Point[] = [
					[x0, y0],
					[x1, y0],
					[x1, y1],
					[x0, y1]
				];
				ends.forEach((end, k) => stitch(end, o, ends[(k + 1) % spokes], (shift + k) % COLORS));
				// A fan in every frame corner, arms along the frame, frames the star like a board.
				const arm = CORNER_ARM * short;
				corners.forEach((c, k) => {
					const sx = k === 0 || k === 3 ? 1 : -1;
					const sy = k < 2 ? 1 : -1;
					const along: Point = [c[0] + sx * arm, c[1]];
					const down: Point = [c[0], c[1] + sy * arm];
					const ends2 = k % 2 === 0 ? [along, down] : [down, along];
					stitch(ends2[0], c, ends2[1], (shift + k + CORNER_SHIFT) % COLORS);
				});
			}
		});
	}
	return { lineWidth, nailRadius, threads, nails: [...nails.values()] };
}

/** The color on `ground`: unchanged unless its lightness lies within CONTRAST of the background's. */
function lineColor(color: string, ground: Oklab): string {
	const lab = hexToOklab(color.slice(1));
	if (Math.abs(lab.L - ground.L) >= CONTRAST) return color;
	const up = lab.L >= ground.L ? ground.L + CONTRAST <= 1 : ground.L - CONTRAST < 0;
	const L = up ? ground.L + CONTRAST : ground.L - CONTRAST;
	return `#${oklabToHex(gamutMap({ L, a: lab.a, b: lab.b }))}`;
}

/** Straight threads stretched between nails along edges until their crossings trace curves (catalog #69). */
const stringArt: PatternModule = {
	id: 'string-art',
	name: 'String art',
	category: 'lines-flow',
	params: { type: TYPE, count: COUNT, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		const ground = hexToOklab(background.slice(1));
		const ink = colors.map((c) => lineColor(c, ground));
		let out = el('rect', { width, height, fill: background });

		const paths: string[] = Array(COLORS).fill('');
		for (const { from, to, band } of shape.threads) {
			paths[band] += `M${num(from[0])} ${num(from[1])}L${num(to[0])} ${num(to[1])}`;
		}
		paths.forEach((d, band) => {
			if (d === '') return;
			out += el('path', {
				d,
				fill: 'none',
				stroke: ink[band],
				'stroke-width': shape.lineWidth,
				'stroke-opacity': THREAD_ALPHA,
				'stroke-linecap': 'round'
			});
		});

		// Nails take the palette color farthest from the background, picked by OKLab distance so
		// the pins read on both variants.
		const far = (c: string) => deltaEOK(hexToOklab(c.slice(1)), ground);
		const nailInk = ink.reduce((best, c) => (far(c) > far(best) ? c : best));
		let dots = '';
		for (const [x, y] of shape.nails) dots += circleEl(x, y, shape.nailRadius, width, height, {});
		if (dots !== '') out += el('g', { fill: nailInk }, dots);
		return out;
	}
};

export default stringArt;
