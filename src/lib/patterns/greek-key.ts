import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

/**
 * Pusat garis satu kunci dalam satuan pitch (lebar ulangan), y ke bawah.
 * Pita naik dari garis dasar di kaki kanan, berputar siku ke kiri, turun,
 * lalu berbelok masuk dan berakhir sebagai kait di tengah: spiral siku
 * khas meander Yunani. Jarak antar garis sejajar dijaga sekitar 0,24 pitch
 * supaya celah latarnya tetap terbuka pada ketebalan maksimum.
 */
const KEY: readonly (readonly [number, number])[] = [
	[0.88, 0.94],
	[0.88, 0.1],
	[0.12, 0.1],
	[0.12, 0.64],
	[0.62, 0.64],
	[0.62, 0.36],
	[0.38, 0.36]
];
const BASE_Y = 0.94;

/**
 * Pita kunci Yunani berulang tanpa putus: garis dasar tiap baris menyambung
 * selebar kanvas dan kaki tiap kunci menempel padanya, jadi satu baris
 * adalah satu pita utuh. Baris-barisnya bertumpuk dengan celah `spread`.
 */
const greekKey: PatternModule = {
	id: 'greek-key',
	name: 'Greek Key',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Kunci lebih besar dan pitanya lebih tebal supaya putarannya terbaca kecil.
	thumbParams: { density: 4, thickness: 1.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		// Pitch dari sisi terpendek supaya kunci tetap persegi di rasio apa pun.
		const pitch = Math.min(width, height) / density;
		const stroke = pitch * 0.105 * thickness;
		// Tinggi pita 0,94 pitch; sisanya celah antarbaris yang diatur spread.
		const rowPitch = pitch * (1.08 + spread * 0.55);

		// Seed: fase pola, arah hadap kunci (cermin), dan putaran warna baris.
		const phaseX = rng() * pitch;
		const phaseY = rng() * rowPitch;
		const mirror = rng() < 0.5;
		const colorOffset = Math.floor(rng() * COLORS);

		const cols = Math.ceil(width / pitch) + 2;
		const rows = Math.ceil(height / rowPitch) + 2;

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			const y0 = -rowPitch + phaseY + row * rowPitch;
			// Satu path per baris: garis dasar menyambung, lalu tiap kunci
			// sebagai subpath yang kakinya bertemu garis dasar itu.
			let d = `M ${num(-pitch)} ${num(y0 + BASE_Y * pitch)} H ${num(width + pitch)}`;
			for (let col = 0; col < cols; col++) {
				const x0 = -pitch + phaseX + col * pitch;
				const points = KEY.map(
					([kx, ky]) => `${num(x0 + (mirror ? 1 - kx : kx) * pitch)} ${num(y0 + ky * pitch)}`
				);
				d += ` M ${points.join(' L ')}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[(row + colorOffset) % COLORS],
				'stroke-width': stroke,
				'stroke-linejoin': 'miter',
				'stroke-linecap': 'square'
			});
		}
		return out;
	}
};

export default greekKey;
