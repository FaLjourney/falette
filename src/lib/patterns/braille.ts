import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 7, max: 16, step: 1, default: 11 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.35, step: 0.05, default: 0.95 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.85, max: 1.6, step: 0.05, default: 1.15 };

const COLORS = 4;
// Sel terbanyak: tiap sel paling ramai 5 titik aktif (bayangan + titik +
// kilau) dan 1 titik nonaktif, jadi 170 sel selalu di bawah 3000 elemen.
const MAX_CELLS = 170;
// Huruf braille a–z sebagai nomor titik: 1–3 kolom kiri atas–bawah,
// 4–6 kolom kanan atas–bawah.
const LETTERS: Record<string, string> = {
	a: '1',
	b: '12',
	c: '14',
	d: '145',
	e: '15',
	f: '124',
	g: '1245',
	h: '125',
	i: '24',
	j: '245',
	k: '13',
	l: '123',
	m: '134',
	n: '1345',
	o: '135',
	p: '1234',
	q: '12345',
	r: '1235',
	s: '234',
	t: '2345',
	u: '136',
	v: '1236',
	w: '2456',
	x: '1346',
	y: '13456',
	z: '1356'
};
// Urutan frekuensi huruf, supaya teks tersembunyinya terasa seperti bahasa.
const FREQUENCY = 'etaoinshrdlcumwfgypbvkjxqz';

interface Cell {
	mask: number;
	color: number;
}

/** Baris teks braille timbul: kata-kata tersembunyi dari seed, titik aktif menonjol. */
const braille: PatternModule = {
	id: 'braille',
	name: 'Braille',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Sel lebih besar dan renggang di thumbnail supaya pola titiknya terbaca.
	thumbParams: { density: 7, size: 1.1, spread: 1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Seed: warna kata pertama; kata berikutnya bergeser satu warna.
		const colorOffset = Math.floor(rng() * COLORS);
		// Density = jumlah sel melintasi sisi terpendek, jadi skala titik sama
		// di wallpaper potret maupun lanskap. Spread merenggangkan jarak baris
		// sekaligus mengecilkan gugus titik di dalam selnya.
		const lineFactor = 1.25 + 0.45 * spread;
		let cols = Math.max(2, Math.round((width * density) / unit));
		let rows = Math.max(1, Math.ceil(height / ((width / cols) * lineFactor)));
		// Rasio ekstrem: sel diperbesar (jumlahnya dikurangi) sampai muat
		// anggaran elemen, bukan dipotong meninggalkan bidang kosong.
		while (cols * rows > MAX_CELLS) {
			if (rows >= cols && rows > 1) rows--;
			else if (cols > 2) cols--;
			else rows--;
		}
		const pitchX = width / cols;
		const pitchY = height / rows;
		const dotPitch = Math.min(pitchX, pitchY / lineFactor) * (0.55 / spread);
		const radius = dotPitch * 0.3 * size;

		let wordIndex = 0;
		let pending: Cell[] = [];
		const nextWord = (): Cell[] => {
			const color = (wordIndex++ + colorOffset) % COLORS;
			const length = 2 + Math.floor(rng() * 6);
			const word: Cell[] = [];
			for (let i = 0; i < length; i++) {
				const letter = FREQUENCY[Math.floor(rng() ** 1.4 * FREQUENCY.length)];
				let mask = 0;
				for (const digit of LETTERS[letter]) mask |= 1 << (Number(digit) - 1);
				word.push({ mask, color });
			}
			word.push({ mask: 0, color }); // spasi antar kata
			return word;
		};

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			let col = 0;
			while (col < cols) {
				if (pending.length === 0) {
					pending = nextWord();
					// Kata yang tak muat di sisa baris pindah utuh ke baris
					// berikutnya, seperti teks yang membungkus.
					if (pending.length - 1 > cols - col && col > 0) break;
				}
				const cell = pending.shift()!;
				if (cell.mask === 0 && col === 0) continue; // spasi di awal baris dibuang
				const cx = (col + 0.5) * pitchX;
				const cy = (row + 0.5) * pitchY;
				col++;
				if (cell.mask === 0) continue;
				const fill = colors[cell.color];
				const dot = (index: number) => ({
					x: cx + (index < 3 ? -0.5 : 0.5) * dotPitch,
					y: cy + ((index % 3) - 1) * dotPitch
				});
				// Titik nonaktif: bekas lubang samar, supaya kisi 2x3 tetap terbaca.
				for (let i = 0; i < 6; i++) {
					if (cell.mask & (1 << i)) continue;
					const p = dot(i);
					out += el('circle', { cx: p.x, cy: p.y, r: radius * 0.5, fill, 'fill-opacity': 0.13 });
				}
				// Bayangan halus kanan-bawah, lalu titiknya, lalu kilau kiri-atas:
				// tiga lapis itu yang membuat titik aktif terasa timbul.
				for (let i = 0; i < 6; i++) {
					if (!(cell.mask & (1 << i))) continue;
					const p = dot(i);
					out += el('circle', {
						cx: p.x + radius * 0.38,
						cy: p.y + radius * 0.45,
						r: radius * 1.02,
						fill: '#000000',
						'fill-opacity': 0.16
					});
				}
				for (let i = 0; i < 6; i++) {
					if (!(cell.mask & (1 << i))) continue;
					const p = dot(i);
					out += el('circle', { cx: p.x, cy: p.y, r: radius, fill });
					out += el('circle', {
						cx: p.x - radius * 0.32,
						cy: p.y - radius * 0.36,
						r: radius * 0.28,
						fill: '#ffffff',
						'fill-opacity': 0.38
					});
				}
			}
		}
		return out;
	}
};

export default braille;
