import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const SHAPE: ChoiceParamDef = {
	type: 'choice',
	options: ['circle', 'square', 'hexagon', 'triangle'],
	default: 'circle'
};
const COUNT: NumberParamDef = { type: 'number', min: 6, max: 40, step: 1, default: 16 };
const TWIST: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Radius of the far end of the tunnel, as a share of the shorter side: a small hole, not a dot. */
const CORE = 0.012;
/** `count` rings sit between the far end and half the shorter side; more continue to the corners. */
const REACH = 0.5;
/** The vanishing point lies in this share of the width and the height, around the middle. */
const FOCUS_SPAN = 0.5;
/** Weakest and strongest lean of the tunnel axis: each ring's centre sits this share of its radius off the vanishing point, so the walls crowd on one side. */
const LEAN_MIN = 0.15;
const LEAN_MAX = 0.5;
/** Turns the axis swings and the polygons spin from the far end out to REACH at twist 1: the vortex. */
const TURNS = 0.5;
/** Background share of each ring at gap 1: thin colored rings with wide gaps. */
const GAP_MAX = 0.7;
/** Share of the far end's color mixed into the background: depth fades the walls into the distance. */
const FOG = 0.85;
/** Fog curve: above 1 the near walls keep their color longer and the fog gathers at the far end. */
const FOG_POWER = 1.6;
/** Distinct fog steps per color, so the defs stay small and nearby rings share fills. */
const FOG_STEPS = 24;
/** Most rings: only 24:1 strips at the top counts come near it (DEV-04). */
const MAX_RINGS = 220;
/** Share of seeds whose ring colors run back and forth (1 2 3 4 5 4 3 2) instead of repeating. */
const MIRROR = 0.5;
/** Largest distance of a corner of a cut disc from the true circle, in pixels. */
const TOLERANCE = 0.05;
/** circleEl caps a cut circle at 720 corners, which keeps TOLERANCE only up to about this radius. */
const CIRCLE_EL_MAX_R = 5000;

/** Corners of each shape; 0 is a circle. */
const SIDES: Record<string, number> = { circle: 0, square: 4, hexagon: 6, triangle: 3 };

/**
 * One ring of the tunnel, painted from the outside in. `band` indexes the pattern colors and -1
 * is the background; `depth` runs from 0 at the far end to 1 at REACH and beyond.
 */
export interface Ring {
	x: number;
	y: number;
	r: number;
	rotation: number;
	band: number;
	depth: number;
}

