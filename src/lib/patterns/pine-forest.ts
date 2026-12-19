import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const FOG: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Floor of the back layer's ground as a share of the height: it stays above it at every seed and param, so the forest always covers the bottom 30% (DEV-05). */
const FLOOR = 0.3;
/** Highest tree top as a share of the longer side: half the height on portrait and square screens, which keeps the top half free for the lock-screen clock. */
const CAP = 0.5;
/** ...and at most this share of the height, reached on screens 1.4:1 and wider. */
const CAP_HEIGHT = 0.7;
/** Tallest tree of the back layer, as a share of the shorter side: a fine fringe of distant pines. */
const BACK_SIZE = 0.13;
/** Tallest tree of the front layer, as a share of the shorter side, unless the room below its top is smaller. */
const FRONT_SIZE = 0.5;
/** Lowest top of the front layer the seed can pick, as a share of the back one: a deep valley. The front top is the strongest seed axis. */
const FRONT_MIN = 0.6;
/** Highest top of the front layer the seed can pick, on the same scale: a nearly level forest. */
const FRONT_MAX = 0.85;
/** Clearance of the front layer's lowest ground above the bottom edge, as a share of the height. */
const BOTTOM = 0.03;
/** Half the height of the ground's rolls in the back layer, as a share of the shorter side. */
const AMP_BACK = 0.015;
/** Half the height of the ground's rolls in the front layer, on the same scale. */
const AMP_FRONT = 0.04;
/** Strongest uneven spacing of the layers: they crowd towards the front above 0 and towards the back below 0. */
const TAPER = 0.5;
/** Narrowest pines the seed can pick: half-width at the lowest tips over height. */
const SLENDER_MIN = 0.2;
/** Widest pines the seed can pick, on the same scale. */
const SLENDER_MAX = 0.3;
/** Width of each pine around the seed's: from 1 - SLENDER_JITTER to 1 + SLENDER_JITTER times. */
const SLENDER_JITTER = 0.15;
/** Shortest pine as a share of the tallest in its layer. */
const MIN_HEIGHT = 0.55;
/** Distance between neighbouring pines at density 0, in widths of the tallest pine: apart, with ground between them. */
const SPARSE = 1.6;
/** Distance between neighbouring pines at density 1, on the same scale: a closed wall of overlapping crowns. */
const DENSE = 0.35;
/** Spacing of each pine around the average: from 1 - SPACING_JITTER to 1 + SPACING_JITTER times. */
const SPACING_JITTER = 0.4;
/** Period of the groves and clearings along each layer, in shorter sides (in widths / MAX_UNITS on wider strips). */
const GROVE = 0.45;
/** Stretch of the grove noise, whose two octaves seldom leave ±0.5, before it is clamped to [-1, 1]. */
const GROVE_GAIN = 2;
/** Strength of the groves: the spacing ranges over e^±CLUSTER (0.45 to 2.2), so pines crowd in groves and thin out in clearings. */
const CLUSTER = 0.8;
/** Spacing in the back layer as a share of the front one's (in widths of each layer's tallest pine): distant forest reads as one jagged line. */
const BACK_CROWD = 0.55;
/** Lowest pines in a clearing, as a share of those in a grove: groves stand taller. */
const CLEARING = 0.7;
/** Fewest tiers of branches on one pine. */
const TIERS_MIN = 4;
/** Most tiers of branches on one pine. */
const TIERS_MAX = 7;
/** Visible trunk below the lowest tier in the front layer, as a share of the pine's height; it shrinks towards the back. */
const TRUNK = 0.04;
/** Layers farther back than this (0 back, 1 front) sit on the ground without a trunk: a trunk a few pixels tall would leave a dashed line of sky at their feet. */
const TRUNK_NEAR = 0.5;
/** Half-width of the trunk as a share of the pine's half-width. */
const TRUNK_WIDTH = 0.09;
/** Spire above the top tier, in tier heights: a slightly longer tip than the tiers below. */
const SPIRE = 0.7;
/** Inner corner between two tiers, as a share of the next tier's half-width: deep notches read as pine branches. */
const NOTCH = 0.45;
/** Rise of each inner corner above the tips of the tier above it, in tier heights: the branch tips hang. */
const DROOP = 0.25;
/** Rise of the underside of the lowest tier towards the trunk in the front layer, in tier heights; it shrinks and goes with the trunk. */
const UNDERSIDE = 0.2;
/** Irregularity of each branch tip: its reach varies by this share either way, its height by half of it in tier heights. */
const TIP_JITTER = 0.14;
/** Depth of the trunk below the ground at its foot, as a share of the pine's height: deeper than the ground falls across the trunk, or under the branches of a pine without one. */
const SINK = 0.05;
/** Strongest fog at fog 1, as the opacity of the background over the foot of each layer. */
const FOG_MAX = 0.9;
/** Height up to which the fog of each layer reaches, as a share of its tallest pine above its middle ground line. */
const FOG_REACH = 0.75;
/** Distance between ground nodes, as a share of the shorter side. */
const NODE = 1 / 40;
/** Period of the ground's rolls, in shorter sides (in widths / MAX_UNITS on wider strips). */
const WAVE = 0.7;
/** Octaves of the ground and grove noise: gentle rolls with a little irregularity. */
const OCTAVES = 2;
/** Strength of each octave of that noise against the one before. */
const GAIN = 0.4;
/** Distance between the noise rows of neighbouring slots, so layers roll independently. */
const ROW = 3.7;
/** Most shorter sides across the width: Custom strips wider than 10:1 get wider rolls instead of more ground nodes. */
const MAX_UNITS = 10;
/** Most pines across the width of one layer, a floor under the spacing: Custom strips (DEV-04 allows 24:1) space them wider instead, which keeps their file size within ENG-07. */
const MAX_TREES = 240;

