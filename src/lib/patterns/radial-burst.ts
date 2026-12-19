import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['burst', 'spiral'], default: 'burst' };
const COUNT: NumberParamDef = { type: 'number', min: 6, max: 36, step: 1, default: 16 };
const TWIST: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Lowest position of the centre the seed can pick, as a share of the width and of the height. */
const CENTER_MIN = 0.25;
/** Highest position of the centre the seed can pick, as a share of the width and of the height. */
const CENTER_MAX = 0.75;
/** Smallest hub disc the seed can pick, as a share of the shorter side: it hides where the rays would meet in a point. */
const HUB_MIN = 0.05;
/** Largest hub disc the seed can pick, on the same scale. */
const HUB_MAX = 0.11;
/** Narrowest ring of background between the hub and the rays the seed can pick, as a share of the hub radius. */
const RING_MIN = 0.3;
/** Widest ring of background between the hub and the rays, on the same scale. */
const RING_MAX = 0.9;
/** Strongest uneven split of the turn: at the seed's most uneven, slots range from 1 - UNEVEN to 1 + UNEVEN times an even one. */
const UNEVEN = 0.7;
/** Narrowest average ray the seed can pick, as a share of its slot; the rest is background. */
const SHARE_MIN = 0.35;
/** Widest average ray the seed can pick, on the same scale. */
const SHARE_MAX = 0.7;
/** Spread of each ray's share around the average, either way. */
const SHARE_JITTER = 0.15;
/** Lean of the straight rays from the radial direction at twist 1, in radians (45 degrees): a pinwheel. */
const LEAN = Math.PI / 4;
/** Curl of the spiral arms at twist 0, in radians of turn per e-fold of radius: an arm crosses each circle at atan(curl) from radial, here 22 degrees. */
const CURL_MIN = 0.4;
/** Curl of the spiral arms at twist 1, on the same scale: 72 degrees from radial, close to rings. */
const CURL_MAX = 3;
/** Largest distance between a spiral arm and the polygon that draws it, in pixels: well under 0.1 px. */
const SAG = 0.05;
/** Widest angle between two outer corners of a ray, in radians: its outline stays beyond the farthest canvas corner. */
const ARC_STEP = Math.PI / 6;

/** One ray or arm, painted in order: `band` indexes the pattern colors; `points` its outline, not yet cut at the edges. */
export interface Ray {
	band: number;
	points: Point[];
}

/**
 * Geometry of the burst: the centre, the hub disc and the ring of background around it (radii),
 * and the rays, which start under the ring and reach past the farthest canvas corner.
 */
export interface Layout {
	cx: number;
	cy: number;
	hub: number;
	ring: number;
	hubBand: number;
	rays: Ray[];
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the burst. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const n = Number(params.count);
	const twist = Number(params.twist);

	// Seed: exactly 82 draws, in this order, before anything the params touch. Each of the
	// COUNT.max slots gets its width and its share.
	const cx = lerp(CENTER_MIN, CENTER_MAX, rng()) * width;
	const cy = lerp(CENTER_MIN, CENTER_MAX, rng()) * height;
	const hubDraw = rng();
	const ringDraw = rng();
	const uneven = UNEVEN * rng();
	const share = lerp(SHARE_MIN, SHARE_MAX, rng());
	const phase = 2 * Math.PI * rng();
	const turn = rng() < 0.5 ? 1 : -1;
	// Steps of 1 or 2 through the five colors give neighbouring rays different colors; only the last
	// and the first ray can match (at 6, 11, 16, ... rays), and a background gap parts them anyway.
	const colorStep = rng() < 0.5 ? 1 : 2;
	const colorStart = Math.floor(rng() * COLORS);
	const slots = Array.from({ length: COUNT.max }, () => ({
		size: 1 + uneven * (2 * rng() - 1),
		share: share * (1 + SHARE_JITTER * (2 * rng() - 1))
	}));

