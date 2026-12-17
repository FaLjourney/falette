import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 12, max: 56, step: 2, default: 28 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

const COLORS = 5;
const DEBRIS = 56;

/**
 * A striped disc cut into horizontal slices: some slices tear sideways,
 * translucent copies of the silhouette sit offset on both sides like
 * separated colour channels, and pixel debris scatters around the tear
 * band (catalog: digital glitch).
 */
const glitch: PatternModule = {
	id: 'glitch',
	name: 'Glitch',
	category: 'retro-digital',
	params: { density: DENSITY, amplitude: AMPLITUDE, spread: SPREAD },
	// Irisan lebih kasar dan geseran lebih besar di thumbnail supaya
	// robekannya terbaca, bukan cakram bergaris biasa.
	thumbParams: { density: 18, amplitude: 0.65, spread: 0.55 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rows = Math.round(Number(params.density));
		const amplitude = Number(params.amplitude);
		const spread = Number(params.spread);
		const minDim = Math.min(width, height);

		// Seed: disc placement, colour rotation, and the signal streaks.
		const cx = width / 2 + (rng() * 2 - 1) * width * 0.04;
		const cy = height / 2 + (rng() * 2 - 1) * height * 0.04;
		const radius = minDim * (0.38 + rng() * 0.04);
		const colorOffset = Math.floor(rng() * COLORS);
		const streaks = Array.from({ length: 3 }, () => ({
			y: cy + (rng() * 2 - 1) * radius * 0.85,
			color: colors[Math.floor(rng() * COLORS)],
			thickness: minDim * (0.004 + rng() * 0.008)
		}));

		// Per-slice randomness is drawn up front with a fixed count per
		// slice, so amplitude/spread rescale the same tears instead of
		// reshuffling them.
		const slices = Array.from({ length: rows }, () => ({
			tear: rng(),
			direction: rng() < 0.5 ? -1 : 1,
			magnitude: rng(),
			lift: rng() * 2 - 1
		}));
		const debris = Array.from({ length: DEBRIS }, () => ({
			x: rng(),
			y: rng() * 2 - 1,
			w: rng(),
			h: rng(),
			color: colors[Math.floor(rng() * COLORS)],
			opacity: 0.45 + rng() * 0.5
		}));

		const maxShift = amplitude * minDim * 0.22;
		const channel = spread * minDim * 0.05;
		const sliceHeight = (2 * radius) / rows;
		const gap = Math.min(2, sliceHeight * 0.14);
		const ghostLeft = colors[colorOffset % COLORS];
		const ghostRight = colors[(colorOffset + 2) % COLORS];

		let out = el('rect', { width, height, fill: background });

		// Signal streaks run edge to edge behind the disc; only the parts
		// outside the silhouette stay visible.
		for (const streak of streaks) {
			out += el('rect', {
				x: 0,
				y: streak.y,
				width,
				height: Math.max(1, streak.thickness),
				fill: streak.color,
				opacity: 0.65
			});
		}

		for (let row = 0; row < rows; row++) {
			const y = cy - radius + row * sliceHeight;
			const dy = y + sliceHeight / 2 - cy;
			const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
			if (half < 1) continue;
			const slice = slices[row];
			// Most slices only jitter; roughly a fifth tear hard sideways
			// and lift a little, which is what reads as a glitch.
			const torn = slice.tear < 0.22;
			const shift = torn
				? slice.direction * maxShift * (0.45 + slice.magnitude * 0.85)
				: slice.direction * maxShift * slice.magnitude * 0.12;
			const sliceY = y + (torn ? slice.lift * sliceHeight * 0.35 : 0);
			const h = Math.max(1, sliceHeight - gap);
			const left = cx - half + shift;

			// Separated channels: the whole chord silhouette offset to each
			// side in one colour each, under the opaque striped slice, so
			// only coloured fringes peek out at the edges.
			if (channel > 0.5) {
				out += el('rect', {
					x: left - channel,
					y: sliceY,
					width: half * 2,
					height: h,
					fill: ghostLeft,
					opacity: 0.6
				});
				out += el('rect', {
					x: left + channel,
					y: sliceY,
					width: half * 2,
					height: h,
					fill: ghostRight,
					opacity: 0.6
				});
			}

			// Vertical colour stripes (the palette twice over, like signal
			// bars) clipped to the chord: segment bounds are fixed to the
			// disc, the whole slice moves as one piece.
			const stripes = COLORS * 2;
			for (let k = 0; k < stripes; k++) {
				const segLeft = Math.max(cx - radius + (k * 2 * radius) / stripes, cx - half);
				const segRight = Math.min(cx - radius + ((k + 1) * 2 * radius) / stripes, cx + half);
				if (segRight - segLeft < 0.5) continue;
				out += el('rect', {
					x: segLeft + shift,
					y: sliceY,
					width: segRight - segLeft,
					height: h,
					fill: colors[(k + colorOffset) % COLORS]
				});
			}

			// A torn slice smears a thin streak further in its tear
			// direction, like a row of pixels dragged across the frame.
			if (torn && Math.abs(shift) > minDim * 0.02) {
				const smear = Math.abs(shift) * (0.8 + slice.magnitude);
				out += el('rect', {
					x: slice.direction > 0 ? left + half * 2 : left - smear,
					y: sliceY + h * 0.25,
					width: smear,
					height: Math.max(1, h * 0.5),
					fill: colors[(row + colorOffset) % COLORS],
					opacity: 0.75
				});
			}
		}

		// Pixel debris: small blocks and data bars scattered through the
		// disc's horizontal band, denser in feel near the tears.
		for (const block of debris) {
			const elongated = block.w > 0.72;
			out += el('rect', {
				x: block.x * width,
				y: cy + block.y * radius * 1.3,
				width: minDim * (elongated ? 0.05 + block.w * 0.09 : 0.008 + block.w * 0.02),
				height: Math.max(1, minDim * (0.005 + block.h * 0.016)),
				fill: block.color,
				opacity: Number(block.opacity.toFixed(3))
			});
		}

		return out;
	}
};

export default glitch;
