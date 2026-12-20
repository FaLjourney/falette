import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 2, max: 12, step: 1, default: 5 };
const PETALS: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const DEPTH: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const SHAPE: ChoiceParamDef = {
	type: 'choice',
	options: ['rose', 'star', 'mixed'],
	default: 'rose'
};

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Diameter of the largest bloom times count, as a share of the shorter side: 36% of it at the default count. */
const DIAMETER = 1.8;
/** Smallest bloom as a share of the largest: small buds fill the gaps between the big blooms. */
const RATIO_MIN = 0.3;
/** Space between blooms, as a share of the largest radius. */
const SPACE = 0.08;
/** Candidate centres per area of the smallest bloom (with its space): enough to fill the gaps down to it. */
const FILL = 6;
/** Most largest-size blooms the canvas holds, which bounds render time and file size on Custom strips (DEV-04). */
const MAX_LARGE = 100;
/** Most candidate centres, which bounds render time (ENG-07). */
const MAX_CANDIDATES = 60_000;
/** Shallowest notch between petals at depth 0, as a share of the radius: even then the petals show. */
const DEPTH_MIN = 0.25;
/** Exponent of a rose petal, |cos|^p: below 1 the petals swell round and meet in sharp notches, like r = cos(kθ). */
const ROSE_POWER = 0.6;
/** Exponent of a star ray, (1 - |t|)^p: above 1 the sides curve in to a sharp tip. */
const STAR_POWER = 1.7;
/** Fewest and most nested layers per bloom the seed can pick (the core dot comes on top). */
const LAYERS_MIN = 3;
const LAYERS_MAX = 4;
/** Range of the innermost layer's size the seed can pick, as a share of the bloom radius. */
const INNER_MIN = 0.32;
const INNER_MAX = 0.5;
/** Core dot radius as a share of the bloom radius. */
const CORE = 0.12;
/** Longest outline segment in pixels: well under 0.2 px of sagitta on the gently bending petal curves. */
const SEGMENT = 7;
/** Fewest and most outline points per petal (always even, so the tip is a point of its own). */
const PER_PETAL_MIN = 4;
const PER_PETAL_MAX = 40;

/** One nested layer of a bloom. `band` indexes the pattern colors. */
export interface Layer {
	r: number;
	rotation: number;
	star: boolean;
	band: number;
}

/** One bloom: nested petal layers, outermost first, and a core dot. */
export interface Bloom {
	x: number;
	y: number;
	r: number;
	layers: Layer[];
	core: { r: number; band: number };
}