/**
 * One layer of the forest in canvas pixels (y down), painted back to front. `band` indexes the
 * pattern colors. The ground runs along the ridge from the left edge to the right edge and closes
 * along the bottom edge; each tree is the outline of one pine, not yet cut at the side edges. All
 * outlines run clockwise, so one path with the nonzero rule joins them into one silhouette.
 * The fog fades in from `fogTop` to `fogBottom` (y) and stays full below.
 */
export interface Layer {
	band: number;
	ground: Point[];
	trees: Point[][];
	fogTop: number;
	fogBottom: number;
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Outline of one pine standing at `x` on the ground (`groundAt`, pixels, y down), `height` tall
 * and `half` wide at its lowest tips, in a layer `near` the front (0 back, 1 front). `jitter`
 * holds 4 · TIERS_MAX draws in [-1, 1] for the branch tips.
 */
function pine(
	x: number,
	groundAt: (x: number) => number,
	height: number,
	half: number,
	near: number,
	tiers: number,
	jitter: number[]
): Point[] {
	// Tiers in pine heights from the foot: the lowest starts above the trunk, the spire ends at 1.
	const y = groundAt(x);
	const stand = near < TRUNK_NEAR ? 0 : near;
	const trunk = TRUNK * stand;
	const tier = (1 - trunk) / (tiers + SPIRE);
	const at = (u: number, v: number, foot = y): Point => [x + u * half, foot - v * height];
	const side = (sign: 1 | -1, offset: number): Point[] => {
		// Without a trunk the underside runs from the sunk foot, so it stays under a sloping ground.
		const out: Point[] = [at(sign * TRUNK_WIDTH, -SINK)];
		if (stand > 0) out.push(at(sign * TRUNK_WIDTH, trunk + UNDERSIDE * stand * tier));
		for (let k = 0; k < tiers; k++) {
			const base = trunk + k * tier;
			// A cone: the tips narrow linearly from 1 at the lowest tier to 0 at the spire.
			const reach = (1 - (base - trunk) / (1 - trunk)) * (1 + TIP_JITTER * jitter[offset + 2 * k]);
			const lift = jitter[offset + 2 * k + 1];
			// Without a trunk the lowest tips sit a little under the ground below them, also where it
			// falls away, so no sliver of sky shows under the branches.
			const grounded = k === 0 && stand === 0;
			const foot = grounded ? Math.max(y, groundAt(x + sign * reach * half)) : y;
			const rise = 0.5 * TIP_JITTER * tier * (grounded ? -(lift + 3) / 4 : lift);
			out.push(at(sign * reach, base + rise, foot));
			if (k < tiers - 1) {
				const next = 1 - (base + tier - trunk) / (1 - trunk);
				out.push(at(sign * NOTCH * next, base + tier + DROOP * tier));
			}
		}
		return out;
	};
	return [...side(-1, 0), at(0, 1), ...side(1, 2 * TIERS_MAX).reverse()];
}

/**
 * Geometry of the forest, back layer first. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layer[] {
	const n = Number(params.layers);
	const density = Number(params.density);

	// Seed: exactly 12 draws, in this order, before anything the params touch. Each of the
	// LAYERS.max slots gets a stream for its pines and reads its own row of the ground noise.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const slender = lerp(SLENDER_MIN, SLENDER_MAX, rng());
	const taper = TAPER * (2 * rng() - 1);
	const frontShare = lerp(FRONT_MIN, FRONT_MAX, rng());
	const streams = Array.from({ length: LAYERS.max }, () => (rng() * 2 ** 32) >>> 0);

	// Heights above the bottom edge. The back pines top out at the cap, and its ground's lowest
	// point stays above FLOOR; the front pines top out lower, its ground stays BOTTOM above the
	// edge. Everything between steps linearly, so tops step down and pines grow towards the front.
	const unit = Math.min(width, height);
	const cap = Math.min(CAP_HEIGHT * height, CAP * Math.max(width, height));
	const room = cap - FLOOR * height;
	const backAmp = Math.min(AMP_BACK * unit, room / 5);
	const backTree = Math.min(BACK_SIZE * unit, room - 2 * backAmp);
	const frontTop = frontShare * cap;
	const frontAmp = AMP_FRONT * unit;
	const frontTree = Math.min(FRONT_SIZE * unit, frontTop - 2 * frontAmp - BOTTOM * height);

	const scale = Math.max(unit, width / MAX_UNITS);
	const count = Math.ceil(width / (NODE * scale));
	const step = width / count;

	const layers: Layer[] = [];
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1);
		const share = t + taper * t * (1 - t);
		const tree = lerp(backTree, frontTree, share);
		const amp = lerp(backAmp, frontAmp, share);
		const mid = lerp(cap, frontTop, share) - tree - amp;
		// The back and front layers take slots 0 and 1, so layers only adds layers between them.
		const slot = i === 0 ? 0 : i === n - 1 ? 1 : i + 1;

		// Ground rolls stretched to exactly [-1, 1], so every seed stays within the bounds above.
		const raw = Array.from({ length: count + 1 }, (_, j) =>
			fbm2D(noise, (j * step) / (WAVE * scale), slot * ROW + 0.5, OCTAVES, GAIN)
		);
		const lo = Math.min(...raw);
		const hi = Math.max(...raw);
		const ys = raw.map((r) => height - mid - amp * (hi > lo ? (2 * (r - lo)) / (hi - lo) - 1 : 0));
		const groundAt = (x: number) => {
			const j = Math.min(count - 1, Math.max(0, Math.floor(x / step)));
			const f = Math.min(1, Math.max(0, x / step - j));
			return lerp(ys[j], ys[j + 1], f);
		};
		const ground: Point[] = [
			[0, height],
			...ys.map((y, j): Point => [j * step, y]),
			[width, height]
		];

		// Pines walk out from a seeded spot near the centre, each side with its own stream and a
		// fixed number of draws per pine, so density moves them without reshuffling them.
		const next = mulberry32(streams[slot]);
		const start = width / 2 + (next() - 0.5) * 2 * slender * tree;
		const sides = [mulberry32((next() * 2 ** 32) >>> 0), mulberry32((next() * 2 ** 32) >>> 0)];
		const spacing = 2 * slender * tree * lerp(SPARSE, DENSE, density) * lerp(BACK_CROWD, 1, share);
		const reach = slender * tree * (1 + SLENDER_JITTER) * (1 + TIP_JITTER);
		const trees: Point[][] = [];
		const plant = (x: number, draws: () => number) => {
			// Groves follow their own noise row: about [-1, 1], clamped so no pine outgrows `tree`.
			const pull = GROVE_GAIN * fbm2D(noise, x / (GROVE * scale), slot * ROW + 2.1, OCTAVES, GAIN);
			const grove = Math.max(-1, Math.min(1, pull));
			const jitter = 1 + SPACING_JITTER * (2 * draws() - 1);
			const gap = Math.max(width / MAX_TREES, spacing * Math.exp(-CLUSTER * grove) * jitter);
			const h = tree * lerp(MIN_HEIGHT, 1, draws()) * lerp(CLEARING, 1, (grove + 1) / 2);
			const half = slender * h * (1 + SLENDER_JITTER * (2 * draws() - 1));
			const tiers = TIERS_MIN + Math.floor(draws() * (TIERS_MAX - TIERS_MIN + 1));
			const tips = Array.from({ length: 4 * TIERS_MAX }, () => 2 * draws() - 1);
			if (x + reach > 0 && x - reach < width) {
				trees.push(pine(x, groundAt, h, half, share, tiers, tips));
			}
			return gap;
		};
		for (let x = start; x - reach < width;) x += plant(x, sides[0]);
		for (let x = start - spacing; x + reach > 0;) x -= plant(x, sides[1]);

		layers.push({
			band: i,
			ground,
			trees,
			fogTop: height - mid - FOG_REACH * tree,
			fogBottom: height - mid + amp
		});
	}
	return layers;
}

/**
 * Layers of pine silhouettes standing on rolling ridges, with fog between them that fades the
 * foot of each layer into the background (catalog #94).
 */
const pineForest: PatternModule = {
	id: 'pine-forest',
	name: 'Pine forest',
	category: 'landscape',
	params: { layers: LAYERS, density: DENSITY, fog: FOG },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const layers = layout(width, height, params, rng);
		const fog = FOG_MAX * Number(params.fog);
		let defs = '';
		let body = '';
		layers.forEach(({ band, ground, trees, fogTop, fogBottom }, i) => {
			// Ground and pines in one path, cut at the edges (ENG-01): no seams where they overlap.
			const d = [ground, ...trees]
				.map((outline) => clipPolygon(outline, width, height))
				.filter((outline) => outline.length >= 3)
				.map(polygonPath)
				.join('');
			body += el('path', { d, fill: colors[band] });
			// Fog over this layer and the ones behind it, under the ones in front; none over the front.
			if (fog === 0 || i === layers.length - 1) return;
			const stops =
				el('stop', { offset: 0, 'stop-color': background, 'stop-opacity': 0 }) +
				el('stop', { offset: 1, 'stop-color': background, 'stop-opacity': num(fog) });
			const attrs = { gradientUnits: 'userSpaceOnUse', x1: 0, y1: fogTop, x2: 0, y2: fogBottom };
			// The ID comes from the gradient itself, so SVGs inlined on one page never borrow each other's.
			const id = `f${hashSeed(el('linearGradient', attrs, stops)).toString(36)}`;
			defs += el('linearGradient', { id, ...attrs }, stops);
			body += el('rect', { y: fogTop, width, height: height - fogTop, fill: `url(#${id})` });
		});
		return el('rect', { width, height, fill: background }) + (defs && el('defs', {}, defs)) + body;
	}
};

export default pineForest;
