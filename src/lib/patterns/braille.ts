import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 7, max: 16, step: 1, default: 11 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.35, step: 0.05, default: 0.95 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.85, max: 1.6, step: 0.05, default: 1.15 };

const COLORS = 4;
// Anggaran sel: titik aktif tetap <circle> (paling banyak 5 per sel),
// sedangkan titik nonaktif, bayangan, dan kilau digabung menjadi path
// per warna. Jadi 560 sel selalu di bawah 3000 elemen, dan kerapatan
// maksimum di rasio perangkat mana pun tidak lagi terpotong anggaran.
const MAX_CELLS = 560;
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

/** Baris teks braille timbul: kata-kata tersembunyi dari seed, tiap baris penuh sampai tepi, titik aktif menonjol. */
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
		// Rasio ekstrem: grid diperbesar selnya (jumlahnya dikurangi merata
		// dua sumbu) sampai muat anggaran elemen, bukan dipotong meninggalkan
		// bidang kosong. Gugus titik ikut mengecil sebanding akar skala itu,
		// supaya kerapatan tetap mengubah keluaran walau jumlah sel mentok.
		let capScale = 1;
		if (cols * rows > MAX_CELLS) {
			const scale = Math.sqrt((cols * rows) / MAX_CELLS);
			capScale = 1 / Math.sqrt(scale);
			cols = Math.max(2, Math.floor(cols / scale));
			rows = Math.max(1, Math.floor(rows / scale));
		}
		const pitchX = width / cols;
		const pitchY = height / rows;
		// Jarak titik dalam sel paling besar 0,42 pitch sel (spread minimum),
		// turun ke 0,30 di spread maksimum. Dengan begitu jarak antar-sel
		// (pitch dikurangi jarak dalam sel) selalu lebih lebar daripada jarak
		// dalam sel, jadi pengelompokan 2x3 terbaca di seluruh rentang spread
		// dan titik tepi tidak terkliping keluar kanvas.
		const spreadT = (spread - SPREAD.min) / (SPREAD.max - SPREAD.min);
		const dotPitch = Math.min(pitchX, pitchY / lineFactor) * (0.42 - 0.12 * spreadT) * capScale;
		const radius = dotPitch * 0.36 * size;

		// Satu cakram sebagai dua busur path, untuk lapisan yang digabung.
		const disc = (x: number, y: number, r: number) =>
			`M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`;
		const inactive = Array.from({ length: COLORS }, () => '');
		let shadow = '';
		let highlight = '';
		let active = '';

		let wordIndex = 0;
		for (let row = 0; row < rows; row++) {
			const cy = (row + 0.5) * pitchY;
			let col = 0;
			// Tiap baris diisi kata utuh sampai kolom terakhir: kata penutup
			// dipanjangkan secukupnya mengisi sisa baris, jadi tepi kanan
			// tidak pernah kosong seperti teks yang membungkus biasa.
			while (col < cols) {
				const remaining = cols - col;
				const color = (wordIndex++ + colorOffset) % COLORS;
				const drawn = 2 + Math.floor(rng() * 6);
				const length = drawn >= remaining - 2 ? remaining : drawn;
				for (let i = 0; i < length; i++, col++) {
					const letter = FREQUENCY[Math.floor(rng() ** 1.4 * FREQUENCY.length)];
					let mask = 0;
					for (const digit of LETTERS[letter]) mask |= 1 << (Number(digit) - 1);
					const cx = (col + 0.5) * pitchX;
					const dot = (index: number) => ({
						x: cx + (index < 3 ? -0.5 : 0.5) * dotPitch,
						y: cy + ((index % 3) - 1) * dotPitch
					});
					// Titik nonaktif: bekas lubang samar, supaya kisi 2x3 tetap terbaca.
					for (let d = 0; d < 6; d++) {
						if (mask & (1 << d)) continue;
						const p = dot(d);
						inactive[color] += disc(p.x, p.y, radius * 0.5);
					}
					// Bayangan halus kanan-bawah, lalu titiknya, lalu kilau kiri-atas:
					// tiga lapis itu yang membuat titik aktif terasa timbul.
					for (let d = 0; d < 6; d++) {
						if (!(mask & (1 << d))) continue;
						const p = dot(d);
						shadow += disc(p.x + radius * 0.34, p.y + radius * 0.4, radius);
						active += el('circle', { cx: p.x, cy: p.y, r: radius, fill: colors[color] });
						highlight += disc(p.x - radius * 0.32, p.y - radius * 0.36, radius * 0.28);
					}
				}
				col++; // spasi antar kata; di akhir baris col melewati cols dan loop berhenti
			}
		}

		let out = el('rect', { width, height, fill: background });
		for (let color = 0; color < COLORS; color++) {
			if (inactive[color]) {
				out += el('path', { d: inactive[color], fill: colors[color], 'fill-opacity': 0.13 });
			}
		}
		out += el('path', { d: shadow, fill: '#000000', 'fill-opacity': 0.16 });
		out += active;
		out += el('path', { d: highlight, fill: '#ffffff', 'fill-opacity': 0.38 });
		return out;
	}
};

export default braille;
