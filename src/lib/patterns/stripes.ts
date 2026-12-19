import { polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 180, step: 15, default: 135 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.2 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Average stripe width at thickness 0, as a share of the shorter side: pinstripes. */
const WIDTH_MIN = 0.01;
/** Average stripe width at thickness 1, as a share of the shorter side: four stripes fill it. */
const WIDTH_MAX = 0.25;
/** Gap at gap 1, as a share of the shorter side. The slider is raised to GAP_CURVE, so the first steps give fine separating lines. */
const GAP_MAX = 0.25;
/** Exponent of the gap slider. */
const GAP_CURVE = 1.5;
/** Width rhythm at variation 1: the widest color is up to e^(2 SPREAD), about 6x, wider than the narrowest. */
const SPREAD = 0.9;
/** Share of seeds whose color sequence runs back and forth (1 2 3 4 5 4 3 2) instead of repeating. */
const MIRROR = 0.5;
/** Most stripes on the canvas: only Custom strips at small thickness reach it, and their stripes then widen, which keeps render time and file size bounded (ENG-07). */
const MAX_STRIPES = 600;
/** Without a gap each stripe reaches this many pixels under the next one, so no background hairline shows between them. */
const OVERLAP = 1;

/**
 * One stripe, painted in order. `band` indexes the pattern colors. `from` and `to` are its sides
 * along the across direction, in pixels from the canvas centre; `to` includes the OVERLAP under the
 * next stripe when there is no gap.
 */
export interface Stripe {
	band: number;
	from: number;
	to: number;
}

/** Geometry of the stripes: the unit vector across them (CSS angle) and every stripe on the canvas. */
export interface Layout {
	dx: number;
	dy: number;
	stripes: Stripe[];
}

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
 * Geometry of the stripes. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const variation = Number(params.variation);

	// Seed: exactly 15 draws, in this order, before anything the params touch.
	const phase = rng();
	const mirror = rng() < MIRROR;
	const order = shuffle(COLORS, rng);
	const rank = shuffle(COLORS, rng);
	const jitter = Array.from({ length: COLORS }, () => rng());

	// The sequence of colors that repeats across the canvas. Each color keeps one width, set by its
	// rank: the ranks spread the widths evenly from thin to thick, so every seed has a clear rhythm
	// and variation only scales it.
	const motif = mirror ? [...order, ...order.slice(1, -1).reverse()] : order;
	const weight = rank.map((r, c) =>
		Math.exp(SPREAD * variation * ((2 * (r + jitter[c])) / COLORS - 1))
	);
	const mean = motif.reduce((sum, c) => sum + weight[c], 0) / motif.length;

	// Angles follow CSS repeating gradients: 0 points up, clockwise, across the stripes, so 0 gives
	// horizontal stripes and 90 vertical ones.
	const theta = (Number(params.angle) * Math.PI) / 180;
	const dx = Math.sin(theta);
	const dy = -Math.cos(theta);
	const extent = width * Math.abs(dx) + height * Math.abs(dy);

	// Widths follow the shorter side, so wider screens show more stripes, not wider ones (DEV-05).
	const unit = Math.min(width, height);
	let stripe = unit * WIDTH_MIN * (WIDTH_MAX / WIDTH_MIN) ** Number(params.thickness);
	let gap = unit * GAP_MAX * Number(params.gap) ** GAP_CURVE;
	const scale = Math.max(1, extent / (MAX_STRIPES * (stripe + gap)));
	stripe *= scale;
	gap *= scale;

	// The motif repeats from the centre outwards, shifted by the seed's phase, so a canvas of another
	// size shows the same stripes around its centre.
	const period = motif.length * (stripe + gap);
	let s = (Math.floor((phase * period - extent / 2) / period) - phase) * period;
	const stripes: Stripe[] = [];
	while (s < extent / 2) {
		for (const band of motif) {
			const end = s + (stripe * weight[band]) / mean;
			if (end > -extent / 2 && s < extent / 2) {
				stripes.push({ band, from: s, to: gap > 0 ? end : end + OVERLAP });
			}
			s = end + gap;
		}
	}
	return { dx, dy, stripes };
}

/**
 * Parallel straight stripes, horizontal, vertical or diagonal, with adjustable thickness and gap
 * (catalog #6).
 */
const stripes: PatternModule = {
	id: 'stripes',
	name: 'Stripes',
	category: 'geometry',
	params: { angle: ANGLE, thickness: THICKNESS, gap: GAP, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { dx, dy, stripes } = layout(width, height, params, rng);
		// Each stripe is a band longer than the canvas diagonal, cut to the canvas by polygonEl.
		const reach = width + height;
		const at = (across: number, along: number): Point => [
			width / 2 + dx * across - dy * along,
			height / 2 + dy * across + dx * along
		];
		let out = el('rect', { width, height, fill: background });
		for (const { band, from, to } of stripes) {
			const corners = [at(from, -reach), at(from, reach), at(to, reach), at(to, -reach)];
			out += polygonEl(corners, width, height, { fill: colors[band] });
		}
		return out;
	}
};

export default stripes;
