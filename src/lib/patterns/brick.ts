import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const STRETCH: NumberParamDef = { type: 'number', min: 1.2, max: 3.2, step: 0.1, default: 2.1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const MAX_BRICKS = 2800;

/** Courses of bricks or stones, varied in length and colour, mortar showing through. */
const brick: PatternModule = {
	id: 'brick',
	name: 'Brick',
	category: 'tiles-textiles',
	params: { density: DENSITY, stretch: STRETCH, spread: SPREAD },
	// Bata lebih besar di thumbnail supaya susunannya terbaca.
	thumbParams: { density: 5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const stretch = Number(params.stretch);
		const spread = Number(params.spread);
		// Tinggi baris nominal dari sisi terpendek, supaya bata sama besar
		// di potret maupun lanskap; jumlah baris mengikuti tinggi kanvas.
		let rows = Math.max(2, Math.round((height / Math.min(width, height)) * density));
		// Kanvas sangat memanjang: kurangi baris agar elemen tetap terbatas.
		// Faktor 0,36 = bata terpendek (spread maks) pada baris terendah.
		const estCols = width / (0.36 * stretch * (height / rows));
		if (rows * estCols > MAX_BRICKS)
			rows = Math.max(2, Math.floor(rows / Math.sqrt((rows * estCols) / MAX_BRICKS)));
		// Seed: tinggi tiap baris sedikit bervariasi (batu), dinormalkan pas setinggi kanvas.
		const weights = Array.from({ length: rows }, () => 1 + (rng() * 2 - 1) * spread * 0.18);
		const totalWeight = weights.reduce((sum, w) => sum + w, 0);
		let out = el('rect', { width, height, fill: background });
		let y = 0;
		for (let row = 0; row < rows; row++) {
			const rowH = (height * weights[row]) / totalWeight;
			const brickW = rowH * stretch;
			const gap = Math.max(1, rowH * 0.09);
			// Baris ganjil mulai dengan bata potongan, sambungan tidak segaris.
			let x = 0;
			let first = true;
			let prevColor = -1;
			while (x < width) {
				// Seed: panjang tiap bata bervariasi di sekitar brickW.
				let len = brickW * (1 + (rng() * 2 - 1) * spread * 0.55);
				if (first && row % 2 === 1) len *= 0.55;
				first = false;
				len = Math.max(brickW * 0.4, len);
				if (width - x - len < brickW * 0.55) len = width - x;
				// Seed: warna bata, tidak sama dengan tetangga kirinya.
				let color = Math.floor(rng() * COLORS);
				if (color === prevColor) color = (color + 1 + Math.floor(rng() * (COLORS - 1))) % COLORS;
				prevColor = color;
				out += el('rect', {
					x: x + gap / 2,
					y: y + gap / 2,
					width: Math.max(1, len - gap),
					height: Math.max(1, rowH - gap),
					rx: gap * 0.7,
					fill: colors[color]
				});
				x += len;
			}
			y += rowH;
		}
		return out;
	}
};

export default brick;
