import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 5 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Torn wavy paper layers stacked with a soft shadow between them (catalog #64). */
const papercut: PatternModule = {
	id: 'papercut',
	name: 'Papercut',
	category: 'landscape',
	params: { layers: LAYERS, amplitude: AMPLITUDE, softness: SOFTNESS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const amplitude = Number(params.amplitude);
		const shadow = Number(params.softness) * 0.35;
		const steps = 36;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			// Seed: torn edge phase and roughness of every layer.
			const phase = rng() * Math.PI * 2;
			const rough = lerp(0.4, 1, rng());
			const baseY = height * lerp(0.22, 1.02, n === 1 ? 1 : i / (n - 1));
			const amp = height * 0.05 * lerp(0.3, 1.6, amplitude);
			const pts: [number, number][] = [];
			for (let s = 0; s <= steps; s++) {
				const t = s / steps;
				const y =
					baseY -
					amp * (0.7 * Math.sin(phase + t * 9.4) + 0.3 * rough * Math.sin(phase * 2 + t * 23));
				pts.push([t * width, y]);
			}
			const edge = pts.map(([x, y], s) => `${s ? 'L' : 'M'}${num(x)} ${num(y)}`).join(' ');
			const d = `${edge} L${num(width)} ${num(height)} L0 ${num(height)} Z`;
			if (shadow > 0.01 && i > 0)
				out += el('path', {
					d,
					fill: '#000000',
					opacity: shadow,
					transform: `translate(0 ${num(height * 0.012)})`
				});
			out += el('path', { d, fill: colors[i] });
		}
		return out;
	}
};

export default papercut;
