import { hexToOklab, mixOklch, oklabToHex, type Oklab } from '../engine/color';
import { polygonEl, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 10, max: 60, step: 1, default: 26 };
const SHEEN: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Most weave cells on one canvas, which bounds render time and file size on extreme strips (DEV-04). */
const MAX_CELLS = 7200;
/** Gap between neighbouring tows, as a share of a cell: just enough for the background to outline each float. */
const GAP = 0.06;
/** Thinnest gap in pixels, so the weave still reads on small cells. */
const GAP_PX = 0.6;
/** Corner radius of a float, as a share of a cell: tows are soft bundles, not hard bricks. */
const ROUND = 0.12;
/** Straight segments per rounded corner of a float cut at an edge: well under 0.1 px off the arc at its largest. */
const CORNER_STEPS = 6;
/** Narrowest color band, in cells along the diagonal: one twill repeat. */
const BAND_MIN = 4;
/** Color bands across the diagonal span at spread 1: a few broad sashes. */
const BANDS_AT_MAX = 6;
/** Seeded change of each band's width, as a share up or down, so the bands do not look ruled. */
const BAND_JITTER = 0.45;
/** Gloss levels a float can take: enough for the light to roll smoothly across the weave. */
const LEVELS = 5;
/** Noise frequency of the light across the weave, per shorter side: one or two broad sweeps. */
const LIGHT_FREQ = 1.1;
/** Stretch of the light field before it is cut to the levels, so both ends of the range show. */
const LIGHT_GAIN = 1.4;
/** Offsets of the sheen stops across a tow, from one side to the other. */
const OFFSETS = [0, 0.3, 0.5, 1];
/**
 * Tones of a tow at sheen 1 in full light and out of it, at OFFSETS: tone > 0 mixes that far
 * towards white, tone < 0 towards black. Weft floats take the light level and warp floats its
 * opposite, so where the crossing tows shine the upright ones go matte and the other way round:
 * the alternating gloss of carbon fiber.
 */
const GLOSS = [-0.5, 0.5, 0.2, -0.55];
const MATTE = [-0.7, -0.15, -0.2, -0.75];
/** Darkening of the background in the gaps between tows: shadow between the bundles. */
const GAP_SHADE = 0.35;

/** One float: a tow lying over two cells, `weft` across or else warp up; `band` indexes the colors. */
export interface Float {
	x: number;
	y: number;
	w: number;
	h: number;
	weft: boolean;
	band: number;
	/** Gloss level, 0 (matte) to LEVELS - 1. */
	level: number;
}

