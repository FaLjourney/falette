import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.05, default: 1 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0,
	max: 0.14,
	step: 0.01,
	default: 0.04
};

const COLORS = 5;

/** Tiered semicircles overlapping like fish scales or roof tiles. */
const scales: PatternModule = {
	id: 'scales',
	name: 'Scales',
	category: 'tiles-textiles',
	params: { density: DENSITY, stretch: STRETCH, thickness: THICKNESS },
	// Sisik besar di thumbnail supaya lengkung berundaknya terbaca.
	thumbParams: { density: 4, thickness: 0.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const stretch = Number(params.stretch);
		const thickness = Number(params.thickness);
		// Seed: urutan warna baris, baris mana yang bergeser setengah sisik,
		// dan seberapa dalam tiap baris menindih baris di bawahnya.
		const colorOffset = Math.floor(rng() * COLORS);
		const flip = rng() < 0.5 ? 0 : 1;
		const overlap = 0.66 + rng() * 0.08;
		let diameter = width / cols;
		// Jaga jumlah elemen pada kanvas yang sangat memanjang: sisik
		// diperbesar secukupnya, bukan barisnya yang dipotong.
		const pitchOf = (d: number) => (d / 2) * stretch * overlap;
		const estimated = ((height + pitchOf(diameter)) / pitchOf(diameter)) * (cols + 2);
		if (estimated > 3400) diameter *= Math.sqrt(estimated / 3400);
		const r = diameter / 2;
		const ry = r * stretch;
		const pitch = pitchOf(diameter);
		const rows = Math.ceil((height + pitch) / pitch);
		const strokeWidth = diameter * thickness;
		let out = el('rect', { width, height, fill: background });
		// Baris bawah digambar dulu supaya lengkung baris di atasnya
		// menindih pangkal sisik di bawah, seperti genteng.
		for (let row = rows - 1; row >= 0; row--) {
			const y = -pitch + row * pitch;
			const offset = ((row + flip) % 2) * r;
			const color = colors[(row + colorOffset) % COLORS];
			for (let x = -r + offset; x - r < width; x += diameter) {
				const d = `M${num(x - r)} ${num(y)} A${num(r)} ${num(ry)} 0 0 0 ${num(x + r)} ${num(y)} Z`;
				out += el('path', {
					d,
					fill: color,
					stroke: background,
					'stroke-width': strokeWidth
				});
			}
		}
		return out;
	}
};

export default scales;
