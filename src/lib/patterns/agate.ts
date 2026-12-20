import { hexToOklab, mixOklch, oklabToHex, gamutMap } from '../engine/color';
import { polygonEl, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const BANDS: NumberParamDef = { type: 'number', min: 8, max: 48, step: 1, default: 22 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const TYPE: ChoiceParamDef = { type: 'choice', options: ['agate', 'geode'], default: 'agate' };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: the bands walk through every palette slot from the rind to the core. */
const COLORS = 5;
/** Lobe strength of the rind outline at irregularity 0 and 1, as a share of its mean radius. */
const LOBE_MIN = 0.06;
const LOBE_MAX = 0.32;
/** Radius of the circle the rind samples the noise on: about three lobes around the stone. */
const LOBE_FREQ = 1.1;
/** Noise layers of the rind outline: broad lobes with a little knobbly detail. */
const OCTAVES = 3;
/** Inner bands keep the rind's lobes as (1 - depth) ** KEEP times their radius: below 1, so lobes deepen inwards into the pinched, fortification-like cores of real agate. */
const KEEP = 0.55;
/** Own wobble of each band line at irregularity 1, in mean band widths: bands swell and pinch along the loop. */
const WOBBLE = 0.9;
/** Noise frequency of that wobble around the loop, and how fast it drifts from one band to the next: neighbours stay similar, so bands rarely cross. */
const WOBBLE_FREQ = 2.2;
const WOBBLE_DRIFT = 0.12;
/** Range of band widths before normalising: a mix of fine lines and broad bands. */
const WIDTH_MIN = 0.3;
const WIDTH_MAX = 1.9;
/** Bands narrower than this share of the mean are milky quartz lines, mixed towards the background. */
const LINE = 0.55;
/** How far a quartz line mixes towards the background. */
const LINE_MIX = 0.65;
/** How far a broad band that would repeat its outer neighbour's slot mixes towards the background, so the two still read as separate bands. */
const TONE_MIX = 0.22;
/** Share of bands whose palette slot moves one step off the rind-to-core order, so the walk is not a plain ramp. */
const JITTER = 0.3;
/** Most stretch of the stone along its long axis; it lies along the longer side of the canvas, give or take TILT. */
const STRETCH = 0.45;
/** Largest tilt of the long axis off the longer canvas side, in radians. */
const TILT = 0.6;
/** Centre of the stone: within this share of the canvas around its middle. */
const CENTRE = 0.35;
/** Depth (0 = rind, 1 = centre) where the solid core starts (agate) or the crystal cavity opens (geode). */
const CORE_AGATE = 0.93;
const CORE_GEODE = 0.66;
/** Smallest band radius as a share of the unperturbed one, so deep lobes never fold through the centre. */
const MIN_RADIUS = 0.18;
/** Rind sits this much past the farthest canvas point, so the slice fills the canvas. */
const MARGIN = 1.01;
/** Canvas border points sampled to fit the rind around the canvas. */
const BORDER_SAMPLES = 256;
/** Corners of each band line: per pixel of its mean circumference, within these bounds. */
const CORNER_PX = 1 / 9;
const CORNERS_MIN = 96;
const CORNERS_MAX = 480;
/** Crystals around the geode cavity per radian; the cavity's own size sets nothing, so small cavities hold the same count. */
const CRYSTALS = 11;
/** Crystal length as a share of the local cavity radius. */
const CRYSTAL_MIN = 0.22;
const CRYSTAL_MAX = 0.55;
/** Base width of a crystal in crystal spacings: above 1, so neighbours overlap and line the cavity wall. */
const CRYSTAL_BASE_MIN = 0.9;
const CRYSTAL_BASE_MAX = 1.8;
/** Opacity of the lit and the shaded facet of a crystal. */
/** Length of the second, shorter row of crystals, as a share of the first. */
const SHORT_ROW = 0.45;
/** How far the cavity wall mixes towards the background behind the crystals. */
const HOLLOW_MIX = 0.45;
const LIT = 0.6;
const SHADE = 0.35;

/** One band: the outer line of the area it fills, its palette slot, and whether it is a quartz line or a lighter tone of its slot. */
export interface Band {
	outline: Point[];
	slot: number;
	line: boolean;
	tone: boolean;
}

/** One crystal of the geode: its two facets as triangles, lit side first. */
export interface Crystal {
	lit: Point[];
	shade: Point[];
}

/** Geometry of the slice: bands from the rind inwards, then the core, then crystals (geode). */
export interface Layout {
	bands: Band[];
	core: Point[];
	/** Centre of the stone and the farthest reach of the core from it, for the cavity shading. */
	centre: Point;
	reach: number;
	crystals: Crystal[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the slice. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const count = Number(params.bands);
	const irregularity = Number(params.irregularity);
	const geode = params.type === 'geode';

	// Seed: exactly 9 draws, in this order, before anything the params touch.
	const lobes = createNoise2D((rng() * 2 ** 32) >>> 0);
	const wobble = createNoise2D((rng() * 2 ** 32) >>> 0);
	const cx = width * (0.5 + CENTRE * (rng() - 0.5));
	const cy = height * (0.5 + CENTRE * (rng() - 0.5));
	const stretch = 1 + STRETCH * rng();
	const tilt = TILT * (2 * rng() - 1) + (width >= height ? 0 : Math.PI / 2);
	const widthStream = (rng() * 2 ** 32) >>> 0;
	const slotStream = (rng() * 2 ** 32) >>> 0;
	const crystalStream = (rng() * 2 ** 32) >>> 0;

	// Local frame: rotated by the tilt and squashed across the long axis, the stone is round there.
	const cos = Math.cos(tilt);
	const sin = Math.sin(tilt);
	const sx = Math.sqrt(stretch);
	const sy = 1 / sx;
	const toCanvas = (lx: number, ly: number): Point => [
		cx + lx * sx * cos - ly * sy * sin,
		cy + lx * sx * sin + ly * sy * cos
	];
	const toLocal = (x: number, y: number): Point => {
		const dx = x - cx;
		const dy = y - cy;
		return [(dx * cos + dy * sin) / sx, (-dx * sin + dy * cos) / sy];
	};

	const lobe = lerp(LOBE_MIN, LOBE_MAX, irregularity);
	const shapeAt = (a: number) =>
		fbm2D(lobes, LOBE_FREQ * Math.cos(a) + 50, LOBE_FREQ * Math.sin(a) + 50, OCTAVES);

	// Scale the rind so it just encloses the canvas: the slice fills the frame, and every band
	// inside the rind shows at least in part.
	let scale = 0;
	for (let i = 0; i < BORDER_SAMPLES; i++) {
		const t = (4 * i) / BORDER_SAMPLES;
		const side = Math.floor(t);
		const f = t - side;
		const p: Point =
			side === 0
				? [f * width, 0]
				: side === 1
					? [width, f * height]
					: side === 2
						? [(1 - f) * width, height]
						: [0, (1 - f) * height];
		const [lx, ly] = toLocal(p[0], p[1]);
		const g = 1 + lobe * shapeAt(Math.atan2(ly, lx));
		scale = Math.max(scale, Math.hypot(lx, ly) / g);
	}
	scale *= MARGIN;

	// Band depths: random widths, normalised to fill rind to core.
	const widthNext = mulberry32(widthStream);
	const widths = Array.from({ length: BANDS.max }, () =>
		lerp(WIDTH_MIN, WIDTH_MAX, widthNext() ** 1.5)
	);
	const used = widths.slice(0, count);
	const total = used.reduce((s, w) => s + w, 0);
	const core = geode ? CORE_GEODE : CORE_AGATE;
	const depths: number[] = [0];
	for (const w of used) depths.push(depths[depths.length - 1] + (core * w) / total);

	const corners = Math.round(
		Math.min(CORNERS_MAX, Math.max(CORNERS_MIN, 2 * Math.PI * scale * stretch * CORNER_PX))
	);
	const angles = Array.from({ length: corners }, (_, i) => (2 * Math.PI * i) / corners);
	const shape = angles.map(shapeAt);
	const meanBand = (scale * core) / count;
	const lineAt = (depth: number, k: number): Point[] =>
		angles.map((a, i) => {
			const keep = (1 - depth) ** KEEP;
			const base = scale * (1 - depth);
			// Wobble fades out at the rind, which must keep enclosing the canvas.
			const own =
				k === 0
					? 0
					: WOBBLE *
						irregularity *
						meanBand *
						wobble(WOBBLE_FREQ * Math.cos(a) + k * WOBBLE_DRIFT, WOBBLE_FREQ * Math.sin(a));
			const r = Math.max(MIN_RADIUS * base, base + scale * lobe * shape[i] * keep + own);
			return toCanvas(r * Math.cos(a), r * Math.sin(a));
		});

	const slotNext = mulberry32(slotStream);
	const bands: Band[] = [];
	for (let k = 0; k < count; k++) {
		const jitter = slotNext();
		const step = slotNext() < 0.5 ? -1 : 1;
		// Slots follow the band index, not its depth, so broad bands cannot crowd out a slot.
		let slot = Math.min(COLORS - 1, Math.floor(((k + 0.5) * COLORS) / count));
		if (jitter < JITTER) slot = Math.min(COLORS - 1, Math.max(0, slot + step));
		const line = (used[k] / total) * count < LINE;
		const before = bands[k - 1];
		const tone = !line && !!before && !before.line && before.slot === slot && !before.tone;
		bands.push({ outline: lineAt(depths[k], k), slot, line, tone });
	}
	const coreLine = lineAt(core, count);

	const crystals: Crystal[] = [];
	if (geode) {
		const next = mulberry32(crystalStream);
		const n = Math.round(2 * Math.PI * CRYSTALS);
		const centre: Point = [cx, cy];
		// Two rows: long crystals, then a shorter row offset by half a spacing that fills their feet.
		for (let j = 0; j < 2 * n; j++) {
			const row = j < n ? 0 : 1;
			const at = (j + 0.5 * row + 0.5 * next()) / n;
			const half = lerp(CRYSTAL_BASE_MIN, CRYSTAL_BASE_MAX, next()) / (2 * n);
			const len = lerp(CRYSTAL_MIN, CRYSTAL_MAX, next()) * (row === 0 ? 1 : SHORT_ROW);
			const pick = (t: number) =>
				coreLine[((Math.round(t * corners) % corners) + corners) % corners];
			const a = pick(at - half);
			const b = pick(at + half);
			const base = pick(at);
			const tip: Point = [lerp(base[0], centre[0], len), lerp(base[1], centre[1], len)];
			const foot: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
			crystals.push({ lit: [a, foot, tip], shade: [foot, b, tip] });
		}
	}
	const reach = Math.max(...coreLine.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
	return { bands, core: coreLine, centre: [cx, cy], reach, crystals };
}

/** The color moved `t` of the way to `towards` in OKLCH. */
function mix(color: string, towards: string, t: number): string {
	const lab = mixOklch(hexToOklab(color.slice(1)), hexToOklab(towards.slice(1)), t);
	return `#${oklabToHex(gamutMap(lab))}`;
}

/**
 * A slice of banded agate: irregular concentric bands from a lobed rind to a small core, with fine
 * quartz lines between broad bands; the geode type opens a cavity lined with crystals (catalog #67).
 */
const agate: PatternModule = {
	id: 'agate',
	name: 'Agate',
	category: 'organic',
	params: { bands: BANDS, irregularity: IRREGULARITY, type: TYPE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		let out = el('rect', { width, height, fill: background });
		for (const { outline, slot, line, tone } of shape.bands) {
			const t = line ? LINE_MIX : tone ? TONE_MIX : 0;
			const fill = t > 0 ? mix(colors[slot], background, t) : colors[slot];
			out += polygonEl(outline, width, height, { fill });
		}
		if (shape.crystals.length === 0) {
			out += polygonEl(shape.core, width, height, {
				fill: mix(colors[COLORS - 1], background, LINE_MIX)
			});
			return out;
		}
		// The hollow: deepest at the centre, fading towards the background at the crystal wall.
		const deep = colors[COLORS - 1];
		const stops =
			el('stop', { offset: 0, 'stop-color': deep }) +
			el('stop', { offset: 1, 'stop-color': mix(deep, background, HOLLOW_MIX) });
		const attrs = {
			cx: shape.centre[0],
			cy: shape.centre[1],
			r: shape.reach,
			gradientUnits: 'userSpaceOnUse'
		};
		const id = `a${hashSeed(el('radialGradient', attrs, stops)).toString(36)}`;
		out += el('defs', {}, el('radialGradient', { id, ...attrs }, stops));
		out += polygonEl(shape.core, width, height, { fill: `url(#${id})` });
		let lit = '';
		let shade = '';
		for (const c of shape.crystals) {
			lit += polygonEl(c.lit, width, height, { fill: background, 'fill-opacity': LIT });
			shade += polygonEl(c.shade, width, height, { fill: colors[0], 'fill-opacity': SHADE });
		}
		return out + lit + shade;
	}
};

export default agate;
