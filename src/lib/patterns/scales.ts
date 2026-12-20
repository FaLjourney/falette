import { hexToOklab, oklabToHex } from '../engine/color';
import { clipPolygon, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 4, max: 30, step: 1, default: 8 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.25 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Step of the inner scale towards the background in OKLab: a clear second tone of the same color. */
const INNER_SHADE = 0.22;
/** Extra step towards the background on every other row: just enough to tell touching scales of one color apart without an outline. */
const ROW_SHADE = 0.07;
/** Outline at gap 1, as a share of the scale radius: a bold keyline, still well short of the inner scale. */
const GAP_MAX = 0.14;
/** Thinnest outline in pixels when gap > 0: finer ones fade to a pale blur on small screens. */
const GAP_PX = 0.8;
/** Rim of the scale left around the inner scale at thickness 1, as a share of its radius; thickness 0 has no inner scale. */
const RIM_MAX = 0.6;
/** Row step as a share of the scale radius: the classic scallop, where each scale shows its lower half. */
const ROW = 1;
/** Most scales on one canvas, which bounds render time and file size (DEV-04): above count 30 on a phone (about 4000). */
const MAX_SCALES = 4500;
/** Longest side per sizing unit: past this aspect (Custom strips) scales grow with the long side, so a 24:1 strip still shows readable scales, not thousands of specks. */
const STRIP = 8;
/** Lowest noise frequency of the color field, per shorter side: one broad flow. */
const FREQ_MIN = 0.35;
/** Highest noise frequency, on the same scale: a few patches, still several scales wide at count 4. */
const FREQ_MAX = 1.1;
/** Strongest straight ramp under the noise of the field, per shorter side: bands that run across. */
const RAMP_MAX = 1.2;
/** Per-scale scatter of the color field at variation 1, as a share of its range: a loose mosaic. */
const DITHER_MAX = 1;

/** One disc to paint. `band` indexes the pattern colors; `layer` 0 is the outline, 1 the scale, 2 the inner scale. */
export interface Disc {
	cx: number;
	cy: number;
	r: number;
	band: number;
	layer: number;
	/** 1 on every other row, which is painted a shade nearer the background. */
	shade: number;
}

/** The discs of one row of scales, which touch but never overlap, painted bottom row first. */
export type Row = Disc[];

/** One smooth field over the canvas: noise of `freq` features per unit plus a straight ramp. */
interface Field {
	noise: (x: number, y: number) => number;
	freq: number;
	dx: number;
	dy: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Four seed draws: noise table, frequency, ramp direction and ramp strength. */
function drawField(rng: () => number): Field {
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();
	return { noise, freq, dx: ramp * Math.cos(angle), dy: ramp * Math.sin(angle) };
}

/** Value of a field at (u, v), in shorter sides from the top left corner. */
const sample = ({ noise, freq, dx, dy }: Field, u: number, v: number) =>
	noise(u * freq, v * freq) + u * dx + v * dy;

/** Rank of each value from 0 (lowest) to 1 (highest); ties keep their order. */
function ranks(values: readonly number[]): number[] {
	const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b] || a - b);
	const out = new Array<number>(values.length);
	const last = Math.max(1, values.length - 1);
	order.forEach((i, k) => (out[i] = k / last));
	return out;
}

/**
 * Geometry of the scales, bottom row first. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Row[] {
	const gap = Number(params.gap);
	const thickness = Number(params.thickness);
	const variation = Number(params.variation);

	// Seed: exactly 5 draws, in this order, before anything the params touch.
	const field = drawField(rng);
	const ditherSeed = (rng() * 2 ** 32) >>> 0;

	// The radius follows the shorter side, so wider screens show more scales, not bigger ones
	// (DEV-05), up to STRIP:1 and MAX_SCALES. A whole number of scales fills every other row exactly.
	const unit = Math.max(Math.min(width, height), Math.max(width, height) / STRIP);
	const target = Math.max(
		unit / Number(params.count),
		Math.sqrt((2 * width * height) / (MAX_SCALES * ROW))
	);
	const n = Math.max(1, Math.round(width / target));
	const r = width / n / 2;
	const step = ROW * r;

	// Rows reach one radius past both edges, so the canvas is covered and the top row's hidden
	// upper halves stay off it; they are centred vertically on the canvas.
	const rows = Math.ceil((height / 2 + r) / step);
	const slots: { cx: number; cy: number }[][] = [];
	const values: number[] = [];
	const scatter: number[] = [];
	for (let m = rows; m >= -rows; m--) {
		const cy = height / 2 + m * step;
		const odd = ((m % 2) + 2) % 2 === 1;
		const row: { cx: number; cy: number }[] = [];
		// Odd rows are shifted half a scale, with half scales on both edges.
		for (let k = 0; k <= (odd ? n : n - 1); k++) {
			const cx = odd ? 2 * k * r : (2 * k + 1) * r;
			row.push({ cx, cy });
			values.push(sample(field, cx / unit, cy / unit));
			// Scatter from the scale's own grid position, so it does not depend on the drawing order.
			const col = odd ? 2 * k : 2 * k + 1;
			const hash = (ditherSeed ^ Math.imul(col + 1, 0x9e3779b1) ^ Math.imul(m, 0x85ebca77)) >>> 0;
			scatter.push(2 * mulberry32(hash)() - 1);
		}
		slots.push(row);
	}

	// Ranks turn the field into even shares, so every color gets a fifth of the scales and
	// neighbouring palette colors meet; the scatter loosens the borders between them.
	const range = Math.max(...values) - Math.min(...values) || 1;
	const dither = DITHER_MAX * variation * range;
	const bands = ranks(values.map((value, i) => value + dither * scatter[i])).map((rank) =>
		Math.min(COLORS - 1, Math.floor(rank * COLORS))
	);

	// Outline: the background shows as a ring around each scale, over the row below it.
	const outline = gap > 0 ? Math.max(GAP_PX, GAP_MAX * gap * r) : 0;
	const body = r - outline;
	// The inner scale hangs from the top of the scale, so the rim is widest at the bottom.
	const inner = body * (1 - RIM_MAX * thickness);
	let i = 0;
	return slots.map((row, m) => {
		const shade = m % 2;
		const discs: Disc[] = [];
		for (const { cx, cy } of row) {
			const band = bands[i++];
			if (outline > 0) discs.push({ cx, cy, r, band, layer: 0, shade });
			discs.push({ cx, cy, r: body, band, layer: 1, shade });
			if (thickness > 0) {
				discs.push({ cx, cy: cy - body + inner, r: inner, band, layer: 2, shade });
			}
		}
		return discs;
	});
}

/**
 * A disc as path data, cut exactly to the canvas: arcs along the circle, lines along the edges.
 * A disc inside the canvas is two half arcs. At an edge the disc becomes a polygon with a corner
 * at every crossing of an edge, every quarter and between all of those (so no piece spans half a
 * circle or two crossings); after clipping, each side between two corners on the circle that is
 * not along one canvas edge is written as the arc it stands for. Nothing is drawn outside the
 * viewBox (ENG-01), and the path is far shorter than a fine polygon.
 */
