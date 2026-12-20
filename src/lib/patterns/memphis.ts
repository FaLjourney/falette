import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Largest shape radius at size 0 and size 1, as a share of half the cell: small confetti with wide gaps up to shapes that nearly touch. */
const SIZE_MIN = 0.55;
const SIZE_MAX = 0.95;
/** Smallest shape relative to the largest: a lively mix of big and small pieces. */
const SHRINK = 0.6;
/** Line width of squiggles, zigzags and outlines at thickness 0 and 1, as a share of the shape radius. */
const LINE_MIN = 0.07;
const LINE_MAX = 0.2;
/** Amplitude of squiggles and zigzags as a share of their radius: bold waves that stay readable. */
const WAVE = 0.3;
/** Weight of each shape kind, in the order of KINDS: the four of the description lead, the rest season. */
const WEIGHTS = [3, 2, 2, 2, 1.4, 1.2, 1, 1, 1];
/** Most cells on one canvas, which bounds render time and file size: only Custom strips at high counts reach it (DEV-04). */
const MAX_CELLS = 1500;

/** Shape kinds. Solid ones are filled, the others are stroked lines. */
export type Kind =
	'squiggle' | 'triangle' | 'dots' | 'zigzag' | 'outline' | 'half' | 'ring' | 'cross' | 'dashes';
const KINDS: readonly Kind[] = [
	'squiggle',
	'triangle',
	'dots',
	'zigzag',
	'outline',
	'half',
	'ring',
	'cross',
	'dashes'
];

