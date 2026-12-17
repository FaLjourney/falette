import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 28, max: 80, step: 1, default: 48 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 0.8, max: 4, step: 0.2, default: 2 };
const CURVE: NumberParamDef = { type: 'number', min: 0.4, max: 2.4, step: 0.1, default: 1.1 };

const COLORS = 5;
// Ramp terang ke gelap. Tanpa &, <, > supaya aman sebagai teks anak <text>
// (el() hanya meng-escape atribut, bukan isi elemen).
const RAMP = ' .:-=+*#%@';
// Kemajuan glif monospace lazimnya 0,6em; sel selebar itu dan setinggi
// satu em memberi proporsi sel ASCII yang biasa.
const ADVANCE = 0.6;
// Anggaran glif: grid tidak pernah melewati ini, seberapa pun rapat
// density atau ekstrem rasio kanvasnya.
const MAX_GLYPHS = 3500;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Karakter teks monospace disusun membentuk gradasi terang-gelap: medan
 * tonal lembut dari seed dipetakan ke ramp karakter, daerah terang
 * kosong atau bertitik, daerah gelap padat oleh # dan @. Warna mengikuti
 * pita tonal yang sama, seperti terminal berwarna.
 */
const ascii: PatternModule = {
	id: 'ascii',
	name: 'ASCII',
	category: 'retro-digital',
	params: { density: DENSITY, frequency: FREQUENCY, curve: CURVE },
	// Di thumbnail karakter harus tetap terbaca sebagai karakter.
	thumbParams: { density: 30, frequency: 1.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const frequency = Number(params.frequency);
		const curve = Number(params.curve);
		// Kolom dibatasi anggaran glif: total kira-kira
		// ADVANCE * cols^2 * height / width, jadi selesaikan untuk cols.
		const maxCols = Math.floor(Math.sqrt((MAX_GLYPHS * width) / (ADVANCE * height)));
		const cols = Math.max(4, Math.min(Number(params.density), maxCols));
		const cellW = width / cols;
		const fontSize = cellW / ADVANCE;
		const rows = Math.min(Math.ceil(height / fontSize), Math.floor(MAX_GLYPHS / cols));
		const diag = Math.hypot(width, height);
		// Seed: tiga gumpalan tonal (dua terang, satu lembah), arah gradien
		// dasar, fase gelombang, dan geseran urutan warna. Urutan rng tetap
		// apa pun parameternya, jadi mengubah parameter tidak mengacak medan.
		const blobs = [0, 1, 2].map((i) => ({
			x: width * lerp(0.12, 0.88, rng()),
			y: height * lerp(0.1, 0.9, rng()),
			sigma: (diag * lerp(0.16, 0.32, rng())) / Math.sqrt(frequency),
			weight: (i === 2 ? -1 : 1) * lerp(0.55, 1, rng())
		}));
		const dir = rng() * Math.PI * 2;
		const phase = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		// Medan nilai di pusat tiap sel, lalu dinormalisasi ke rentang penuh
		// supaya setiap seed memakai seluruh ramp dari spasi sampai @.
		const values: number[] = [];
		let lo = Infinity;
		let hi = -Infinity;
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const x = (col + 0.5) * cellW;
				const y = (row + 0.5) * fontSize;
				let value =
					0.35 *
					(0.5 + ((x - width / 2) * Math.cos(dir) + (y - height / 2) * Math.sin(dir)) / diag);
				for (const blob of blobs) {
					const d2 = (x - blob.x) ** 2 + (y - blob.y) ** 2;
					value += blob.weight * Math.exp(-d2 / (2 * blob.sigma ** 2));
				}
				const u = x / width;
				const v = y / height;
				value += 0.16 * Math.sin(2 * Math.PI * frequency * (0.7 * u + 0.3 * v) + phase);
				value += 0.11 * Math.cos(2 * Math.PI * frequency * 0.83 * (v - 0.4 * u) + phase * 1.7);
				values.push(value);
				if (value < lo) lo = value;
				if (value > hi) hi = value;
			}
		}
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			// Satu <text> per rentetan sewarna dalam baris; textLength
			// memaksa rentetan tepat selebar selnya di font monospace apa pun,
			// dan xml:space menjaga spasi ramp tidak diciutkan perender.
			let run = '';
			let runStart = 0;
			let runBand = -1;
			const flush = () => {
				if (run.trim() === '') return;
				out += el(
					'text',
					{
						x: runStart * cellW,
						y: (row + 0.82) * fontSize,
						'font-family': 'ui-monospace, Menlo, Consolas, monospace',
						'font-size': fontSize,
						fill: colors[(runBand + colorOffset) % COLORS],
						textLength: run.length * cellW,
						lengthAdjust: 'spacingAndGlyphs',
						'xml:space': 'preserve'
					},
					run
				);
			};
			for (let col = 0; col < cols; col++) {
				const tone = Math.pow((values[row * cols + col] - lo) / (hi - lo), curve);
				const band = Math.min(COLORS - 1, Math.floor(tone * COLORS));
				if (band !== runBand) {
					flush();
					run = '';
					runStart = col;
					runBand = band;
				}
				run += RAMP[Math.min(RAMP.length - 1, Math.floor(tone * RAMP.length))];
			}
			flush();
		}
		return out;
	}
};

export default ascii;
