import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 5, step: 1, default: 3 };
// Ganjil saja supaya jumlah kelopak sama dengan k, bukan 2k.
const FREQUENCY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 2, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.3, step: 0.05, default: 0.9 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Petals traced by the polar rose r = cos(kθ), nested in rotated layers. */
const roseCurves: PatternModule = {
	id: 'rose-curves',
	name: 'Rose Curves',
	category: 'math',
	params: { layers: LAYERS, frequency: FREQUENCY, size: SIZE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const k = Number(params.frequency);
		const radius = (Math.min(width, height) / 2) * Number(params.size);
		// Seed: centre drift, starting angle, layer spin, and colour offset.
		const cx = width * lerp(0.45, 0.55, rng());
		const cy = height * lerp(0.43, 0.57, rng());
		const start = rng() * Math.PI * 2;
		const spin = rng() < 0.5 ? 1 : -1;
		const colorOffset = Math.floor(rng() * COLORS);
		// Kurva tertutup setelah π untuk k ganjil, 2π untuk k genap.
		const period = k % 2 === 0 ? Math.PI * 2 : Math.PI;
		const steps = Math.max(240, Math.round(k) * 48);
		const strokeWidth = Math.max(1, Math.min(width, height) * 0.0035);
		let out = el('rect', { width, height, fill: background });
		for (let layer = 0; layer < layers; layer++) {
			const rMax = radius * Math.pow(0.74, layer);
			const turn = start + (spin * layer * Math.PI) / (2 * k);
			let d = '';
			for (let i = 0; i <= steps; i++) {
				const theta = (i / steps) * period;
				const r = rMax * Math.cos(k * theta);
				const x = cx + r * Math.cos(theta + turn);
				const y = cy + r * Math.sin(theta + turn);
				d += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`;
			}
			out += el('path', {
				d: `${d}Z`,
				fill: colors[(colorOffset + layer) % COLORS],
				stroke: background,
				'stroke-width': strokeWidth
			});
		}
		// Putik di tengah menutup titik temu kelopak.
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.09,
			fill: colors[(colorOffset + layers) % COLORS],
			stroke: background,
			'stroke-width': strokeWidth
		});
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.045,
			fill: colors[(colorOffset + layers + 1) % COLORS]
		});
		return out;
	}
};

export default roseCurves;