/** Geometry of the weave: corner radius and every float. */
export interface Layout {
	radius: number;
	floats: Float[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Geometry of the twill. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	// Seed: exactly 5 draws, in this order, before anything the params touch.
	const mirror = rng() < 0.5;
	const phase = Math.floor(rng() * 4);
	const bandSeed = (rng() * 2 ** 32) >>> 0;
	const colorStart = Math.floor(rng() * COLORS);
	const light = createNoise2D((rng() * 2 ** 32) >>> 0);

	// Cells follow the shorter side, so wider screens show more weave, not a bigger one (DEV-05).
	// Whole cells fill the canvas exactly, so every cut float ends on a cell boundary and its sheen
	// keeps its place across the tow.
	const unit = Math.min(width, height);
	const target = Math.max(unit / Number(params.count), Math.sqrt((width * height) / MAX_CELLS));
	const cols = Math.max(1, Math.round(width / target));
	const rows = Math.max(1, Math.round(height / target));
	const sx = width / cols;
	const sy = height / rows;
	const cell = Math.min(sx, sy);
	const gap = Math.max(GAP_PX, GAP * cell);
	const radius = ROUND * cell;

	// Color bands run along the twill diagonal d = i - j + phase, measured in cells. Each band takes
	// its width from its own stream, so the spread slider widens the bands without reshuffling them.
	const span = cols + rows + 4;
	const wide = lerp(BAND_MIN, Math.max(BAND_MIN, span / BANDS_AT_MAX), Number(params.spread));
	const bandWidth = (b: number) => {
		const r = mulberry32((bandSeed ^ Math.imul(b + 0x4000, 0x9e3779b1)) >>> 0)();
		return Math.max(2, Math.round(wide * (1 + BAND_JITTER * (2 * r - 1))));
	};
	const bandOf = new Map<number, number>();
	let b = 0;
	let left = bandWidth(0);
	for (let d = 0; d <= cols + 6; d++, left--) {
		if (left === 0) left = bandWidth(++b);
		bandOf.set(d, b);
	}
	b = 0;
	left = 0;
	for (let d = -1; d >= -rows - 6; d--, left--) {
		if (left === 0) left = bandWidth(--b);
		bandOf.set(d, b);
	}

	// 2/2 twill: cell (i, j) shows the warp when (i - j + phase) mod 4 is 0 or 1. Floats start on
	// the cells where k is 1 (warp, two cells down) or 2 (weft, two cells across), so every cell
	// is covered once and the float ends step one cell per row: the diagonal.
	const floats: Float[] = [];
	for (let j = -1; j <= rows; j++) {
		for (let i = -1; i <= cols; i++) {
			const k = mod(i - j + phase, 4);
			if (k !== 1 && k !== 2) continue;
			const weft = k === 2;
			const w = (weft ? 2 : 1) * sx - gap;
			const h = (weft ? 1 : 2) * sy - gap;
			let x = i * sx + gap / 2;
			if (mirror) x = width - x - w;
			const y = j * sy + gap / 2;
			if (x + w <= 0 || x >= width || y + h <= 0 || y >= height) continue;
			const band = mod(colorStart + (bandOf.get(i - j + phase) ?? 0), COLORS);
			const field = light(((x + w / 2) / unit) * LIGHT_FREQ, ((y + h / 2) / unit) * LIGHT_FREQ);
			const lit = Math.min(1, Math.max(0, 0.5 + 0.5 * LIGHT_GAIN * field));
			const level = Math.round(lit * (LEVELS - 1));
			floats.push({ x, y, w, h, weft, band, level: weft ? level : LEVELS - 1 - level });
		}
	}
	return { radius, floats };
}

/** A rounded rectangle as a polygon, for floats cut at an edge. */
function roundedRect({ x, y, w, h }: Float, r: number): Point[] {
	const points: Point[] = [];
	const corners: [number, number, number][] = [
		[x + w - r, y + r, -Math.PI / 2],
		[x + w - r, y + h - r, 0],
		[x + r, y + h - r, Math.PI / 2],
		[x + r, y + r, Math.PI]
	];
	for (const [cx, cy, start] of corners) {
		for (let s = 0; s <= CORNER_STEPS; s++) {
			const a = start + (s / CORNER_STEPS) * (Math.PI / 2);
			points.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
		}
	}
	return points;
}

/** Gradient stops across one tow in light `lit` (0 to 1), tones scaled by sheen, mixed in OKLCH. */
function sheenStops(lab: Oklab, lit: number, sheen: number): string {
	const white: Oklab = { L: 1, a: 0, b: 0 };
	const black: Oklab = { L: 0, a: 0, b: 0 };
	return OFFSETS.map((offset, k) => {
		const t = lerp(MATTE[k], GLOSS[k], lit) * sheen;
		const mixed = mixOklch(lab, t > 0 ? white : black, Math.abs(t));
		return el('stop', { offset, 'stop-color': `#${oklabToHex(mixed)}` });
	}).join('');
}

/**
 * Twill weave as in carbon fiber: short tows over two cells, lying across and standing up in a
 * staircase that forms tight diagonals, the crossing floats glossy and the upright ones matte, in
 * broad diagonal color bands (catalog #87).
 */
const twill: PatternModule = {
	id: 'twill',
	name: 'Twill',
	category: 'tiles-textiles',
	params: { count: COUNT, sheen: SHEEN, spread: SPREAD },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { radius, floats } = layout(width, height, params, rng);
		const sheen = Number(params.sheen);

		// Gradients in bounding-box units, one per color, direction and gloss level, so every float
		// of a group shares one. IDs come from the gradients themselves (see gradient.ts).
		let defs = '';
		const ids = colors.map((color) => {
			const lab = hexToOklab(color.slice(1));
			return [true, false].map((weft) =>
				Array.from({ length: LEVELS }, (_, level) => {
					const attrs = weft ? { x1: 0, y1: 0, x2: 0, y2: 1 } : { x1: 0, y1: 0, x2: 1, y2: 0 };
					const body = sheenStops(lab, level / (LEVELS - 1), sheen);
					const id = `t${hashSeed(el('linearGradient', attrs, body)).toString(36)}`;
					return { id, def: el('linearGradient', { id, ...attrs }, body), body: '' };
				})
			);
		});

		// One group per gradient; the floats inherit the fill.
		for (const f of floats) {
			const inside = f.x >= 0 && f.y >= 0 && f.x + f.w <= width && f.y + f.h <= height;
			ids[f.band][f.weft ? 0 : 1][f.level].body += inside
				? el('rect', { x: f.x, y: f.y, width: f.w, height: f.h, rx: radius })
				: polygonEl(roundedRect(f, radius), width, height, {});
		}
		const gapColor = mixOklch(hexToOklab(background.slice(1)), { L: 0, a: 0, b: 0 }, GAP_SHADE);
		let groups = '';
		for (const group of ids.flat(2)) {
			if (group.body === '') continue;
			defs += group.def;
			groups += el('g', { fill: `url(#${group.id})` }, group.body);
		}
		// The background, shaded, shows only in the gaps, so it covers the canvas in its place.
		let out = el('rect', { width, height, fill: `#${oklabToHex(gapColor)}` });
		out += el('defs', {}, defs) + groups;
		return out;
	}
};

export default twill;
