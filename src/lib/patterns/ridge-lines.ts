import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 4, max: 24, step: 1, default: 12 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 6, step: 0.5, default: 2.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Stacked wavy lines tracing a mountain profile (catalog #13). */
const ridgeLines: PatternModule = {
	id: 'ridge-lines',
	name: 'Ridge Lines',
	category: 'landscape',
	params: { layers: LAYERS, amplitude: AMPLITUDE, frequency: FREQUENCY },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const amplitude = Number(params.amplitude);
		const frequency = Number(params.frequency);
		// Seed: ridge phase, a second harmonic, and where the range sits.
		const phase = rng() * Math.PI * 2;
		const harmonic = rng() * Math.PI * 2;
		const top = lerp(0.14, 0.3, rng());
		const steps = 48;
		const gap = (height * (1 - top - 0.06)) / Math.max(1, n - 1);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			const baseY = height * top + i * gap;
			const amp = gap * lerp(0.2, 1.6, amplitude) * (0.55 + (0.45 * i) / Math.max(1, n - 1));
			const pts: string[] = [];
			for (let s = 0; s <= steps; s++) {
				const t = s / steps;
				const y =
					baseY -
					amp *
						(0.62 * Math.sin(phase + t * frequency * Math.PI * 2 + i * 0.35) +
							0.38 * Math.sin(harmonic + t * frequency * 5.1 - i * 0.22));
				pts.push(`${num(t * width)},${num(y)}`);
			}
			out += el('polyline', {
				points: pts.join(' '),
				fill: 'none',
				stroke: colors[i],
				'stroke-width': Math.max(1, Math.min(width, height) * 0.006)
			});
		}
		return out;
	}
};

export default ridgeLines;