/** One piece of confetti: centre, radius (stroke included), rotation in degrees, color and detail. */
export interface Piece {
	kind: Kind;
	x: number;
	y: number;
	r: number;
	angle: number;
	band: number;
	/** Line width of stroked kinds, in pixels. */
	line: number;
	/** Waves of a squiggle or zigzag, dots per side of a dot grid. */
	steps: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Picks a kind index from a uniform draw by WEIGHTS. */
function pickKind(u: number): number {
	const total = WEIGHTS.reduce((a, b) => a + b, 0);
	let t = u * total;
	for (let i = 0; i < WEIGHTS.length; i++) {
		t -= WEIGHTS[i];
		if (t < 0) return i;
	}
	return WEIGHTS.length - 1;
}

/**
 * Pieces on a staggered grid, one per cell, each with its own stream keyed by its cell, so a wider
 * screen shows more pieces while the shared ones keep their look. Neighbours to the left and above
 * never repeat a kind or color. Every piece lies fully inside the canvas, so nothing needs cutting.
 * It depends only on the canvas size, the params and the seed, never on colors (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Piece[] {
	const count = Number(params.count);
	const size = Number(params.size);
	const thickness = Number(params.thickness);

	// Seed: exactly 2 draws, in this order, before anything the params touch.
	const base = (rng() * 2 ** 32) >>> 0;
	const shift = Math.floor(rng() * COLORS);

	// Cells follow the shorter side, so wider screens show more pieces, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	let cell = unit / count;
	cell = Math.max(cell, Math.sqrt((width * height) / MAX_CELLS));
	const cols = Math.max(1, Math.round(width / cell));
	const rows = Math.max(1, Math.round(height / cell));
	const cw = width / cols;
	const ch = height / rows;
	const half = Math.min(cw, ch) / 2;
	const rMax = half * lerp(SIZE_MIN, SIZE_MAX, size);

	const kinds: number[] = [];
	const bands: number[] = [];
	const out: Piece[] = [];
	for (let j = 0; j < rows; j++) {
		// Odd rows shift by half a cell, so the pieces do not line up in columns.
		const offset = j % 2 ? 0.5 : 0;
		for (let i = 0; i < cols; i++) {
			const next = mulberry32(hashSeed(`${base}:${i}:${j}`));
			const r = rMax * lerp(SHRINK, 1, next());
			const cx = (i + 0.5 + offset) * cw;
			// Jitter inside the cell, then pull back inside the canvas where the stagger pushed it out.
			const x = Math.min(width - r, Math.max(r, cx + (2 * next() - 1) * (half - r)));
			const y = (j + 0.5) * ch + (2 * next() - 1) * (half - r);
			const avoid = (list: number[]) => [
				i > 0 ? list[j * cols + i - 1] : -1,
				j > 0 ? list[(j - 1) * cols + i] : -1,
				j > 0 ? list[(j - 1) * cols + Math.max(0, Math.min(cols - 1, i + (offset ? 1 : -1)))] : -1
			];
			let kind = pickKind(next());
			const nearKinds = avoid(kinds);
			for (let k = 0; k < KINDS.length && nearKinds.includes(kind); k++) {
				kind = (kind + 1) % KINDS.length;
			}
			let band = Math.floor(next() * COLORS);
			const nearBands = avoid(bands);
			for (let k = 0; k < COLORS && nearBands.includes((band + shift) % COLORS); k++) {
				band = (band + 1) % COLORS;
			}
			band = (band + shift) % COLORS;
			kinds.push(kind);
			bands.push(band);
			out.push({
				kind: KINDS[kind],
				x,
				y,
				r,
				angle: Math.floor(next() * 360),
				band,
				line: r * lerp(LINE_MIN, LINE_MAX, thickness),
				steps: 3 + Math.floor(next() * 3)
			});
		}
	}
	return out;
}

/** Corners of a regular polygon around the origin, the first one up. */
function corners(n: number, r: number): string {
	const pts: string[] = [];
	for (let k = 0; k < n; k++) {
		const a = (2 * Math.PI * k) / n - Math.PI / 2;
		pts.push(`${num(r * Math.cos(a))} ${num(r * Math.sin(a))}`);
	}
	return `M${pts[0]}L${pts.slice(1).join(' ')}Z`;
}

/** One piece as SVG, drawn around the origin and placed with a transform. */
function pieceEl(p: Piece, fill: string): string {
	const transform = `translate(${num(p.x)} ${num(p.y)}) rotate(${p.angle})`;
	const stroke = {
		fill: 'none',
		stroke: fill,
		'stroke-width': p.line,
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round',
		transform
	};
	// Stroked kinds keep their centre line `inner` from the origin, so the stroke stays inside r.
	const inner = p.r - p.line / 2;
	switch (p.kind) {
		case 'squiggle': {
			// Half waves as quadratic pieces: the control point twice as far out as the crest.
			const a = WAVE * inner;
			const L = Math.sqrt(inner * inner - a * a);
			const n = p.steps + 1;
			const step = (2 * L) / n;
			let d = `M${num(-L)} 0Q${num(-L + step / 2)} ${num(2 * a)} ${num(-L + step)} 0`;
			for (let k = 2; k <= n; k++) d += `T${num(-L + k * step)} 0`;
			return el('path', { d, ...stroke });
		}
		case 'zigzag': {
			const a = WAVE * inner;
			const L = Math.sqrt(inner * inner - a * a);
			const n = p.steps + 2;
			const pts: string[] = [];
			for (let k = 0; k <= n; k++) {
				pts.push(`${num(-L + (2 * L * k) / n)} ${num(k % 2 ? -a : a)}`);
			}
			return el('path', { d: `M${pts[0]}L${pts.slice(1).join(' ')}`, ...stroke });
		}
		case 'triangle':
			return el('path', { d: corners(3, p.r), fill, transform });
		case 'outline':
			return el('path', { d: corners(3, inner), ...stroke });
		case 'half':
			return el('path', {
				d: `M${num(-p.r)} 0A${num(p.r)} ${num(p.r)} 0 0 1 ${num(p.r)} 0Z`,
				fill,
				transform
			});
		case 'ring':
			return el('circle', { r: inner, ...stroke, transform });
		case 'cross':
			return el('path', {
				d: `M${num(-inner)} 0H${num(inner)}M0 ${num(-inner)}V${num(inner)}`,
				...stroke
			});
		case 'dashes': {
			// Three short parallel bars, the outer ones at the circle's reach.
			const gap = inner * 0.55;
			const len = Math.sqrt(inner * inner - gap * gap);
			let d = '';
			for (const y of [-gap, 0, gap]) d += `M${num(-len)} ${num(y)}H${num(len)}`;
			return el('path', { d, ...stroke });
		}
		case 'dots': {
			// A square grid of dots whose corner dots touch the circle.
			const n = p.steps;
			const dot = p.r / (n * 1.6);
			const span = (p.r - dot) / Math.SQRT2;
			let children = '';
			for (let a = 0; a < n; a++) {
				for (let b = 0; b < n; b++) {
					const cx = -span + (2 * span * a) / (n - 1);
					const cy = -span + (2 * span * b) / (n - 1);
					children += el('circle', { cx, cy, r: dot });
				}
			}
			return el('g', { fill, transform }, children);
		}
	}
}

/** Squiggles, triangles, dot grids and zigzags scattered like 1980s Memphis confetti (catalog #28). */
const memphis: PatternModule = {
	id: 'memphis',
	name: 'Memphis',
	category: 'geometry',
	params: { count: COUNT, size: SIZE, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		let out = el('rect', { width, height, fill: background });
		for (const piece of layout(width, height, params, rng))
			out += pieceEl(piece, colors[piece.band]);
		return out;
	}
};

export default memphis;
