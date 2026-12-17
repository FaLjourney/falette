import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 36, step: 1, default: 18 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.05, max: 1, step: 0.05, default: 0.4 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.05,
	max: 0.6,
	step: 0.05,
	default: 0.22
};

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Dua set lingkaran konsentris yang pusatnya bergeser; persilangannya
 * memunculkan interferensi bergelombang khas moiré. */
const moire: PatternModule = {
	id: 'moire',
	name: 'Moiré',
	category: 'lines-flow',
	params: { density: DENSITY, spread: SPREAD, thickness: THICKNESS },
	// Cincin lebih sedikit di thumbnail supaya interferensinya terbaca.
	thumbParams: { density: 11, spread: 0.45, thickness: 0.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rings = Number(params.density);
		const spread = Number(params.spread);
		const thickness = Number(params.thickness);
		// Seed: posisi tengah, arah geser antar pusat, fase radius, dan geser warna.
		const cx = width * lerp(0.44, 0.56, rng());
		const cy = height * lerp(0.44, 0.56, rng());
		const angle = rng() * Math.PI * 2;
		const phase = lerp(0.3, 0.9, rng());
		const colorOffset = Math.floor(rng() * COLORS);
		const offset = (spread * Math.min(width, height)) / 4;
		const centers = [
			{ x: cx - Math.cos(angle) * offset, y: cy - Math.sin(angle) * offset },
			{ x: cx + Math.cos(angle) * offset, y: cy + Math.sin(angle) * offset }
		];
		// Radius terbesar menjangkau sudut terjauh dari kedua pusat, jadi
		// interferensi memenuhi kanvas potret maupun lanskap.
		let maxR = 0;
		for (const center of centers)
			for (const cornerX of [0, width])
				for (const cornerY of [0, height])
					maxR = Math.max(maxR, Math.hypot(cornerX - center.x, cornerY - center.y));
		const spacing = maxR / (rings - 0.1);
		const strokeWidth = Math.max(0.6, spacing * thickness);
		let out = el('rect', { width, height, fill: background });
		for (let set = 0; set < centers.length; set++) {
			const center = centers[set];
			for (let i = 0; i < rings; i++) {
				out += el('circle', {
					cx: center.x,
					cy: center.y,
					r: (i + phase) * spacing,
					fill: 'none',
					stroke: colors[(i + set * 2 + colorOffset) % COLORS],
					'stroke-width': strokeWidth
				});
			}
		}
		return out;
	}
};

export default moire;
