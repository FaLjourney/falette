import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { circleEl, clipPolygon, polygonEl, polygonPath, type Point } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const COUNT: NumberParamDef = { type: 'number', min: 0, max: 12, step: 1, default: 7 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const TYPE: ChoiceParamDef = {
	type: 'choice',
	options: ['mountains', 'plain'],
	default: 'mountains'
};

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Highest and lowest horizon the seed can pick, as a share of the height from the top: the ground covers the bottom third to bottom half. */
const HORIZON_MIN = 0.52;
const HORIZON_MAX = 0.64;
/** Leftmost and rightmost sun centre the seed can pick, as a share of the width. */
const SUN_X_MIN = 0.3;
const SUN_X_MAX = 0.7;
/** Sun radius at size 0 and 1, as a share of the shorter side. */
const SUN_MIN = 0.16;
const SUN_MAX = 0.42;
/** Least and most of the sun radius its centre can sit above the horizon: a setting or a just-risen sun. */
const LIFT_MIN = 0.35;
const LIFT_MAX = 0.85;
/** Top of the sun stays at least this share of the horizon height below the top edge. */
const SUN_MARGIN = 0.12;
/** Where the stripes start, as a share of the radius above the centre (negative: below it). */
const STRIPE_TOP = 0.25;
/** Thinnest and thickest gap, as a share of the stripe pitch: gaps widen towards the horizon. */
const GAP_MIN = 0.1;
const GAP_MAX = 0.62;
/** Strongest bend of the gap growth the seed can pick: exponent e^±STRIPE_BEND. */
const STRIPE_BEND = 0.6;
/** Radius of the soft glow around the sun, as a multiple of the sun radius. */
const HALO = 1.9;
/** Most the vanishing point can sit off the sun centre, as a share of the shorter side. */
const VP_SHIFT = 0.12;
/** Width of a grid cell at the bottom edge at density 0 and 1, as a share of the shorter side. */
const CELL_MIN = 0.26;
const CELL_MAX = 0.07;
/** Depth of a grid row at the bottom edge, as a share of the cell width: perspective-flattened squares. */
const ROW_RATIO = 0.55;
/** Rows stop where they come closer than this share of the shorter side; the haze hides the rest. */
const ROW_MIN = 0.006;
/** Most grid rows and most lines on each side of the vanishing point, for extreme strips. */
const MAX_ROWS = 60;
const MAX_SIDE = 160;
/** Spokes reach this many times past the bottom edge corners, so the sides fill up to near the horizon. */
const REACH = 8;
/** Spokes start where neighbouring ones are this many line widths apart; the haze covers the rest. */
const SPOKE_GAP = 3;
/** Grid line width at the bottom edge, as a share of the shorter side, and never under 1 px. */
const LINE = 0.0045;
/** Depth of the haze below the horizon that hides where the grid crowds, as a share of the ground. */
const HAZE = 0.4;
/** Peak opacity of the haze at the horizon. */
const HAZE_OPACITY = 0.85;
/** Height of the sky glow above the horizon, as a share of the horizon height, and its peak opacity. */
const SKY_GLOW = 0.75;
const SKY_OPACITY = 0.7;
/** Tint of the ground with the grid color, so the floor reads as a plane apart from the sky. */
const GROUND_TINT = 0.1;
/** Tallest mountain, as a share of the shorter side, and its share right in front of the sun. */
const PEAK = 0.1;
const PEAK_AT_SUN = 0.06;
/** Distance between mountain peaks, as a share of the shorter side, varied by ±50%. */
const PEAK_STEP = 0.07;
/** OKLCH stops between the two sun colors: browsers blend SVG stops in sRGB, which dulls the middle. */
const SUBSTOPS = 3;

/** The setting sun: centre, radius, and its colored bands from top to bottom as `[top, bottom]`. */
export interface Sun {
	cx: number;
	cy: number;
	r: number;
	bands: [number, number][];
}

/** A grid line on the ground as a filled outline (already wide at the near end). */
export type Line = Point[];

/** Everything `generate()` draws, in pixels. */
export interface Layout {
	horizon: number;
	sun: Sun;
	/** Lines from the vanishing point, then rows across, as outlines. */
	spokes: Line[];
	rows: Line[];
	/** Mountain silhouette, or [] for type plain. */
	mountains: Point[];
	/** Width of the grid lines at the bottom edge. */
	line: number;
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the scene. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	// Seed: exactly 7 draws, in this order, before anything the params touch.
	const horizonDraw = rng();
	const sunDraw = rng();
	const liftDraw = rng();
	const vpDraw = rng();
	const phase = rng();
	const bend = Math.exp(STRIPE_BEND * (2 * rng() - 1));
	const mountainStream = (rng() * 2 ** 32) >>> 0;

	const unit = Math.min(width, height);
	const horizon = lerp(HORIZON_MIN, HORIZON_MAX, horizonDraw) * height;
	const ground = height - horizon;

	// Sun: shrunk where needed so its top keeps a margin below the top edge.
	const lift = lerp(LIFT_MIN, LIFT_MAX, liftDraw);
	// The whole size range shrinks where the largest sun would not fit, so every step still counts.
	const largest = Math.min(SUN_MAX * unit, (horizon * (1 - SUN_MARGIN)) / (1 + lift));
	const r = largest * lerp(SUN_MIN / SUN_MAX, 1, Number(params.size));
	const cx = lerp(SUN_X_MIN, SUN_X_MAX, sunDraw) * width;
	const cy = horizon - lift * r;

	// Stripes: `count` gaps from STRIPE_TOP down to the horizon, widening towards it.
	const n = Number(params.count);
	const top = cy - r;
	const bands: [number, number][] = [];
	// Each gap sits in the middle of its slot, so a band always remains at the horizon.
	const start = Math.max(top + 0.15 * r, cy - STRIPE_TOP * r);
	const pitch = (horizon - start) / Math.max(1, n);
	let y = top;
	for (let i = 0; i < n; i++) {
		const gap = pitch * lerp(GAP_MIN, GAP_MAX, ((i + 1) / n) ** bend);
		const gapTop = start + pitch * (i + 0.5) - gap / 2;
		bands.push([y, gapTop]);
		y = gapTop + gap;
	}
	bands.push([y, horizon]);

	// Grid: spokes from the vanishing point and rows in perspective, sized from the shorter side.
	const line = Math.max(1, LINE * unit);
	const vp = Math.min(width, Math.max(0, cx + VP_SHIFT * unit * (2 * vpDraw - 1)));
	const far = Math.max(vp, width - vp);
	const cell = Math.max(
		lerp(CELL_MIN, CELL_MAX, Number(params.density)) * unit,
		far / MAX_SIDE,
		4 * line
	);
	const side = Math.min(MAX_SIDE, Math.ceil((REACH * far) / cell));
	const spokes: Line[] = [];
	for (let j = -side; j <= side; j++) {
		const x = vp + j * cell;
		// Constant perpendicular width at the bottom edge: wider across for slanted spokes.
		const half = (line / 2) * Math.hypot(1, (x - vp) / ground);
		// Spokes start where neighbours are SPOKE_GAP line widths apart: closer they only make moiré.
		const t = Math.min(1, (SPOKE_GAP * line) / cell);
		const sx = lerp(vp, x, t);
		const sy = lerp(horizon, height, t);
		spokes.push([
			[sx - half * t, sy],
			[sx + half * t, sy],
			[x + half, height],
			[x - half, height]
		]);
	}

	// Rows at y = horizon + ground / (1 + t a): evenly spaced on the ground plane.
	const a = (ROW_RATIO * cell) / ground;
	const rows: Line[] = [];
	for (let k = 0; k < MAX_ROWS; k++) {
		const y = horizon + ground / (1 + (k + phase) * a);
		const next = horizon + ground / (1 + (k + 1 + phase) * a);
		if (y - next < ROW_MIN * unit) break;
		const half = Math.max(0.25, (line / 2) * ((y - horizon) / ground));
		rows.push([
			[0, y - half],
			[width, y - half],
			[width, y + half],
			[0, y + half]
		]);
	}

	// Mountains: jagged peaks along the horizon, low in front of the sun and taller to the sides.
	const mountains: Point[] = [];
	if (params.type === 'mountains') {
		const next = mulberry32(mountainStream);
		// At most about 80 peaks across extreme strips.
		const step = Math.max(PEAK_STEP * unit, width / 80);
		const peak = PEAK * unit;
		mountains.push([0, horizon + 2]);
		let x = -next() * step;
		let up = next() < 0.5;
		while (x < width + step) {
			const d = Math.min(1, Math.abs(x - cx) / (1.6 * r));
			const envelope = lerp(PEAK_AT_SUN, 1, d * d * (3 - 2 * d));
			const h = up ? peak * envelope * lerp(0.45, 1, next()) : peak * envelope * 0.15 * next();
			mountains.push([x, horizon - h]);
			x += step * lerp(0.5, 1.5, next()) * (up ? 1 : 0.8);
			up = !up;
		}
		mountains.push([x, horizon + 2]);
	}

	return { horizon, sun: { cx, cy, r, bands }, spokes, rows, mountains, line };
}

/** The sun disc as a fine polygon, within about 0.05 px of the true circle. */
function disc(cx: number, cy: number, r: number): Point[] {
	const sides = Math.min(
		720,
		Math.max(16, Math.ceil(Math.PI / Math.acos(1 - Math.min(1, 0.05 / r))))
	);
	return Array.from({ length: sides }, (_, i): Point => {
		const angle = (2 * Math.PI * i) / sides;
		return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
	});
}

/** The part of a polygon between heights `y0` and `y1`, also cut to the canvas width. */
function band(points: Point[], y0: number, y1: number, width: number, height: number): Point[] {
	const top = Math.max(0, y0);
	const bottom = Math.min(height, y1);
	if (bottom - top <= 0) return [];
	const moved = points.map(([x, y]): Point => [x, y - top]);
	return clipPolygon(moved, width, bottom - top).map(([x, y]): Point => [x, y + top]);
}

/** A gradient definition with an ID derived from its content, so inlined SVGs never share one. */
function gradient(
	tag: string,
	attrs: Record<string, number | string>,
	body: string
): [string, string] {
	const full = { gradientUnits: 'userSpaceOnUse', ...attrs };
	const id = `s${hashSeed(el(tag, full, body)).toString(36)}`;
	return [el(tag, { id, ...full }, body), `url(#${id})`];
}

/** A vertical fade of one color from opacity `from` at y1 to `to` at y2. */
function fade(color: string, y1: number, y2: number, from: number, to: number): [string, string] {
	const body =
		el('stop', { offset: 0, 'stop-color': color, 'stop-opacity': from }) +
		el('stop', { offset: 1, 'stop-color': color, 'stop-opacity': to });
	return gradient('linearGradient', { x1: 0, y1, x2: 0, y2 }, body);
}

/**
 * Retro 80s sunset: a striped sun over a glowing horizon and a perspective grid running to it
 * (catalog #62).
 */
const synthwave: PatternModule = {
	id: 'synthwave',
	name: 'Synthwave',
	category: 'retro-digital',
	params: { size: SIZE, count: COUNT, density: DENSITY, type: TYPE },
	colorCount: (params) => (params.type === 'mountains' ? 5 : 4),
	generate({ width, height, params, rng, background, colors }) {
		const { horizon, sun, spokes, rows, mountains } = layout(width, height, params, rng);
		const [sunTop, sunBottom, glow, grid] = colors;
		const defs: string[] = [];
		const def = ([d, url]: [string, string]) => (defs.push(d), url);

		// Sky glow behind everything, then the sun's halo, then the striped sun.
		let body = el('rect', { width, height, fill: background });
		const skyTop = horizon * (1 - SKY_GLOW);
		body += el('rect', {
			y: skyTop,
			width,
			height: horizon - skyTop,
			fill: def(fade(glow, skyTop, horizon, 0, SKY_OPACITY))
		});
		const haloBody =
			el('stop', { offset: 0, 'stop-color': sunBottom, 'stop-opacity': 0.45 }) +
			el('stop', { offset: 0.5, 'stop-color': sunBottom, 'stop-opacity': 0.15 }) +
			el('stop', { offset: 1, 'stop-color': sunBottom, 'stop-opacity': 0 });
		const halo = HALO * sun.r;
		body += circleEl(sun.cx, sun.cy, halo, width, height, {
			fill: def(gradient('radialGradient', { cx: sun.cx, cy: sun.cy, r: halo }, haloBody))
		});

		const labs = [hexToOklab(sunTop.slice(1)), hexToOklab(sunBottom.slice(1))];
		let sunStops = '';
		for (let j = 0; j <= SUBSTOPS + 1; j++) {
			const t = j / (SUBSTOPS + 1);
			const color =
				j === 0
					? sunTop
					: j === SUBSTOPS + 1
						? sunBottom
						: `#${oklabToHex(gamutMap(mixOklch(labs[0], labs[1], t)))}`;
			sunStops += el('stop', { offset: `${num(t * 100)}%`, 'stop-color': color });
		}
		const sunFill = def(
			gradient('linearGradient', { x1: 0, y1: sun.cy - sun.r, x2: 0, y2: horizon }, sunStops)
		);
		const outline = disc(sun.cx, sun.cy, sun.r);
		let sunPaths = '';
		sun.bands.forEach(([y0, y1], i) => {
			// The last band runs under the ground, so no seam shows at the horizon.
			const piece = band(outline, y0, i === sun.bands.length - 1 ? horizon + 2 : y1, width, height);
			if (piece.length >= 3) sunPaths += el('path', { d: polygonPath(piece) });
		});
		if (sunPaths) body += el('g', { fill: sunFill }, sunPaths);

		if (mountains.length) body += polygonEl(mountains, width, height, { fill: colors[4] });

		// Ground, tinted towards the grid color, then the grid, then the haze at the horizon.
		const tint = `#${oklabToHex(
			gamutMap(mixOklch(hexToOklab(background.slice(1)), hexToOklab(grid.slice(1)), GROUND_TINT))
		)}`;
		body += el('rect', { y: horizon, width, height: height - horizon, fill: tint });
		let lines = '';
		for (const outline of [...spokes, ...rows]) {
			const clipped = clipPolygon(outline, width, height);
			if (clipped.length >= 3) lines += el('path', { d: polygonPath(clipped) });
		}
		body += el('g', { fill: grid }, lines);
		const hazeEnd = horizon + HAZE * (height - horizon);
		body += el('rect', {
			y: horizon,
			width,
			height: hazeEnd - horizon,
			fill: def(fade(glow, horizon, hazeEnd, HAZE_OPACITY, 0))
		});

		return el('defs', {}, defs.join('')) + body;
	}
};

export default synthwave;
