import { polygonEl, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 1, max: 12, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const COMPLEXITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Mean radius of the largest blob at size 0 and 1, as a share of the side of the square each blob has to itself (canvas area / blobs): together the blobs cover from about a fifth of the canvas to well over all of it, less where RADIUS_CAP shrinks that square. */
const RADIUS_MIN = 0.35;
const RADIUS_MAX = 1;
/** Largest mean radius at size 1, as a share of the shorter side: on screens with few blobs the room shrinks to fit it, so a single blob does not swallow the screen and every size step still counts. */
const RADIUS_CAP = 0.6;
/** Smallest blob the seed can pick, as a share of the largest one. */
const SHRINK = 0.4;
/** Smallest size of the first blob, as a share of the largest: every seed has one big blob, so count 1 never leaves a lone pebble. */
const LEAD = 0.85;
/** Radial offset of each anchor at irregularity 1, as a share of the mean radius, either way. */
const RADIAL = 0.4;
/** Share of RADIAL left at irregularity 0: blobs stay gently uneven, never plain circles. */
const RADIAL_MIN = 0.15;
/** Most anchors that get the full radial offset; beyond it the offset shrinks with the square root of the anchor count, so more anchors make more, smaller lobes: complexity 10 gives a wavy outline instead of a splash. */
const LOBES = 5;
/** Angular offset of each anchor at irregularity 1, as a share of the angle between anchors, either way: below 0.25, so with 3 anchors every gap stays under a half turn (see `curve`). */
const ANGULAR = 0.2;
/** Share of the room each handle may use (see `curve`): below 1, so the outline turns strictly one way around its centre. */
const SAFE = 0.95;
/** Candidate centres per blob; the one with the most room between it and the blobs before it wins, so blobs spread out but still overlap now and then. */
const CANDIDATES = 5;
/** Room along every edge left free of centres, as a share of the shorter side... */
const MARGIN = 0.08;
/** ...and as a share of the blob's own radius: even in a corner over half of a big blob shows. */
const INSET = 0.35;
/** The same for the first, big blob, which reaches at most about a quarter of its radius past an edge: one whole shape anchors the picture, and a single blob never hides in a corner. */
const LEAD_INSET = 0.75;
/** Widest screen that shows exactly `count` blobs; wider strips get proportionally more. */
const ASPECT = 2.2;
/** Most blobs on any canvas: count 12 on a strip 11:1 wide; longer strips keep this many. */
const MAX_BLOBS = 60;
/** Largest distance in pixels between a cut outline and its true curve, far below what anti-aliasing shows. */
const TOLERANCE = 0.05;

/** An anchor of a blob outline: `angle` in radians around the centre, `radius` in pixels. */
export interface Anchor {
	angle: number;
	radius: number;
}

/**
 * One blob, painted in order. `band` indexes the pattern colors. `anchors` go once around the
 * centre (`x`, `y`) by increasing angle, less than a half turn apart.
 */
export interface Blob {
	band: number;
	x: number;
	y: number;
	anchors: Anchor[];
}

/** A cubic Bézier piece of a blob outline: start, two control points and end. */
export type Segment = [Point, Point, Point, Point];

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the blobs, back first. It depends only on the canvas size, the params and the
 * seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Blob[] {
	const count = Number(params.count);
	const irregularity = Number(params.irregularity);
	const k = Number(params.complexity);

	// Seed: exactly MAX_BLOBS + 1 draws, in this order, before anything the params touch: the first
	// color of the sequence, as a share of the colors, then one stream per blob slot. Each stream gives its blob's size, turn,
	// candidate centres and anchor offsets, always the same number of draws, so count only adds or
	// removes blobs and the others keep their shape.
	const shiftDraw = rng();
	const streams = Array.from({ length: MAX_BLOBS }, () => (rng() * 2 ** 32) >>> 0);

	// Up to ASPECT:1 every screen shows `count` blobs sized to its area, so phones, squares and
	// landscapes are covered alike; strips get more blobs, sized from the shorter side (DEV-05).
	const unit = Math.min(width, height);
	const aspect = Math.max(width, height) / unit;
	const n = Math.min(MAX_BLOBS, Math.round(count * Math.max(1, aspect / ASPECT)));
	const room = Math.min(Math.sqrt((width * height) / n), (RADIUS_CAP / RADIUS_MAX) * unit);
	const largest = lerp(RADIUS_MIN, RADIUS_MAX, Number(params.size)) * room;
	const shift = Math.floor(shiftDraw * count);
	const radial = RADIAL * lerp(RADIAL_MIN, 1, irregularity) * Math.min(1, Math.sqrt(LOBES / k));
	const angular = ANGULAR * irregularity;

	const placed: { r: number; blob: Blob }[] = [];
	for (let b = 0; b < n; b++) {
		const next = mulberry32(streams[b]);
		const r = largest * lerp(b === 0 ? LEAD : SHRINK, 1, next());
		const turn = 2 * Math.PI * next();
		// Best of CANDIDATES centres: the one farthest from every blob placed before, measured in
		// the sum of both radii, so small blobs may nestle closer than large ones.
		const margin = Math.max(MARGIN * unit, (b === 0 ? LEAD_INSET : INSET) * r);
		let x = 0;
		let y = 0;
		let best = -1;
		for (let c = 0; c < CANDIDATES; c++) {
			const cx = lerp(margin, width - margin, next());
			const cy = lerp(margin, height - margin, next());
			let gap = Infinity;
			for (const p of placed)
				gap = Math.min(gap, Math.hypot(cx - p.blob.x, cy - p.blob.y) / (p.r + r));
			if (gap > best) [x, y, best] = [cx, cy, gap];
		}
		// k anchors around the circle, each pushed in or out and turned a little.
		const offsets = Array.from({ length: COMPLEXITY.max }, () => [2 * next() - 1, 2 * next() - 1]);
		const anchors: Anchor[] = [];
		for (let j = 0; j < k; j++) {
			anchors.push({
				angle: turn + (2 * Math.PI * (j + angular * offsets[j][1])) / k,
				radius: r * (1 + radial * offsets[j][0])
			});
		}
		// Colors follow the slot, not the size, from a color the seed picks, so the big first blob
		// takes any of them; strips with more blobs than colors repeat the sequence.
		placed.push({ r, blob: { band: (b + shift) % count, x, y, anchors } });
	}
	// Larger blobs at the back, so smaller ones sit on them instead of hiding behind them.
	placed.sort((a, b) => b.r - a.r);
	return placed.map(({ blob }) => blob);
}

/**
 * The closed outline through the anchors, as cubic pieces: a smooth curve r(angle) around the
 * centre. Each anchor's handles point along the curve, with the slope dr/dangle taken from its
 * neighbours and handle lengths that trace a circle exactly where the radius is constant.
 *
 * The outline never crosses itself, at any irregularity: each piece's control points stay in the
 * wedge between its two anchors (under a half turn) and turn one way around the centre, the first
 * handle in the wedge's first half and the second in its second half, so every line through the
 * centre crosses the control polygon, and therefore the piece (Bézier curves cross a line at most
 * as often as their control polygon), exactly once. Clamping the slope to the room each half
 * leaves keeps the handles there.
 */
export function curve({ x, y, anchors }: Blob): Segment[] {
	const k = anchors.length;
	const gaps = anchors.map(
		({ angle }, j) => (j === k - 1 ? anchors[0].angle + 2 * Math.PI : anchors[j + 1].angle) - angle
	);
	const reach = gaps.map((gap) => (4 / 3) * Math.tan(gap / 4));
	// Largest |slope| / radius at either end of a piece that keeps its handle in its half of the wedge.
	const room = gaps.map((gap, j) => (SAFE * (1 - reach[j] / Math.tan(gap / 2))) / reach[j]);
	const points: Point[] = [];
	const tangents: Point[] = [];
	anchors.forEach(({ angle, radius }, j) => {
		const before = (j + k - 1) % k;
		const rise = anchors[(j + 1) % k].radius - anchors[before].radius;
		const slope = Math.min(
			room[before] * radius,
			Math.max(-room[j] * radius, rise / (gaps[before] + gaps[j]))
		);
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		points.push([x + radius * cos, y + radius * sin]);
		tangents.push([slope * cos - radius * sin, slope * sin + radius * cos]);
	});
	return points.map((p, j) => {
		const q = points[(j + 1) % k];
		const t = tangents[j];
		const u = tangents[(j + 1) % k];
		const h = reach[j];
		return [p, [p[0] + h * t[0], p[1] + h * t[1]], [q[0] - h * u[0], q[1] - h * u[1]], q];
	});
}

/** Points along the pieces, close enough that the straight lines between them stay within TOLERANCE (Wang's formula). */
function flatten(segments: readonly Segment[]): Point[] {
	const out: Point[] = [];
	for (const [p0, p1, p2, p3] of segments) {
		const bend = Math.max(
			Math.hypot(p0[0] - 2 * p1[0] + p2[0], p0[1] - 2 * p1[1] + p2[1]),
			Math.hypot(p1[0] - 2 * p2[0] + p3[0], p1[1] - 2 * p2[1] + p3[1])
		);
		const steps = Math.max(1, Math.ceil(Math.sqrt((0.75 * bend) / TOLERANCE)));
		for (let s = 0; s < steps; s++) {
			const t = s / steps;
			const u = 1 - t;
			const a = u * u * u;
			const b = 3 * u * u * t;
			const c = 3 * u * t * t;
			const d = t * t * t;
			out.push([
				a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
				a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]
			]);
		}
	}
	return out;
}

