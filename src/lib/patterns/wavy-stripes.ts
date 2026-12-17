import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 8 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 6, step: 0.5, default: 2 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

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
		// Seed: wave phase and how much neighbouring stripes drift apart.
		const phase = rng() * Math.PI * 2;
		const drift = lerp(0, 0.9, rng());
		const band = height / n;
		const amp = band * lerp(0.05, 0.85, amplitude);
		const steps = 48;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			const top: string[] = [];
			const bottom: string[] = [];
			for (let s = 0; s <= steps; s++) {
				const t = s / steps;
				const wave = amp * Math.sin(phase + t * frequency * Math.PI * 2 + i * drift);
				top.push(`${num(t * width)},${num(i * band + wave)}`);
				bottom.unshift(`${num(t * width)},${num((i + 1) * band + wave)}`);
			}
			out += el('polygon', { points: [...top, ...bottom].join(' '), fill: colors[i] });
		}
		return out;
	}
};

export default wavyStripes;
