import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 14, max: 44, step: 2, default: 28 };
const SIZE: NumberParamDef = { type: 'number', min: 0.8, max: 1.6, step: 0.05, default: 1.2 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Tanpa &, <, >: isi <text> tidak di-escape oleh el(). Latin+simbol aman
// di monospace generik mana pun, katakana berisiko jadi kotak kosong.
const CHARSET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ#$%*+=/\\|!?;:~^';
// Pagar jumlah karakter berapa pun rasio kanvasnya (ukuran kustom ekstrem).
const MAX_CHARS = 3600;

/** Columns of falling characters with fading trails (catalog retro-digital). */
const digitalRain: PatternModule = {
	id: 'digital-rain',
	name: 'Digital Rain',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, stretch: STRETCH },
	// Kolom sedikit dan glyph besar di thumbnail supaya hujannya terbaca.
	thumbParams: { density: 16, size: 1.35, stretch: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Math.round(Number(params.density));
		const size = Number(params.size);
		const stretch = Number(params.stretch);
		const cellW = width / cols;
		// Jarak baris mengikuti lebar kolom; hanya direnggangkan bila rasio
		// kanvas ekstrem akan menembus pagar karakter.
		const rowH = Math.max(cellW * 1.15, height / Math.floor(MAX_CHARS / cols));
		const rows = Math.ceil(height / rowH);
		const fontSize = cellW * size;
		// Jejak memanjang dan celah antar aliran menyusut mengikuti stretch.
		const trailBase = rows * (0.12 + 0.55 * stretch);
		const gapBase = rows * (0.45 - 0.35 * stretch);
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		for (let col = 0; col < cols; col++) {
			const x = (col + 0.5) * cellW;
			const color = colors[(col + colorOffset) % COLORS];
			// Dua kedalaman: kolom belakang lebih kecil dan redup.
			const back = rng() < 0.35;
			const scale = back ? 0.45 : 1;
			const colFont = fontSize * (back ? 0.78 : 1);
			let tspans = '';
			// Aliran pertama mulai di atas kanvas supaya kepala kolom
			// tersebar, bukan segaris di tepi atas.
			let cursor = -Math.floor(rng() * Math.max(2, rows * 0.3));
			while (cursor < rows) {
				const trail = Math.max(Math.min(3, rows), Math.round(trailBase * (0.6 + rng() * 0.8)));
				const head = cursor + trail - 1;
				for (let row = Math.max(0, cursor); row <= Math.min(rows - 1, head); row++) {
					const t = trail <= 1 ? 1 : (row - cursor) / (trail - 1);
					const isHead = row === head;
					let opacity = scale * (0.08 + 0.92 * Math.pow(t, 1.6));
					// Kilau sesekali di tengah jejak.
					if (!isHead && rng() < 0.03) opacity = Math.min(1, opacity + 0.45 * scale);
					const ch = CHARSET[Math.floor(rng() * CHARSET.length)];
					const attrs: Record<string, number | string> = {
						x,
						y: (row + 0.5) * rowH + colFont * 0.35,
						opacity
					};
					if (isHead) {
						attrs['font-weight'] = 700;
						attrs['font-size'] = colFont * 1.12;
					}
					tspans += el('tspan', attrs, ch);
				}
				const gap = Math.max(1, Math.round(gapBase * (0.5 + rng())));
				cursor = head + 1 + gap;
			}
			if (tspans !== '') {
				out += el(
					'text',
					{
						x,
						'font-family': 'monospace',
						'font-size': colFont,
						'text-anchor': 'middle',
						fill: color
					},
					tspans
				);
			}
		}
		return out;
	}
};

export default digitalRain;
