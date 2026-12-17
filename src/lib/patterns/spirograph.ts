import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.65 };
const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 9, step: 1, default: 5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Hypotrochoid rosette: two circular motions blended, like the drawing toy. */
const spirograph: PatternModule = {
	id: 'spirograph',
	name: 'Spirograph',
	category: 'math',
	params: { density: DENSITY, spread: SPREAD, layers: LAYERS },
	// Lapis lebih sedikit dan lobus lebih dalam supaya terbaca di thumbnail kecil.
	thumbParams: { density: 6, spread: 0.75, layers: 4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const lobes = Number(params.density);
		const spread = Number(params.spread);
		const layers = Number(params.layers);
		const minDim = Math.min(width, height);
		// Seed: rotation, spin direction, centre drift, size, pen jitter,
		// layer twist, and starting colour. Drawn up front so changing a
		// parameter never reshuffles the seed's other choices.
		const rotation = rng() * Math.PI * 2;
		const spin = rng() < 0.5 ? 1 : -1;
		const cx = width / 2 + (rng() - 0.5) * 0.06 * minDim;
		const cy = height / 2 + (rng() - 0.5) * 0.06 * minDim;
		const radius = minDim * lerp(0.4, 0.46, rng());
		const pen = Math.min(0.48, spread * 0.45 * lerp(0.9, 1.1, rng()));
		const twist = spin * lerp(0.04, 0.12, rng());
		const colorOffset = Math.floor(rng() * COLORS);
		const steps = Math.max(360, lobes * 72);
		const strokeWidth = Math.max(1, minDim * 0.0055);
		let out = el('rect', { width, height, fill: background });
		for (let layer = 0; layer < layers; layer++) {
			// Layers nest from the full radius down to just under half,
			// each twisted a little further so the bands weave.
			const scale = layers === 1 ? 1 : lerp(1, 0.45, layer / (layers - 1));
			const phase = rotation + layer * twist;
			let d = '';
			for (let i = 0; i <= steps; i++) {
				const t = (i / steps) * Math.PI * 2;
				// Blend of two circular motions: a slow orbit plus a faster
				// counter-orbit whose weight is the pen distance (spread).
				const inner = phase - spin * (lobes - 1) * t;
				const x =
					cx + radius * scale * ((1 - pen) * Math.cos(phase + spin * t) + pen * Math.cos(inner));
				const y =
					cy + radius * scale * ((1 - pen) * Math.sin(phase + spin * t) + pen * Math.sin(inner));
				d += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`;
			}
			out += el('path', {
				d: `${d}Z`,
				fill: 'none',
				stroke: colors[(layer + colorOffset) % COLORS],
				'stroke-width': strokeWidth,
				'stroke-linejoin': 'round'
			});
		}
		return out;
	}
};

export default spirograph;
