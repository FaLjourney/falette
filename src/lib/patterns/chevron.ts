import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 2, max: 16, step: 1, default: 4 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.75 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Rise of a tooth (valley to peak) at amplitude 0, as a share of its width: a flat, wide V. */
const AMP_MIN = 0.15;
/** Rise of a tooth at amplitude 1, as a share of its width: steep zigzags at about 63 degrees. */
const AMP_MAX = 1;
/** Average band thickness measured across the slanted band, as a share of the tooth width, so the amplitude changes only the angle, not how heavy the bands look. */
const BAND = 0.3;
/** Colored share of each band at thickness 0; the rest is background: thin zigzag lines. */
const SHARE_MIN = 0.15;
/** Band rhythm at variation 1: the widest color is up to e^(2 SPREAD), about 5x, wider than the narrowest. */
const SPREAD = 0.8;
/** Share of seeds whose color sequence runs back and forth (1 2 3 4 5 4 3 2) instead of repeating. */
const MIRROR = 0.5;
/** Most teeth times bands on one canvas: only Custom strips at high counts reach it, and their teeth then widen, which keeps render time and file size bounded (ENG-07). */
const MAX_CELLS = 5000;
/** Without a gap each band reaches this many pixels under the next one, so no background hairline shows between them. */
const OVERLAP = 1;

/** One band, painted in order: `band` indexes the pattern colors; `top` and `bottom` are the heights of its zigzag edges at a valley, in pixels from the top. */
export interface Band {
	band: number;
	top: number;
	bottom: number;
}

/** Geometry of the chevrons: tooth width and rise, the x of one valley, and every band. */
export interface Layout {
	tooth: number;
	rise: number;
	valley: number;
	bands: Band[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Fisher-Yates shuffle of 0..n-1: exactly n - 1 draws. */
function shuffle(n: number, rng: () => number): number[] {
	const out = Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * Geometry of the chevrons. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const variation = Number(params.variation);

	// Seed: exactly 16 draws, in this order, before anything the params touch.
	const phaseX = rng();
	const phaseY = rng();
	const mirror = rng() < MIRROR;
	const order = shuffle(COLORS, rng);
	const rank = shuffle(COLORS, rng);
	const jitter = Array.from({ length: COLORS }, () => rng());

	// The color sequence that repeats down the canvas. Each color keeps one thickness, set by its
	// rank, so every seed has a clear rhythm and variation only scales it (as in stripes).
	const motif = mirror ? [...order, ...order.slice(1, -1).reverse()] : order;
	const weight = rank.map((r, c) =>
		Math.exp(SPREAD * variation * ((2 * (r + jitter[c])) / COLORS - 1))
	);
	const mean = motif.reduce((sum, c) => sum + weight[c], 0) / motif.length;

	// Teeth follow the shorter side, so wider screens show more teeth, not wider ones (DEV-05). The
	// band height is measured vertically; dividing by the cosine of the slant keeps the thickness
	// across the band the same at every amplitude.
	const unit = Math.min(width, height);
	const ratio = lerp(AMP_MIN, AMP_MAX, Number(params.amplitude));
	const slant = Math.hypot(1, 2 * ratio);
	const perTooth = (w: number) => (width / w + 1) * ((height + ratio * w) / (BAND * slant * w) + 1);
	let tooth = unit / Number(params.count);
	if (perTooth(tooth) > MAX_CELLS) tooth *= Math.sqrt(perTooth(tooth) / MAX_CELLS);
	const rise = ratio * tooth;
	const step = BAND * slant * tooth;
	const share = lerp(SHARE_MIN, 1, Number(params.thickness));

	// The motif repeats downwards from the canvas centre, shifted by the seed, so a canvas of another
	// size shows the same bands around its centre. A band's valleys hang `rise` below its peaks, so
	// bands run from that far above the top edge to that far below the bottom one.
	const period = motif.length * step;
	const centre = height / 2;
	let y = centre - (Math.ceil((centre + rise) / period) + phaseY) * period;
	const bands: Band[] = [];
	while (y < height + rise) {
		for (const band of motif) {
			const h = (step * weight[band]) / mean;
			const bottom = y + h * share + (share >= 1 ? OVERLAP : 0);
			if (bottom > 0 && y - rise < height) bands.push({ band, top: y, bottom });
			y += h;
		}
	}
	return { tooth, rise, valley: width / 2 + (phaseX - 0.5) * tooth, bands };
}

/**
 * Zigzag x positions across the canvas: both edges and every peak and valley in between. Valleys
 * (lowest points on screen) sit at `valley` plus whole teeth, peaks halfway.
 */
function kinks(width: number, tooth: number, valley: number): number[] {
	const xs = [0];
	for (let k = Math.floor((-valley / tooth) * 2) + 1; valley + (k * tooth) / 2 < width; k++) {
		const x = valley + (k * tooth) / 2;
		if (x > 0) xs.push(x);
	}
	xs.push(width);
	return xs;
}

/**
 * Rows of zigzag bands that repeat down the canvas and form V shapes, like a chevron textile
 * (catalog #22).
 */
const chevron: PatternModule = {
	id: 'chevron',
	name: 'Chevron',
	category: 'tiles-textiles',
	params: { count: COUNT, amplitude: AMPLITUDE, thickness: THICKNESS, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { tooth, rise, valley, bands } = layout(width, height, params, rng);
		const xs = kinks(width, tooth, valley);
		// Lift above the valley line: 0 at valleys, `rise` at peaks.
		const lift = xs.map((x) => {
			const u = ((((x - valley) / tooth) % 1) + 1) % 1;
			return rise * (1 - Math.abs(2 * u - 1));
		});
		// One path per color; overlapping bands of other colors only at the 1 px OVERLAP.
		const paths = colors.map(() => '');
		for (const { band, top, bottom } of bands) {
			const outline: Point[] = xs.map((x, i) => [x, top - lift[i]]);
			for (let i = xs.length - 1; i >= 0; i--) outline.push([xs[i], bottom - lift[i]]);
			const cut = clipPolygon(outline, width, height);
			if (cut.length >= 3) paths[band] += polygonPath(cut);
		}
		let out = el('rect', { width, height, fill: background });
		paths.forEach((d, band) => {
			if (d !== '') out += el('path', { d, fill: colors[band] });
		});
		return out;
	}
};

export default chevron;
