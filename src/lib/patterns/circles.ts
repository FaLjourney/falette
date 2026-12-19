import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['scatter', 'rings'], default: 'scatter' };
const COUNT: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 6 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.2 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Diameter of the largest scattered circle times count, as a share of the shorter side: 30% of it at the default count. */
const DIAMETER = 1.8;
/** Smallest scattered circle at variation 1, as a share of the largest: a 10x range of sizes. */
const RATIO_MIN = 0.1;
/** Space between scattered circles at gap 1, as a share of the largest radius. */
const SPACE_MAX = 0.6;
/** Candidate centres per area of the smallest circle (with its space): enough to fill the gaps down to it. */
const FILL = 8;
/** Most largest-size circles the canvas holds, which bounds render time and file size: only Custom strips at the top counts reach it (DEV-04). */
const MAX_LARGE = 400;
/** Most candidate centres, which bounds render time (ENG-07) to about 0.3 s: high counts with high variation reach it on every screen and fill their smallest gaps a little less. */
const MAX_CANDIDATES = 200_000;
/** The focus of the rings lies in this share of the width and the height, around the middle. */
const FOCUS_SPAN = 0.7;
/** Strongest lean of the rings: each disc's centre sits this share of its radius from the focus, so the rings crowd on one side. Below 1, so the discs stay nested. */
const LEAN_MAX = 0.6;
/** Flattest and steepest growth of the ring radii, r ∝ t^p for the t-th ring: above 1 the rings narrow towards the focus. */
const GROWTH_MIN = 0.9;
const GROWTH_MAX = 1.7;
/** Width rhythm of the rings at variation 1: the widest is up to e^(2 SPREAD), about 5x, wider than the narrowest. */
const SPREAD = 0.8;
/** Largest background share of each ring at gap 1: thin colored rings with wide gaps. */
const GAP_MAX = 0.75;
/** Most rings on the canvas: only Custom strips at the top counts reach it, and their rings widen (DEV-04). */
const MAX_RINGS = 120;
/** Share of seeds whose ring colors run back and forth (1 2 3 4 5 4 3 2) instead of repeating. */
const MIRROR = 0.5;
/** Largest distance of a corner of a cut disc from the true circle, in pixels. */
const TOLERANCE = 0.05;
/** circleEl caps a cut circle at 720 corners, which keeps TOLERANCE only up to about this radius. */
const CIRCLE_EL_MAX_R = 5000;

