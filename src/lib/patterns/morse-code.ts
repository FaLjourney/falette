import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 18, step: 1, default: 11 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.35, max: 1.1, step: 0.05, default: 0.7 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.5, max: 0.98, step: 0.02, default: 0.8 };

const COLORS = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const MORSE: Record<string, string> = {
	A: '.-',
	B: '-...',
	C: '-.-.',
	D: '-..',
	E: '.',
	F: '..-.',
	G: '--.',
	H: '....',
	I: '..',
	J: '.---',
	K: '-.-',
	L: '.-..',
	M: '--',
	N: '-.',
	O: '---',
	P: '.--.',
	Q: '--.-',
	R: '.-.',
	S: '...',
	T: '-',
	U: '..-',
	V: '...-',
	W: '.--',
	X: '-..-',
	Y: '-.--',
	Z: '--..'
};

/** Kata yang disembunyikan seed; satu kata diulang di semua baris. */
const WORDS = [
	'VALCHORA',
	'SIGNAL',
	'CIPHER',
	'ORBIT',
	'PULSE',
	'ECHO',
	'STATIC',
	'VELVET',
	'HARBOR',
	'MELODY',
	'SOLAR',
	'LUNAR',
	'RIVER',
	'NIGHT',
	'WAVE',
	'LIGHT'
];

/** Lebar satu pengulangan kata dalam satuan unit, termasuk jeda antar kata. */
function wordUnits(word: string): number {
	let units = 2;
	for (const letter of word) {
		for (const symbol of MORSE[letter]) units += (symbol === '-' ? 3 : 1) + 1;
		units += 1;
	}
	return units;
}

/** Rows of Morse dots and dashes repeating one hidden word chosen by the seed. */
const morseCode: PatternModule = {
	id: 'morse-code',
	name: 'Morse Code',
	category: 'retro-digital',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Baris lebih sedikit dan tanda lebih tebal supaya titik-garis terbaca kecil.
	thumbParams: { density: 7, thickness: 0.95, spread: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		// Seed: kata tersembunyi, rotasi warna, dan geseran fase antar baris.
		const word = WORDS[Math.floor(rng() * WORDS.length)];
		const colorOffset = Math.floor(rng() * COLORS);
		const phase = rng();
		const rowShift = 2 + Math.floor(rng() * 4);
		// Jumlah baris mengikuti rasio layar supaya jarak baris mirip di
		// potret maupun lanskap; density tetap mengendalikan kerapatannya.
		const rows = Math.max(3, Math.round(density * clamp(height / width, 0.6, 1.8)));
		const pitch = (height * spread) / rows;
		const top = (height - pitch * rows) / 2;
		// Unit dibatasi lebar/170 supaya baris ultra-lebar tidak meledakkan
		// jumlah elemen; pada rasio wajar unit mengikuti sisi terpendek.
		const unit = Math.max(Math.min(width, height) / (density * 3.2), width / 170);
		const bar = unit * thickness;
		const period = wordUnits(word) * unit;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			const cy = top + pitch * (row + 0.5);
			// Baris tepi memudar, tengah paling pekat: pita sinyalnya bernafas.
			const envelope = 0.45 + 0.55 * Math.sin((Math.PI * (row + 0.5)) / rows);
			const trackFill = colors[(row + colorOffset) % COLORS];
			out += el('rect', {
				x: 0,
				y: cy - Math.max(1, unit * 0.07) / 2,
				width,
				height: Math.max(1, unit * 0.07),
				fill: trackFill,
				'fill-opacity': 0.14 * envelope
			});
			// Tiap baris mulai lebih jauh di dalam kata, jadi pengulangannya
			// mengalir diagonal, bukan menumpuk sebagai garis lurus.
			let x = -(((phase * period + row * rowShift * unit) % period) + unit);
			let wordIndex = 0;
			let guard = 0;
			while (x < width && guard++ < 400) {
				const fill = colors[(row + wordIndex + colorOffset) % COLORS];
				for (const letter of word) {
					for (const symbol of MORSE[letter]) {
						const symbolUnits = symbol === '-' ? 3 : 1;
						if (x + symbolUnits * unit > 0) {
							out +=
								symbol === '-'
									? el('rect', {
											x,
											y: cy - bar / 2,
											width: symbolUnits * unit,
											height: bar,
											rx: bar / 2,
											fill,
											'fill-opacity': envelope
										})
									: el('circle', {
											cx: x + unit / 2,
											cy,
											r: bar / 2,
											fill,
											'fill-opacity': envelope
										});
						}
						x += (symbolUnits + 1) * unit;
					}
					x += unit;
				}
				x += 2 * unit;
				wordIndex++;
			}
		}
		return out;
	}
};

export default morseCode;