	const unit = Math.min(width, height);
	const hub = lerp(HUB_MIN, HUB_MAX, hubDraw) * unit;
	const ring = hub * (1 + lerp(RING_MIN, RING_MAX, ringDraw));
	const reach = Math.max(
		Math.hypot(cx, cy),
		Math.hypot(width - cx, cy),
		Math.hypot(cx, height - cy),
		Math.hypot(width - cx, height - cy)
	);
	// The outer corners sit on a circle wide enough that the chords between them clear `reach`.
	const far = reach / Math.cos(ARC_STEP / 2) + 1;
	// Angles follow CSS: 0 points up, clockwise.
	const at = (angle: number, r: number): Point => [
		cx + r * Math.sin(angle),
		cy - r * Math.cos(angle)
	];
	const polar = ([x, y]: Point) => Math.atan2(x - cx, cy - y);
	/** Corners on the far circle from angle `a` to `b` (b > a), ends excluded. */
	const arc = (a: number, b: number): Point[] => {
		const steps = Math.ceil((b - a) / ARC_STEP);
		return Array.from({ length: steps - 1 }, (_, j) => at(lerp(a, b, (j + 1) / steps), far));
	};

	// Straight rays leave the ring at `lean` from the radial direction; spiral edges turn by `curl`
	// radians per e-fold of radius, so each arm is a wedge twisted along a logarithmic spiral.
	const spiral = params.type === 'spiral';
	const lean = turn * LEAN * twist;
	const curl = turn * lerp(CURL_MIN, CURL_MAX, twist);
	/** Straight edge from the ring at `angle` out to the far circle. */
	const straight = (angle: number): Point[] => {
		const [px, py] = at(angle, ring);
		const dx = Math.sin(angle + lean);
		const dy = -Math.cos(angle + lean);
		const along = (px - cx) * dx + (py - cy) * dy;
		const t = -along + Math.sqrt(along * along - ring * ring + far * far);
		return [
			[px, py],
			[px + t * dx, py + t * dy]
		];
	};
	/** Spiral edge from the ring at `angle` out to the far circle, finely enough that it sags at most SAG. */
	const curved = (angle: number): Point[] => {
		const end = Math.log(far / ring);
		const bend = Math.abs(curl) * Math.sqrt(1 + curl * curl);
		const out: Point[] = [];
		for (let u = 0; ;) {
			out.push(at(angle + curl * u, ring * Math.exp(u)));
			if (u === end) return out;
			u = Math.min(end, u + Math.sqrt((8 * SAG) / (ring * Math.exp(u) * bend)));
		}
	};

	const total = slots.slice(0, n).reduce((sum, slot) => sum + slot.size, 0);
	const rays: Ray[] = [];
	let from = phase;
	for (let k = 0; k < n; k++) {
		const size = (2 * Math.PI * slots[k].size) / total;
		const to = from + size * slots[k].share;
		const a = spiral ? curved(from) : straight(from);
		const b = spiral ? curved(to) : straight(to);
		// Both edges end on the far circle; corners between them keep the closing side outside.
		const endA = polar(a[a.length - 1]);
		let endB = polar(b[b.length - 1]);
		while (endB < endA) endB += 2 * Math.PI;
		rays.push({
			band: (colorStart + 1 + k * colorStep) % COLORS,
			points: [...a, ...arc(endA, endB), ...b.reverse()]
		});
		from += size;
	}
	return { cx, cy, hub, ring, hubBand: colorStart, rays };
}

/**
 * Rays in alternating palette colors radiating from a hub in every direction, straight or curled
 * into spiral arms (catalog #11). Rays and arms are cut at the canvas edges, so nothing is drawn
 * outside the viewBox (ENG-01).
 */
const radialBurst: PatternModule = {
	id: 'radial-burst',
	name: 'Radial burst',
	category: 'lines-flow',
	params: { type: TYPE, count: COUNT, twist: TWIST },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { cx, cy, hub, ring, hubBand, rays } = layout(width, height, params, rng);
		let out = el('rect', { width, height, fill: background });
		for (const { band, points } of rays)
			out += polygonEl(points, width, height, { fill: colors[band] });
		// The ring of background covers where the rays start, the hub sits in its middle.
		out += circleEl(cx, cy, ring, width, height, { fill: background });
		out += circleEl(cx, cy, hub, width, height, { fill: colors[hubBand] });
		return out;
	}
};

export default radialBurst;
