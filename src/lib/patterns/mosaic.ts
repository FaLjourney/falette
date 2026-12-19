import { createNoise2D, fbm2D } from '../engine/noise';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

/** Coarse colour squares like oversized pixels or mosaic tiles. */
const mosaic: PatternModule = {
	id: 'mosaic',
	name: 'Mosaic',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Ubin lebih besar di thumbnail supaya bidang warnanya terbaca.
	thumbParams: { density: 6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const fill = Number(params.size);
		const spread = Number(params.spread);
		// Ubin persegi diukur dari sisi terpendek, jadi ukurannya sama
		// di potret maupun lanskap.
		let tile = Math.min(width, height) / density;
		let cols = Math.ceil(width / tile);
		let rows = Math.ceil(height / tile);
		// Jaga jumlah elemen pada rasio ekstrem tanpa mengubah skala normal.
		if (cols * rows > 2500) {
			tile *= Math.sqrt((cols * rows) / 2500);
			cols = Math.ceil(width / tile);
			rows = Math.ceil(height / tile);
		}
		// Seed: medan kasar; warna ubin mengikuti bidangnya, bukan acak per
		// ubin, supaya mosaiknya berkelompok dan tetap tenang. Gradient noise
		// nol di titik kisi dan puncaknya di tengah sel, jadi selnya dibuat
		// lebih lebar dari kisi nilai lama (frekuensi 0,45) supaya ukuran
		// kelompok warnanya sama. Amplitudo 0,75 menyamakan sebaran fbm
		// [-1, 1] dengan medan [0, 1] lama, jadi jitter spread sama kuatnya.
		const spacing = Math.max(1.5, density / 3) / 0.45;
		const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
		const values: number[] = [];
		let min = Infinity;
		let max = -Infinity;
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const field = 0.5 + 0.75 * fbm2D(noise, (col + 0.5) / spacing, (row + 0.5) / spacing, 2);
				// Spread mengacak tiap ubin menjauhi bidang warnanya.
				const value = field + (rng() - 0.5) * spread * 0.9;
				values.push(value);
				if (value < min) min = value;
				if (value > max) max = value;
			}
		}
		const range = max - min || 1;
		// Grid dipusatkan; kelebihan ubin di tepi terpotong kanvas.
		const offsetX = (width - cols * tile) / 2;
		const offsetY = (height - rows * tile) / 2;
		const inset = (tile * (1 - fill)) / 2;
		const side = tile * fill;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const t = (values[row * cols + col] - min) / range;
				const band = Math.min(COLORS - 1, Math.floor(t * COLORS));
				out += el('rect', {
					x: offsetX + col * tile + inset,
					y: offsetY + row * tile + inset,
					width: side,
					height: side,
					fill: colors[band]
				});
			}
		}
		return out;
	}
};

export default mosaic;
