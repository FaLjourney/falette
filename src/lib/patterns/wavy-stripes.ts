import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 8 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 6, step: 0.5, default: 2 };

/**
 * Steepest allowed wave slope (rise over run, ~58°). Past this the stripes
 * stop reading as waves and break into steep diagonal dashes, so extreme
 * amplitude/frequency/layers combinations are softened below.
 */
const MAX_SLOPE = 1.6;

/** Parallel stripes waving together across the canvas (catalog #71). */
const wavyStripes: PatternModule = {
	id: 'wavy-stripes',
	name: 'Wavy Stripes',
	category: 'lines-flow',
	params: { layers: LAYERS, amplitude: AMPLITUDE, frequency: FREQUENCY },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const amplitude = Number(params.amplitude);
		const frequency = Number(params.frequency);
		// Seed: the shared wave's phase.
		const phase = rng() * Math.PI * 2;
		const band = height / n;
		// Amplitude 0 is straight stripes; 1 swings 85% of a band.
		let amp = band * 0.85 * amplitude;
		let freq = frequency;
		// Soften combinations whose wave would be too steep (many layers on a
		// tall canvas at full amplitude and frequency): scale amplitude and
		// frequency down together by the same root factor, so the slope lands
		// on MAX_SLOPE while both sliders keep changing the output instead of
		// saturating against a hard cap.
		const slope = (amp * freq * Math.PI * 2) / width;
		if (slope > MAX_SLOPE) {
			const soften = Math.sqrt(MAX_SLOPE / slope);
			amp *= soften;
			freq *= soften;
		}
		const steps = Math.max(48, Math.ceil(freq * 24));
		// Each stripe extends a little under its neighbour (drawn after it), so
		// antialiasing on the shared edge blends stripe into stripe and never
		// lets a hairline of background through.
		const overlap = Math.max(1.5, band * 0.04);
		// One wave for every boundary: neighbouring stripes share the exact
		// same edge, so no background crescents open up between them.
		const waveAt = (t: number) => amp * Math.sin(phase + t * freq * Math.PI * 2);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			// Outer boundaries sit a full band beyond the canvas; since
			// amp <= 0.85 * band they can never swing back into view, so the
			// first and last stripes stay full-bleed to the top/bottom edges.
			const topY = i === 0 ? -band : i * band;
			const bottomY = i === n - 1 ? height + band : (i + 1) * band;
			const top: string[] = [];
			const bottom: string[] = [];
			for (let s = 0; s <= steps; s++) {
				const t = s / steps;
				const wave = waveAt(t);
				top.push(`${num(t * width)},${num(topY + wave)}`);
				bottom.unshift(`${num(t * width)},${num(bottomY + wave + overlap)}`);
			}
			out += el('polygon', { points: [...top, ...bottom].join(' '), fill: colors[i] });
		}
		return out;
	}
};

export default wavyStripes;