function discPath({ cx, cy, r }: Disc, width: number, height: number): string {
	if (cx - r >= 0 && cx + r <= width && cy - r >= 0 && cy + r <= height) {
		const arc = `a${num(r)} ${num(r)} 0 1 0`;
		return `M${num(cx - r)} ${num(cy)}${arc} ${num(2 * r)} 0${arc} ${num(-2 * r)} 0Z`;
	}
	if (cx + r <= 0 || cx - r >= width || cy + r <= 0 || cy - r >= height) return '';
	const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
	const cross = (offset: number, cos: boolean) => {
		if (Math.abs(offset) >= r) return;
		const a = cos ? Math.acos(offset / r) : Math.asin(offset / r);
		const pair = cos ? [a, -a] : [a, Math.PI - a];
		for (const t of pair) angles.push((t + 2 * Math.PI) % (2 * Math.PI));
	};
	cross(-cx, true);
	cross(width - cx, true);
	cross(-cy, false);
	cross(height - cy, false);
	angles.sort((a, b) => a - b);
	const all = angles.flatMap((a, i) => {
		const b = i + 1 < angles.length ? angles[i + 1] : angles[0] + 2 * Math.PI;
		return [a, (a + b) / 2];
	});
	const clipped = clipPolygon(
		all.map((a): Point => [cx + r * Math.cos(a), cy + r * Math.sin(a)]),
		width,
		height
	);
	if (clipped.length < 3) return '';
	const onCircle = ([x, y]: Point) => Math.abs(Math.hypot(x - cx, y - cy) - r) < 1e-6 * r + 1e-6;
	// Clipping can leave a corner a rounding error off the edge it lies on.
	const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
	const sameEdge = ([ax, ay]: Point, [bx, by]: Point) =>
		[0, width].some((e) => near(ax, e) && near(bx, e)) ||
		[0, height].some((e) => near(ay, e) && near(by, e));
	const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
	let d = `M${at(clipped[0])}`;
	for (let i = 0; i < clipped.length; i++) {
		const a = clipped[i];
		const b = clipped[(i + 1) % clipped.length];
		if (onCircle(a) && onCircle(b) && !sameEdge(a, b)) d += `A${num(r)} ${num(r)} 0 0 1 ${at(b)}`;
		else if (i + 1 < clipped.length) d += `L${at(b)}`;
	}
	return `${d}Z`;
}

/**
 * Overlapping rows of half circles like fish scales or roof tiles, each scale with an inner scale
 * in a second tone, colored by a smooth field (catalog #26).
 */
const scales: PatternModule = {
	id: 'scales',
	name: 'Scales',
	category: 'tiles-textiles',
	params: { count: COUNT, gap: GAP, thickness: THICKNESS, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		// The inner tone moves each color straight towards the background in OKLab, so it follows
		// the variant: lighter on light backgrounds, darker on dark ones.
		const bg = hexToOklab(background.slice(1));
		const mix = (color: string, t: number) => {
			const c = hexToOklab(color.slice(1));
			return `#${oklabToHex({ L: lerp(c.L, bg.L, t), a: lerp(c.a, bg.a, t), b: lerp(c.b, bg.b, t) })}`;
		};
		// fills[shade][layer - 1][band]: the scale and its inner scale, on even and odd rows.
		const fills = [0, ROW_SHADE].map((t) =>
			[t, t + INNER_SHADE].map((step) => colors.map((color) => mix(color, step)))
		);
		let out = el('rect', { width, height, fill: background });
		// Within a row scales only touch, so one path per layer and band keeps the file small. Paths
		// are keyed by index, not color, so equal colors never merge paths in one variant only.
		for (const row of layout(width, height, params, rng)) {
			const paths = [0, 1, 2].map(() => colors.map(() => ''));
			for (const disc of row) {
				// Outlines all share the background, so they go in one path.
				paths[disc.layer][disc.layer === 0 ? 0 : disc.band] += discPath(disc, width, height);
			}
			const shade = row.length > 0 ? row[0].shade : 0;
			paths.forEach((layer, l) =>
				layer.forEach((d, band) => {
					const fill = l === 0 ? background : fills[shade][l - 1][band];
					if (d !== '') out += el('path', { d, fill });
				})
			);
		}
		return out;
	}
};

export default scales;
