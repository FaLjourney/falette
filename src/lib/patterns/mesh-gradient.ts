import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Candidate spots per point placed so far, the new one included (Mitchell's best-candidate): each point keeps the one farthest from the points before it, which spaces them evenly without a grid look. */
const CANDIDATES = 6;
/** Longest half-opacity radius of a point, as a share of its distance to the nearest point painted before it: later points never bury an earlier color. */
const CAP = 0.8;
/** Margin of the area the candidates come from, as a share of the width and of the height: every point's core stays on the canvas. */
const INSET = 0.08;
/** Half-opacity radius of a point at spread 0, as a share of the point spacing: neighbours still touch, with the background between them. */
const REACH_MIN = 0.6;
/** ...and at spread 1: neighbours overlap, so the colors cover nearly the whole canvas. */
const REACH_MAX = 1.2;
/** Size spread between the points of one seed: each point is 1 ± SIZE_VAR times the average. */
const SIZE_VAR = 0.25;
/** Longest stretch of a point, long axis over short axis, at the same area: ovals in any direction read as melting color, not as a row of discs. */
const STRETCH = 1.8;
/** Falloff exponent at softness 0: a broad core of pure color and a quicker fade, still without a visible rim. */
const SHARP = 4;
/** Falloff exponent at softness 1: a gaussian, the softest shape without a peak at the centre. */
const SOFT = 2;
/** Opacity of the falloff curve at the gradient's rim before it is shifted down to exactly 0. */
const TAIL = 0.002;
/** Opacity stops of each point's gradient: the linear pieces between them stay invisible. */
const STOPS = 25;

/**
 * One color point: an oval with its centre, its two radii where the opacity reaches 0, the turn of
 * its first axis in degrees, and `band`, the pattern color, given by the point's place along the
 * seed's flow direction.
 */
export interface ColorPoint {
	x: number;
	y: number;
	rx: number;
	ry: number;
	turn: number;
	band: number;
}

/** The points in paint order, and the falloff exponent they share. */
export interface Layout {
	points: ColorPoint[];
	power: number;
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the mesh. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const n = Number(params.count);

	// Seed: exactly 9 draws, in this order, before anything the params touch. Each of the
	// COUNT.max slots gets its own stream, so count only adds or removes points at the end.
	const flow = 2 * Math.PI * rng();
	const streams = Array.from({ length: COUNT.max }, () => (rng() * 2 ** 32) >>> 0);

	// Best-candidate placement in pixels, so the spacing holds on every screen shape. Each slot
	// then draws its size, stretch and turn from the same stream.
	const spots: [number, number][] = [];
	const shapes: { gap: number; size: number; aspect: number; turn: number }[] = [];
	for (let i = 0; i < n; i++) {
		const next = mulberry32(streams[i]);
		let best: [number, number] = [0, 0];
		let bestGap = -1;
		for (let c = 0; c < CANDIDATES * (i + 1); c++) {
			const spot: [number, number] = [
				lerp(INSET, 1 - INSET, next()),
				lerp(INSET, 1 - INSET, next())
			];
			let gap = Infinity;
			for (const [u, v] of spots) {
				gap = Math.min(gap, Math.hypot((u - spot[0]) * width, (v - spot[1]) * height));
			}
			if (gap > bestGap) [best, bestGap] = [spot, gap];
		}
		spots.push(best);
		shapes.push({
			gap: bestGap,
			size: 1 + SIZE_VAR * (2 * next() - 1),
			aspect: Math.sqrt(lerp(1, STRETCH, next())),
			turn: 180 * next()
		});
	}

	// Colors follow the flow direction across the canvas, in its own 0..1 coordinates so a seed
	// keeps its direction on every screen: neighbours get neighbouring palette colors, so overlaps
	// blend related colors rather than mixing far-apart ones into mud.
	const along = spots.map(([u, v]) => (u - 0.5) * Math.cos(flow) + (v - 0.5) * Math.sin(flow));
	const order = along.map((_, i) => i).sort((a, b) => along[a] - along[b]);
	const band = new Array<number>(n);
	order.forEach((slot, rank) => (band[slot] = rank));

	// Falloff opacity is exp(-(t / w)^power) over t = distance / r, shifted so it ends at 0 on the
	// rim. The radius is set from the half-opacity distance, so softness changes the fade, not the
	// size; spacing follows the canvas area per point, or its length per point on strips.
	const power = lerp(SHARP, SOFT, Number(params.softness));
	const half = (Math.log(2 / (1 + TAIL)) / Math.log(1 / TAIL)) ** (1 / power);
	const spacing = Math.max(Math.sqrt((width * height) / n), Math.max(width, height) / n);
	const reach = lerp(REACH_MIN, REACH_MAX, Number(params.spread)) * spacing;
	return {
		points: spots.map(([u, v], i) => {
			const { gap, size, aspect, turn } = shapes[i];
			const r = Math.min(reach * size, (CAP * gap) / aspect) / half;
			return { x: u * width, y: v * height, rx: r * aspect, ry: r / aspect, turn, band: band[i] };
		}),
		power
	};
}

/** Opacity at STOPS even steps from the centre (1) to the rim (0) for this falloff exponent. */
export function falloff(power: number): number[] {
	const w = Math.log(1 / TAIL) ** (-1 / power);
	return Array.from(
		{ length: STOPS },
		(_, j) => (Math.exp(-((j / (STOPS - 1) / w) ** power)) - TAIL) / (1 - TAIL)
	);
}

/**
 * Soft color points that melt into each other in every direction over the background (catalog #3).
 * SVG has no usable mesh gradient, so each point is a full-canvas rect with a radial gradient of
 * one color whose opacity fades out: the color itself never changes along the gradient, so the
 * sRGB blending of the stops never dulls it, and nothing is drawn outside the viewBox (ENG-01).
 */
const meshGradient: PatternModule = {
	id: 'mesh-gradient',
	name: 'Mesh gradient',
	category: 'gradient',
	params: { count: COUNT, spread: SPREAD, softness: SOFTNESS },
	colorCount: (params) => Number(params.count),
	generate({ width, height, params, rng, background, colors }) {
		const { points, power } = layout(width, height, params, rng);
		const ramp = falloff(power);
		// A unit circle around the origin, moved, turned and stretched into the point's oval.
		const gradients = points.map(({ x, y, rx, ry, turn, band }) => ({
			attrs: {
				gradientUnits: 'userSpaceOnUse',
				cx: 0,
				cy: 0,
				r: 1,
				gradientTransform: [
					`translate(${num(x)} ${num(y)})`,
					`rotate(${num(turn)})`,
					`scale(${num(rx)} ${num(ry)})`
				].join(' ')
			},
			body: ramp
				.map((opacity, j) =>
					el('stop', {
						offset: `${num((j / (STOPS - 1)) * 100)}%`,
						'stop-color': colors[band],
						'stop-opacity': opacity
					})
				)
				.join('')
		}));
		// The IDs come from the gradients themselves, so SVGs inlined on one page never borrow
		// each other's; the index tells the points of one SVG apart.
		const all = gradients.map(({ attrs, body }) => el('radialGradient', attrs, body)).join('');
		const prefix = `m${hashSeed(all).toString(36)}-`;
		const id = (i: number) => `${prefix}${i}`;
		const defs = gradients.map(({ attrs, body }, i) =>
			el('radialGradient', { id: id(i), ...attrs }, body)
		);
		let out = el('defs', {}, defs.join('')) + el('rect', { width, height, fill: background });
		for (let i = 0; i < points.length; i++) {
			out += el('rect', { width, height, fill: `url(#${id(i)})` });
		}
		return out;
	}
};

export default meshGradient;
