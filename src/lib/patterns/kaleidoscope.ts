import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 8 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SHAPE: ChoiceParamDef = {
	type: 'choice',
	options: ['shards', 'petals', 'dots'],
	default: 'shards'
};

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Scale of the mandala as a share of the longer side, when that beats the shorter side: strips still show a few rings across, not hundreds. */
const LONG_SCALE = 0.25;
/** Narrowest innermost ring the seed can pick, as a share of the scale. */
const RING_MIN = 0.07;
/** Widest innermost ring the seed can pick, on the same scale. */
const RING_MAX = 0.12;
/** Widening of the rings outwards: a ring at one scale from the centre is this much wider than the first, so pieces grow towards the edges. */
const GROW = 0.9;
/** Most rings, which bounds render time and file size on Custom strips (DEV-04). */
const MAX_RINGS = 40;
/** Pieces per ring width of arc at density 0: sparse, the background shows between them. */
const FILL_MIN = 0.5;
/** Pieces per ring width of arc at density 1: overlapping glass. */
const FILL_MAX = 2.2;
/** Smallest and largest piece, as a share of its ring width (radius of its outline). */
const SIZE_MIN = 0.45;
const SIZE_MAX = 1.15;
/** Range of fill opacity the seed can pick for a piece: overlaps mix like coloured glass. */
const OPACITY_MIN = 0.55;
const OPACITY_MAX = 0.95;
/** Chance that a piece takes its ring's color rather than a random one: rings read as bands. */
const RING_COLOR = 0.6;
/** Points per side of a petal outline: the lens stays smooth at 4K sizes. */
const PETAL_POINTS = 12;
/** Thinnest petal, as its width over its length. */
const PETAL_THIN = 0.3;
/** Smallest dot kept after it is shrunk to fit its wedge, in pixels. */
const DOT_MIN = 0.75;
/** Jitter of a shard corner within its slot of the turn (1 is the whole slot): irregular but never degenerate. */
const CORNER_JITTER = 0.7;
/** Random draws per piece; fixed, so more pieces in a ring never reshuffle the earlier ones. */
const DRAWS = 16;

/** One piece of glass in the first wedge, before mirroring: `band` indexes the pattern colors. */
export interface Piece {
	band: number;
	opacity: number;
	/** Outline relative to the centre, already cut to the wedge (shards and petals). */
	points?: Point[];
	/** Dot relative to the centre, inside the wedge (dots). */
	dot?: { x: number; y: number; r: number };
}

