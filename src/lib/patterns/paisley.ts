import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.2, step: 0.05, default: 0.95 };
const ANGLE: NumberParamDef = { type: 'number', min: -60, max: 60, step: 5, default: 25 };

const COLORS = 5;

/**
 * Satu boteh dalam koordinat satuan: badan bulat di bawah, ujungnya
 * menipis lalu membengkok ke kanan seperti kait. Lengkung kiri naik
 * hampir menyentuh ujung sehingga kaitnya terbaca walau motif kecil.
 */
const BOTEH =
	'M0.56 -1 C0.28 -0.6 0.64 -0.38 0.82 -0.02 C1 0.38 0.72 0.95 0.12 1.02 ' +
	'C-0.5 1.09 -0.92 0.66 -0.88 0.08 C-0.84 -0.48 -0.36 -0.76 0.08 -0.8 ' +
	'C0.36 -0.82 0.56 -0.84 0.56 -1 Z';

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Paisley tekstil: tetes air berujung bengkok bertabur miring di kisi
 * bergeser, arah kaitnya bercermin berselang-seling. Tiap motif
 * bertingkat — badan berwarna, boteh latar di dalamnya, inti warna
 * lain, titik di perutnya — dan titik kecil mengisi celah antar motif,
 * jadi detailnya tetap terbaca pada ukuran kecil.
 */
const paisley: PatternModule = {
	id: 'paisley',
	name: 'Paisley',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Motif lebih sedikit dan lebih besar di thumbnail supaya kait
	// ujung dan tingkat di dalamnya terbaca.
	thumbParams: { density: 3, size: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Number(params.size);
		const angle = Number(params.angle);

		// Sel dari sisi terpendek, dibatasi luas kanvas supaya jumlah
		// motif (4–5 elemen tiap motif) tetap jauh di bawah batas pada
		// rasio ekstrem sekalipun.
		const cell = Math.max(Math.min(width, height) / density, Math.sqrt((width * height) / 240));
		const cols = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / cell) + 1;

		// Seed: rotasi peran warna dan arah cermin baris pertama.
		const offset = Math.floor(rng() * COLORS);
		const mirrorFirst = rng() < 0.5 ? 1 : -1;

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			// Baris berselang-seling digeser setengah sel, seperti taburan
			// pada kain, bukan kisi lurus.
			const shift = row % 2 === 0 ? 0 : cell / 2;
			for (let col = 0; col < cols; col++) {
				// Seed per motif: geser halus, skala, dan kemiringan di
				// sekitar sudut dasar, supaya taburannya terasa ditabur
				// tangan, bukan dicetak kaku.
				const cx = (col - 0.5) * cell + shift + lerp(-0.09, 0.09, rng()) * cell;
				const cy = (row - 0.5) * cell + lerp(-0.09, 0.09, rng()) * cell;
				const scale = cell * 0.42 * size * lerp(0.86, 1.08, rng());
				const tilt = angle + lerp(-13, 13, rng());
				const flip = ((row + col) % 2 === 0 ? 1 : -1) * mirrorFirst;
				const idx = (row * 2 + col + offset) % COLORS;
				const at = (k: number) =>
					`translate(${num(cx)} ${num(cy)}) rotate(${num(tilt)}) ` +
					`scale(${num(flip * scale * k)} ${num(scale * k)})`;

				out += el('path', { d: BOTEH, fill: colors[idx], transform: at(1) });
				out += el('path', { d: BOTEH, fill: background, transform: at(0.66) });
				out += el('path', {
					d: BOTEH,
					fill: colors[(idx + 2) % COLORS],
					transform: at(0.4)
				});
				// Titik di perut inti, penanda tengah motif.
				out += el('circle', {
					cx: 0,
					cy: 0.2,
					r: 0.09,
					fill: background,
					transform: at(1)
				});
				// Titik pengisi di celah sudut sel.
				out += el('circle', {
					cx: cx + cell / 2,
					cy: cy + cell / 2,
					r: Math.max(0.8, cell * 0.04 * size),
					fill: colors[(idx + 3) % COLORS]
				});
			}
		}
		return out;
	}
};

export default paisley;
