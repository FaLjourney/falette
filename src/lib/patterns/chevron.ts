import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 8 };
const AMPLITUDE: NumberParamDef = {
	type: 'number',
	min: 0.25,
	max: 0.8,
	step: 0.05,
	default: 0.55
};
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.06,
	max: 0.4,
	step: 0.02,
	default: 0.18
};

const COLORS = 5;

/** Sharp zigzag rows repeating into a V chevron textile. */
const chevron: PatternModule = {
	id: 'chevron',
	name: 'Chevron',
	category: 'tiles-textiles',
	params: { density: DENSITY, amplitude: AMPLITUDE, thickness: THICKNESS },
	// Baris lebih sedikit di thumbnail supaya siku V-nya terbaca.
	thumbParams: { density: 5, amplitude: 0.65, thickness: 0.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rows = Number(params.density);
		const spacing = height / rows;
		const depth = spacing * Number(params.amplitude);
		const stroke = Math.max(1, spacing * Number(params.thickness));
		// Periode mengikuti tinggi baris, tetapi dibatasi lebar supaya
		// potret tetap memuat sekurangnya tiga pengulangan V.
		const period = Math.min(spacing * 2, width / 3);
		const half = period / 2;
		// Seed: arah siku, geseran mendatar, geseran baris, dan warna awal.
		const flip = rng() < 0.5 ? 1 : -1;
		const phase = rng() * period;
		const rowOffset = rng() * spacing;
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		// Baris ekstra di atas dan bawah menutup tepi saat baris bergeser.
		for (let row = -2; row <= rows + 1; row++) {
			const baseY = row * spacing + rowOffset;
			let d = '';
			for (let i = -2; ; i++) {
				const x = phase + i * half;
				const y = baseY + (i % 2 === 0 ? 0 : flip * depth);
				d += `${i === -2 ? 'M' : 'L'}${num(x)} ${num(y)}`;
				if (x > width + period) break;
			}
			const color = colors[(((row + colorOffset) % COLORS) + COLORS) % COLORS];
			out += el('path', {
				d,
				fill: 'none',
				stroke: color,
				'stroke-width': stroke,
				'stroke-linejoin': 'miter',
				'stroke-linecap': 'square'
			});
		}
		return out;
	}
};

export default chevron;
