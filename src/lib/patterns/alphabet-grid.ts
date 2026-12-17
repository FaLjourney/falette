import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.35, max: 0.95, step: 0.05, default: 0.62 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Anggaran sel: tiap sel paling banyak rect isian + huruf + nomor kecil,
// jadi total elemen tetap jauh di bawah 3000 pada rasio kanvas apa pun.
const MAX_CELLS = 650;
const FONT = 'ui-monospace, Menlo, Consolas, monospace';

/**
 * Lembar uji huruf: grid spesimen A–Z lalu a–z berulang, tiap sel
 * bernomor kecil di pojok seperti lembar proof. Sebagian sel terisi
 * warna penuh dengan huruf warna latar, sisanya huruf berwarna di atas
 * latar; seberapa jauh isian menyebar diatur spread.
 */
const alphabetGrid: PatternModule = {
	id: 'alphabet-grid',
	name: 'Alphabet Grid',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Di thumbnail kolom lebih sedikit dan huruf lebih besar supaya
	// grid hurufnya tetap terbaca sebagai huruf.
	thumbParams: { density: 5, size: 0.72 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		// Spread 1 pun menyisakan seperempat sel kosong, supaya lembarnya
		// tidak berubah jadi blok warna penuh.
		const fillRate = Number(params.spread) * 0.75;
		let cols = Math.round(Number(params.density));
		let cell = width / cols;
		let rows = Math.ceil(height / cell);
		if (cols * rows > MAX_CELLS) {
			// Rasio ekstrem: sel diperbesar sampai anggaran sel terpenuhi,
			// grid tetap menutupi seluruh kanvas.
			cell = Math.sqrt((width * height) / MAX_CELLS);
			cols = Math.ceil(width / cell);
			rows = Math.ceil(height / cell);
		}
		// Seed: huruf awal urutan dan geseran urutan warna.
		const start = Math.floor(rng() * LETTERS.length);
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		// Garis grid lembar proof dalam satu path, di bawah isian sel.
		let grid = '';
		for (let col = 1; col < cols; col++) grid += `M${num(col * cell)} 0V${num(height)}`;
		for (let row = 1; row < rows; row++) grid += `M0 ${num(row * cell)}H${num(width)}`;
		out += el('path', {
			d: grid,
			stroke: colors[colorOffset],
			'stroke-width': Math.max(1, cell * 0.012),
			'stroke-opacity': 0.22,
			fill: 'none'
		});
		const fontSize = cell * size;
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const i = row * cols + col;
				const x = col * cell;
				const y = row * cell;
				// Tiga undian per sel selalu diambil, apa pun hasilnya,
				// supaya mengubah spread tidak mengacak sel lain.
				const filled = rng() < fillRate;
				const bold = rng() < 0.35;
				const faint = rng() < 0.18;
				const seq = start + i;
				const letter = LETTERS[seq % LETTERS.length];
				// Satu putaran huruf besar, putaran berikutnya huruf kecil,
				// seperti spesimen Aa Bb Cc.
				const glyph = Math.floor(seq / LETTERS.length) % 2 === 0 ? letter : letter.toLowerCase();
				const color = colors[(i + colorOffset) % COLORS];
				if (filled) {
					out += el('rect', { x, y, width: cell, height: cell, fill: color });
				} else {
					// Nomor urut huruf di pojok sel kosong, ala lembar proof.
					out += el(
						'text',
						{
							x: x + cell * 0.08,
							y: y + cell * 0.2,
							'font-family': FONT,
							'font-size': cell * 0.13,
							fill: color,
							'fill-opacity': 0.5
						},
						String((seq % LETTERS.length) + 1).padStart(2, '0')
					);
				}
				out += el(
					'text',
					{
						x: x + cell / 2,
						y: y + cell / 2 + fontSize * 0.35,
						'font-family': FONT,
						'font-size': fontSize,
						'font-weight': bold || filled ? 700 : 400,
						'text-anchor': 'middle',
						fill: filled ? background : color,
						'fill-opacity': !filled && faint ? 0.45 : 1
					},
					glyph
				);
			}
		}
		return out;
	}
};

export default alphabetGrid;