export interface Tunnel {
	sides: number;
	rings: Ring[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Geometry of the tunnel, outermost ring first. Radii shrink geometrically towards the vanishing
 * point, so the rings crowd like walls receding in perspective. It depends only on the canvas
 * size, the params and the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Tunnel {
	const count = Number(params.count);
	const twist = Number(params.twist);
	const gap = Number(params.gap);
	const sides = SIDES[String(params.shape)] ?? 0;

	// Seed: exactly 8 draws, in this order, before anything the params touch.
	const fx = width * lerp((1 - FOCUS_SPAN) / 2, (1 + FOCUS_SPAN) / 2, rng());
	const fy = height * lerp((1 - FOCUS_SPAN) / 2, (1 + FOCUS_SPAN) / 2, rng());
	const swing0 = 2 * Math.PI * rng();
	const leanDraw = lerp(LEAN_MIN, LEAN_MAX, rng());
	const dir = rng() < 0.5 ? -1 : 1;
	const spin0 = 2 * Math.PI * rng();
	const mirror = rng() < MIRROR;
	const reverse = rng() < 0.5;

	// Sizes follow the shorter side, so wider screens show more of the walls, not bigger rings.
	const unit = Math.min(width, height);
	const rMin = CORE * unit;
	const range = Math.log((REACH * unit) / rMin);
	const step = range / count;
	const swing = dir * twist * TURNS * 2 * Math.PI;

	// The axis turns by `swing` per `range` of log radius, so the centre moves |dc/dr| =
	// lean sqrt(1 + (swing / range)^2) per unit of radius. Keeping that below the apothem share
	// keeps every ring inside the one around it, polygons included.
	const apothem = sides === 0 ? 1 : Math.cos(Math.PI / sides);
	const lean = (apothem * leanDraw) / Math.hypot(1, swing / range);

	// Outermost ring: its inscribed circle holds every corner.
	let far = 0;
	for (const [x, y] of [
		[0, 0],
		[width, 0],
		[0, height],
		[width, height]
	]) {
		far = Math.max(far, Math.hypot(x - fx, y - fy));
	}
	const outer = far / (apothem - lean);
	const ringCount = Math.min(MAX_RINGS, Math.ceil(Math.log(outer / rMin) / step) + 1);

	// Colors step through the palette from the far end out, repeating or running back and forth.
	const cycle = mirror ? 2 * COLORS - 2 : COLORS;
	const bandOf = (k: number) => {
		const c = k % cycle;
		const band = c < COLORS ? c : cycle - c;
		return reverse ? COLORS - 1 - band : band;
	};
	// Ring at log-position t (in steps from the far end): radius, centre and spin follow t.
	const ring = (t: number, band: number): Ring => {
		const depth = (t * step) / range;
		const r = rMin * Math.exp(t * step);
		const angle = swing0 + swing * depth;
		return {
			x: fx + lean * r * Math.cos(angle),
			y: fy + lean * r * Math.sin(angle),
			r,
			rotation: spin0 + swing * depth,
			band,
			depth
		};
	};

	const share = GAP_MAX * gap;
	const rings: Ring[] = [];
	for (let k = ringCount - 1; k > 0; k--) {
		rings.push(ring(k, bandOf(k)));
		if (share > 0) rings.push(ring(k - 1 + share, -1));
	}
	// The far end: the background seen through the tunnel.
	rings.push(ring(0, -1));
	return { sides, rings };
}

/**
 * A disc cut to the canvas, like circleEl, but with as many corners as TOLERANCE needs: the outer
 * rings reach far past the corners, where circleEl's corner cap would show as facets.
 */
function discEl({ x, y, r }: Ring, width: number, height: number, fill: string): string {
	if (r <= CIRCLE_EL_MAX_R) return circleEl(x, y, r, width, height, { fill });
	const sides = Math.ceil(Math.PI / Math.acos(1 - TOLERANCE / r));
	const points: Point[] = [];
	for (let i = 0; i < sides; i++) {
		const angle = (2 * Math.PI * i) / sides;
		points.push([x + r * Math.cos(angle), y + r * Math.sin(angle)]);
	}
	return polygonEl(points, width, height, { fill });
}

/** A regular polygon around the ring's centre, cut to the canvas. */
function polygonRing(
	{ x, y, r, rotation }: Ring,
	sides: number,
	w: number,
	h: number,
	fill: string
) {
	const points: Point[] = [];
	for (let i = 0; i < sides; i++) {
		const angle = rotation + (2 * Math.PI * i) / sides;
		points.push([x + r * Math.cos(angle), y + r * Math.sin(angle)]);
	}
	return polygonEl(points, w, h, { fill });
}

/** Rings of circles or polygons shrinking towards one vanishing point, like a tunnel (catalog #80). */
const tunnel: PatternModule = {
	id: 'tunnel',
	name: 'Tunnel',
	category: 'lines-flow',
	params: { shape: SHAPE, count: COUNT, twist: TWIST, gap: GAP },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { sides, rings } = layout(width, height, params, rng);
		const bg = hexToOklab(background.slice(1));
		const labs = colors.map((c) => hexToOklab(c.slice(1)));
		// Fog: walls fade into the background towards the far end, in FOG_STEPS shared shades.
		const cache = new Map<string, string>();
		const fillOf = ({ band, depth }: Ring) => {
			if (band < 0) return background;
			const fog = Math.round(FOG_STEPS * FOG * (1 - Math.min(1, depth)) ** FOG_POWER);
			const key = `${band}:${fog}`;
			let fill = cache.get(key);
			if (fill === undefined) {
				fill = `#${oklabToHex(gamutMap(mixOklch(labs[band], bg, fog / FOG_STEPS)))}`;
				cache.set(key, fill);
			}
			return fill;
		};
		let out = el('rect', { width, height, fill: background });
		for (const ring of rings) {
			const fill = fillOf(ring);
			out +=
				sides === 0
					? discEl(ring, width, height, fill)
					: polygonRing(ring, sides, width, height, fill);
		}
		return out;
	}
};

export default tunnel;