/** One disc, painted in order. `band` indexes the pattern colors; -1 is the background. */
export interface Disc {
	x: number;
	y: number;
	r: number;
	band: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Random circles that keep `space` apart, largest first. Candidate k sits at the k-th point of the
 * seed's stream, so params change sizes but not where circles stand. Each takes its target size,
 * shrinking down to the smallest size where a neighbour is nearer; one that fits no smaller is
 * left out.
 */
function scatter(
	width: number,
	height: number,
	count: number,
	variation: number,
	gap: number,
	next: () => number
): Disc[] {
	// Sizes follow the shorter side, so wider screens show more circles, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	const rMax = Math.max((DIAMETER * unit) / count, Math.sqrt((width * height) / MAX_LARGE)) / 2;
	const rMin = rMax * RATIO_MIN ** variation;
	const space = SPACE_MAX * gap * rMax;
	const fill = Math.ceil((FILL * width * height) / (rMin + space / 2) ** 2);
	const total = Math.min(MAX_CANDIDATES, fill);

	// Cells as wide as the farthest neighbour that can touch a new circle: 3 x 3 of them hold all.
	const cell = 2 * rMax + space;
	const cols = Math.ceil(width / cell);
	const rows = Math.ceil(height / cell);
	const grid: Disc[][] = Array.from({ length: cols * rows }, () => []);
	const out: Disc[] = [];
	for (let k = 0; k < total; k++) {
		const x = next() * width;
		const y = next() * height;
		const band = Math.floor(next() * COLORS);
		// Targets shrink evenly on a log scale, from the largest to the smallest circle.
		let r = rMax * (rMin / rMax) ** (k / total);
		const ix = Math.floor(x / cell);
		const iy = Math.floor(y / cell);
		// Most late candidates fall inside a circle: stop as soon as one rules the candidate out.
		search: for (let i = Math.max(0, ix - 1); i <= Math.min(cols - 1, ix + 1); i++) {
			for (let j = Math.max(0, iy - 1); j <= Math.min(rows - 1, iy + 1); j++) {
				for (const d of grid[j * cols + i]) {
					r = Math.min(r, Math.hypot(d.x - x, d.y - y) - d.r - space);
					if (r < rMin) break search;
				}
			}
		}
		if (r < rMin) continue;
		const disc = { x, y, r, band };
		out.push(disc);
		grid[iy * cols + ix].push(disc);
	}
	return out;
}

/** The seed's look of the rings, drawn before anything the params touch. */
interface RingSeed {
	fx: number;
	fy: number;
	angle: number;
	lean: number;
	growth: number;
	mirror: boolean;
	reverse: boolean;
	widths: number;
}

/**
 * Nested discs around the focus, painted from the outside in: ring t (0 is the core) reaches out to
 * radius (unit / 2) (t / count)^growth, so `count` rings fill a circle as wide as the shorter side
 * and rings continue until they cover every corner. Each disc's centre sits `lean` times its radius
 * from the focus, so the discs stay nested and crowd towards one side.
 */
function rings(
	width: number,
	height: number,
	count: number,
	variation: number,
	gap: number,
	seed: RingSeed
): Disc[] {
	const unit = Math.min(width, height);
	const fx = width * lerp((1 - FOCUS_SPAN) / 2, (1 + FOCUS_SPAN) / 2, seed.fx);
	const fy = height * lerp((1 - FOCUS_SPAN) / 2, (1 + FOCUS_SPAN) / 2, seed.fy);
	const ux = Math.cos(seed.angle);
	const uy = Math.sin(seed.angle);
	const { lean, growth } = seed;

	// Smallest outer radius that holds every corner: for corner v (from the focus) it solves
	// |v - lean r u| = r.
	let outer = 0;
	for (const [x, y] of [
		[0, 0],
		[width, 0],
		[0, height],
		[width, height]
	]) {
		const vx = x - fx;
		const vy = y - fy;
		const along = vx * ux + vy * uy;
		const root = Math.sqrt(lean ** 2 * along ** 2 + (1 - lean ** 2) * (vx ** 2 + vy ** 2));
		outer = Math.max(outer, (root - lean * along) / (1 - lean ** 2));
	}

	// Ring widths from the seed's own stream, so any number of rings keeps its rhythm. Where
	// MAX_RINGS rings fall short of the outer radius, all of them widen until the last one reaches it.
	const next = mulberry32(seed.widths);
	const ends: number[] = [];
	let t = 0;
	while (ends.length < MAX_RINGS) {
		t += Math.exp(SPREAD * variation * (2 * next() - 1));
		ends.push(t);
	}
	const half = unit / 2;
	let ringCount = ends.findIndex((e) => half * (e / count) ** growth >= outer) + 1;
	let scale = half;
	if (ringCount === 0) {
		ringCount = MAX_RINGS;
		scale = outer / (ends[MAX_RINGS - 1] / count) ** growth;
	}
	const radius = (e: number) => scale * (e / count) ** growth;

	// Colors step through the palette from the core out, repeating or running back and forth.
	const cycle = seed.mirror ? 2 * COLORS - 2 : COLORS;
	const bandOf = (k: number) => {
		const c = k % cycle;
		const band = c < COLORS ? c : cycle - c;
		return seed.reverse ? COLORS - 1 - band : band;
	};
	const disc = (r: number, band: number): Disc => ({
		x: fx + lean * r * ux,
		y: fy + lean * r * uy,
		r,
		band
	});

	// Each ring but the core: its color over the outer part, the background over the gap share.
	const share = GAP_MAX * gap;
	const out: Disc[] = [];
	for (let k = ringCount - 1; k > 0; k--) {
		const r = radius(ends[k]);
		const inner = radius(ends[k - 1]);
		out.push(disc(r, bandOf(k)));
		if (share > 0) out.push(disc(lerp(inner, r, share), -1));
	}
	out.push(disc(radius(ends[0]), bandOf(0)));
	return out;
}

/**
 * Geometry of the circles, painted in order. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Disc[] {
	const count = Number(params.count);
	const variation = Number(params.variation);
	const gap = Number(params.gap);

	// Seed: exactly 9 draws, in this order, for both types, so switching the type keeps each look.
	const scatterSeed = (rng() * 2 ** 32) >>> 0;
	const seed: RingSeed = {
		fx: rng(),
		fy: rng(),
		angle: 2 * Math.PI * rng(),
		lean: LEAN_MAX * rng(),
		growth: lerp(GROWTH_MIN, GROWTH_MAX, rng()),
		mirror: rng() < MIRROR,
		reverse: rng() < 0.5,
		widths: (rng() * 2 ** 32) >>> 0
	};
	return params.type === 'rings'
		? rings(width, height, count, variation, gap, seed)
		: scatter(width, height, count, variation, gap, mulberry32(scatterSeed));
}

/**
 * A disc cut to the canvas, like circleEl, but with as many corners as TOLERANCE needs: the outer
 * rings reach far past the corners, where circleEl's corner cap would show as facets.
 */
function discEl({ x, y, r }: Disc, width: number, height: number, fill: string): string {
	if (r <= CIRCLE_EL_MAX_R) return circleEl(x, y, r, width, height, { fill });
	const sides = Math.ceil(Math.PI / Math.acos(1 - TOLERANCE / r));
	const points: Point[] = [];
	for (let i = 0; i < sides; i++) {
		const angle = (2 * Math.PI * i) / sides;
		points.push([x + r * Math.cos(angle), y + r * Math.sin(angle)]);
	}
	return polygonEl(points, width, height, { fill });
}

/** Circles scattered at random, or nested rings narrowing towards one focus (catalog #7). */
const circles: PatternModule = {
	id: 'circles',
	name: 'Circles',
	category: 'geometry',
	params: { type: TYPE, count: COUNT, variation: VARIATION, gap: GAP },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		let out = el('rect', { width, height, fill: background });
		for (const disc of layout(width, height, params, rng)) {
			out += discEl(disc, width, height, disc.band < 0 ? background : colors[disc.band]);
		}
		return out;
	}
};

export default circles;