export interface RoseLayout {
	petals: number;
	depth: number;
	blooms: Bloom[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Radius of a petal outline at position t in [-1, 1] across one petal (0 is the tip, ±1 the
 * notches), as a share of the layer radius. Rose: a rose curve petal |cos(πt/2)|^p. Star: a ray
 * with curved-in sides.
 */
function petalRadius(t: number, star: boolean, depth: number): number {
	const g = star ? (1 - Math.abs(t)) ** STAR_POWER : Math.cos((Math.PI * t) / 2) ** ROSE_POWER;
	return 1 - depth * (1 - g);
}

/**
 * Geometry of the blooms. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(
	width: number,
	height: number,
	params: Params,
	rng: () => number
): RoseLayout {
	const count = Number(params.count);
	const petals = Number(params.petals);
	const depth = lerp(DEPTH_MIN, 1, Number(params.depth));
	const shape = String(params.shape);

	// Seed: exactly 4 draws, in this order, before anything the params touch.
	const next = mulberry32((rng() * 2 ** 32) >>> 0);
	const layerCount = LAYERS_MIN + Math.floor(rng() * (LAYERS_MAX - LAYERS_MIN + 1));
	const inner = lerp(INNER_MIN, INNER_MAX, rng());
	const starFirst = rng() < 0.5;

	// Sizes follow the shorter side, so wider screens show more blooms, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	const rMax = Math.max((DIAMETER * unit) / count, Math.sqrt((width * height) / MAX_LARGE)) / 2;
	const rMin = rMax * RATIO_MIN;
	const space = SPACE * rMax;
	const fill = Math.ceil((FILL * width * height) / (rMin + space / 2) ** 2);
	const total = Math.min(MAX_CANDIDATES, fill);

	// Packing like circles' scatter: candidate k sits at the k-th point of the seed's stream and
	// takes the largest size up to its target that keeps `space` from every bloom placed before.
	const cell = 2 * rMax + space;
	const cols = Math.ceil(width / cell);
	const rows = Math.ceil(height / cell);
	const grid: Bloom[][] = Array.from({ length: cols * rows }, () => []);
	const blooms: Bloom[] = [];
	for (let k = 0; k < total; k++) {
		const x = next() * width;
		const y = next() * height;
		const spin = next();
		const offset = Math.floor(next() * COLORS);
		let r = rMax * (rMin / rMax) ** (k / total);
		const ix = Math.floor(x / cell);
		const iy = Math.floor(y / cell);
		search: for (let i = Math.max(0, ix - 1); i <= Math.min(cols - 1, ix + 1); i++) {
			for (let j = Math.max(0, iy - 1); j <= Math.min(rows - 1, iy + 1); j++) {
				for (const b of grid[j * cols + i]) {
					r = Math.min(r, Math.hypot(b.x - x, b.y - y) - b.r - space);
					if (r < rMin) break search;
				}
			}
		}
		if (r < rMin) continue;

		// Layers shrink towards the core, each turned half a petal so its petals fill the notches
		// of the one below; colors step through the palette from the bloom's own offset.
		const base = (2 * Math.PI * spin) / petals;
		const layers: Layer[] = [];
		for (let i = 0; i < layerCount; i++) {
			layers.push({
				r: r * lerp(1, inner, i / (layerCount - 1)),
				rotation: base + (i * Math.PI) / petals,
				star: shape === 'star' || (shape === 'mixed' && (i % 2 === 0) === starFirst),
				band: (offset + i) % COLORS
			});
		}
		const bloom = { x, y, r, layers, core: { r: CORE * r, band: (offset + layerCount) % COLORS } };
		blooms.push(bloom);
		grid[iy * cols + ix].push(bloom);
	}
	return { petals, depth, blooms };
}

/** Outline of one layer: `petals` petals sampled evenly, tips and notches exactly. */
function layerPoints(x: number, y: number, layer: Layer, petals: number, depth: number): Point[] {
	const arc = (2 * Math.PI * layer.r) / petals;
	const half = Math.min(PER_PETAL_MAX, Math.max(PER_PETAL_MIN, Math.ceil(arc / SEGMENT))) / 2;
	const per = 2 * Math.ceil(half);
	const points: Point[] = [];
	for (let p = 0; p < petals; p++) {
		for (let j = 0; j < per; j++) {
			const t = (2 * j) / per - 1;
			const angle = layer.rotation + ((2 * Math.PI) / petals) * (p + (t + 1) / 2);
			const rr = layer.r * petalRadius(t, layer.star, depth);
			points.push([x + rr * Math.sin(angle), y - rr * Math.cos(angle)]);
		}
	}
	return points;
}

/** Blooms of rose curves and superformula-like stars, packed over the canvas (catalog #32). */
const roseCurves: PatternModule = {
	id: 'rose-curves',
	name: 'Rose curves',
	category: 'math',
	params: { count: COUNT, petals: PETALS, depth: DEPTH, shape: SHAPE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { petals, depth, blooms } = layout(width, height, params, rng);
		let out = el('rect', { width, height, fill: background });
		for (const b of blooms) {
			for (const layer of b.layers) {
				const points = layerPoints(b.x, b.y, layer, petals, depth);
				out += polygonEl(points, width, height, { fill: colors[layer.band] });
			}
			out += circleEl(b.x, b.y, b.core.r, width, height, { fill: colors[b.core.band] });
		}
		return out;
	}
};

export default roseCurves;
