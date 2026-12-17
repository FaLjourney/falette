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
		const softness = Number(params.softness);
		// Softness widens and diffuses the shadow each sheet casts on the sheet
		// behind it: 0 is a thin crisp line above the torn edge, 1 a wide fade.
		const shadowDepth = height * lerp(0.006, 0.035, softness);
		const shadowPeak = lerp(0.3, 0.22, softness);
		const shadowSteps = 10;
		const steps = 36;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			// Seed: torn edge phase and roughness of every layer.
			const phase = rng() * Math.PI * 2;
			const rough = lerp(0.4, 1, rng());
			// Last sheet's edge sits at 0.9 of the height so its colour band
			// always shows, even at amplitude 0.
			const baseY = height * lerp(0.22, 0.9, n === 1 ? 1 : i / (n - 1));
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
			// Shadow strip above this sheet's edge, on the sheet behind it:
			// copies of the sheet shifted up in steps, each faint, so they
			// stack darkest at the edge and fade upward. The sheet itself,
			// drawn next, covers everything below its edge.
			if (i > 0)
				for (let s = shadowSteps; s >= 1; s--)
					out += el('path', {
						d,
						fill: '#000000',
						opacity: shadowPeak / shadowSteps,
						transform: `translate(0 ${num((-shadowDepth * s) / shadowSteps)})`
					});
			out += el('path', { d, fill: colors[i] });
		}
		return out;
	}
};

export default papercut;