/**
 * One blob: the curve as a path when it lies on the canvas (the curve stays in the hull of its
 * control points), otherwise finely flattened and cut at the edges, so nothing is drawn outside
 * the viewBox (ENG-01).
 */
function blobEl(segments: Segment[], width: number, height: number, fill: string): string {
	const inside = segments.every((segment) =>
		segment.every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height)
	);
	if (!inside) return polygonEl(flatten(segments), width, height, { fill });
	const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
	let d = `M${at(segments[0][0])}`;
	for (const [, c1, c2, end] of segments) d += `C${at(c1)} ${at(c2)} ${at(end)}`;
	return el('path', { d: `${d}Z`, fill });
}

/** Organic rounded shapes from Bézier curves through randomly shifted points (catalog #4). */
const blobs: PatternModule = {
	id: 'blobs',
	name: 'Blobs',
	category: 'organic',
	params: { count: COUNT, size: SIZE, irregularity: IRREGULARITY, complexity: COMPLEXITY },
	colorCount: (params) => Number(params.count),
	generate({ width, height, params, rng, background, colors }) {
		let out = el('rect', { width, height, fill: background });
		for (const blob of layout(width, height, params, rng)) {
			out += blobEl(curve(blob), width, height, colors[blob.band]);
		}
		return out;
	}
};

export default blobs;