/** The mandala: its centre, its order (wedge pairs) and the pieces of the first wedge. */
export interface Layout {
	cx: number;
	cy: number;
	folds: number;
	pieces: Piece[];
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Cuts a polygon (relative to the centre) to the wedge between angles 0 and `alpha` (CSS angles:
 * 0 up, clockwise). The wedge is convex for alpha < π, so two half-plane passes suffice.
 */
function clipWedge(points: Point[], alpha: number): Point[] {
	const c = Math.cos(alpha);
	const s = Math.sin(alpha);
	const sides: ((p: Point) => number)[] = [(p) => p[0], (p) => -(p[0] * c + p[1] * s)];
	let out = points;
	for (const distance of sides) {
		const input = out;
		out = [];
		for (let i = 0; i < input.length; i++) {
			const a = input[(i + input.length - 1) % input.length];
			const b = input[i];
			const da = distance(a);
			const db = distance(b);
			if (da >= 0 !== db >= 0) {
				const t = da / (da - db);
				out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
			}
			if (db >= 0) out.push(b);
		}
		if (out.length < 3) return [];
	}
	return out;
}

/**
 * Geometry of the kaleidoscope. It depends only on the canvas size, the params and the seed, never
 * on colors, so light and dark variants match (MODE-01). Pieces sit in rings around the centre;
 * each ring has its own stream, and each piece takes DRAWS draws from it, so density and the
 * order only add or move pieces instead of reshuffling the whole seed.
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const folds = Number(params.count);
	const density = Number(params.density);
	const shape = String(params.shape);

	// Seed: exactly 4 draws, in this order, before anything the params touch.
	const ringDraw = rng();
	const colorStart = Math.floor(rng() * COLORS);
	const colorStep = rng() < 0.5 ? 1 : 2;
	const base = (rng() * 2 ** 32) >>> 0;

	const cx = width / 2;
	const cy = height / 2;
	const scale = Math.max(Math.min(width, height), LONG_SCALE * Math.max(width, height));
	const reach = Math.hypot(cx, cy);
	const alpha = Math.PI / folds;
	const fill = lerp(FILL_MIN, FILL_MAX, density);

	const pieces: Piece[] = [];
	let inner = 0;
	for (let i = 0; i < MAX_RINGS && inner < reach; i++) {
		const w = lerp(RING_MIN, RING_MAX, ringDraw) * scale * (1 + (GROW * inner) / scale);
		const outer = inner + w;
		const mid = (inner + outer) / 2;
		const next = mulberry32((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
		const ringBand = (colorStart + i * colorStep) % COLORS;
		const n = Math.max(1, Math.round((fill * mid * alpha) / w + 0.5 * density));
		for (let k = 0; k < n; k++) {
			const d = Array.from({ length: DRAWS }, next);
			const r = lerp(inner, outer, d[0]);
			const theta = alpha * d[1];
			const x = r * Math.sin(theta);
			const y = -r * Math.cos(theta);
			const size = lerp(SIZE_MIN, SIZE_MAX, d[2]) * w;
			const band = d[3] < RING_COLOR ? ringBand : Math.floor(d[4] * COLORS);
			const opacity = lerp(OPACITY_MIN, OPACITY_MAX, d[5]);
			const turn = 2 * Math.PI * d[6];
			if (shape === 'dots') {
				// Shrunk to fit its wedge, so a dot and its mirror images touch at most.
				const fit = Math.min(size * 0.7, x, -(x * Math.cos(alpha) + y * Math.sin(alpha)));
				if (fit >= DOT_MIN) pieces.push({ band, opacity, dot: { x, y, r: fit } });
				continue;
			}
			const outline: Point[] = [];
			if (shape === 'petals') {
				// A lens from tip to tip, `size` long each way, bulging by `bulge` at its middle.
				const bulge = size * lerp(PETAL_THIN, 1, d[7]) * 0.5;
				const ux = Math.cos(turn);
				const uy = Math.sin(turn);
				for (let j = 0; j < 2 * PETAL_POINTS; j++) {
					const t = -1 + (2 * (j % PETAL_POINTS)) / PETAL_POINTS;
					const side = j < PETAL_POINTS ? 1 : -1;
					const along = side * t * size;
					const across = side * bulge * (1 - t * t);
					outline.push([x + along * ux - across * uy, y + along * uy + across * ux]);
				}
			} else {
				// A shard: 3 to 5 corners, each jittered within its own slot of the turn, so it stays a
				// simple polygon and never collapses into a hairline sliver.
				const corners = 3 + Math.floor(d[7] * 3);
				for (let j = 0; j < corners; j++) {
					const a = turn + (2 * Math.PI * (j + CORNER_JITTER * (d[8 + j] - 0.5))) / corners;
					const rr = size * lerp(0.55, 1, d[(8 + corners + j) % DRAWS]);
					outline.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]);
				}
			}
			const points = clipWedge(outline, alpha);
			if (points.length >= 3) pieces.push({ band, opacity, points });
		}
		inner = outer;
	}
	return { cx, cy, folds, pieces };
}

/**
 * Kaleidoscope: random pieces of coloured glass in one wedge, mirrored and turned around the
 * centre into a mandala with radial symmetry (catalog #46). Each copy is cut at the canvas edges,
 * so nothing is drawn outside the viewBox (ENG-01).
 */
const kaleidoscope: PatternModule = {
	id: 'kaleidoscope',
	name: 'Kaleidoscope',
	category: 'math',
	params: { count: COUNT, density: DENSITY, shape: SHAPE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { cx, cy, folds, pieces } = layout(width, height, params, rng);
		// Turn k and its mirror image: the wedge [0, α] maps to [2kα, (2k+1)α] and [(2k-1)α, 2kα].
		const maps: ((p: Point) => Point)[] = [];
		for (let k = 0; k < folds; k++) {
			const c = Math.cos((2 * Math.PI * k) / folds);
			const s = Math.sin((2 * Math.PI * k) / folds);
			maps.push(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
			maps.push(([x, y]) => [cx - x * c - y * s, cy - x * s + y * c]);
		}
		let out = el('rect', { width, height, fill: background });
		for (const { band, opacity, points, dot } of pieces) {
			const attrs = { fill: colors[band], 'fill-opacity': opacity };
			for (const map of maps) {
				if (dot) {
					const [x, y] = map([dot.x, dot.y]);
					out += circleEl(x, y, dot.r, width, height, attrs);
				} else if (points) {
					out += polygonEl(points.map(map), width, height, attrs);
				}
			}
		}
		return out;
	}
};

export default kaleidoscope;
