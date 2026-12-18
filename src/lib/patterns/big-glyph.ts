import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.8, max: 2.2, step: 0.05, default: 1.4 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const ANGLE: NumberParamDef = { type: 'number', min: -24, max: 24, step: 1, default: -6 };

const COLORS = 3;
// Glif berkarakter kuat saja: tanpa I/l/1 yang kurus dan tanpa &, <, >
// yang tidak aman sebagai isi <text> (el() hanya meng-escape atribut).
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz023456789?!@#%*§¶';
// Keluarga generik saja, jadi ekspor SVG/PNG tidak bergantung font web
// atau font bernama yang mungkin tidak ada di mesin pembuka.
const FONTS = [
	{ family: 'serif', weight: 700 },
	{ family: 'sans-serif', weight: 800 },
	{ family: 'monospace', weight: 700 }
] as const;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Satu huruf atau tanda baca raksasa dari seed, digeser ke arah sudut
 * sampai terpotong tepi kanvas, sisanya ruang kosong yang tenang. Dua
 * gema tipis sewarna lain tertinggal di belakangnya ke arah tengah,
 * seperti cetakan yang bergeser sedikit.
 */
const bigGlyph: PatternModule = {
	id: 'big-glyph',
	name: 'Big Glyph',
	category: 'retro-digital',
	params: { size: SIZE, drift: DRIFT, angle: ANGLE },
	// Di thumbnail glif jangan terlalu terpotong supaya tetap terbaca.
	thumbParams: { size: 1.6, drift: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const drift = Number(params.drift);
		const angle = Number(params.angle);
		const unit = Math.min(width, height);
		const fontSize = size * unit;
		// Seed: glif, sudut tujuan, arah geser, gaya huruf, urutan warna.
		// Urutan rng tetap apa pun parameternya, jadi mengubah parameter
		// tidak mengganti hurufnya.
		const glyph = GLYPHS[Math.floor(rng() * GLYPHS.length)];
		const signX = rng() < 0.5 ? -1 : 1;
		const signY = rng() < 0.5 ? -1 : 1;
		// Arah diagonal 25–65° dari horizontal: kedua komponen cukup besar
		// sehingga glif selalu terpotong minimal satu tepi pada bawaan,
		// di potret maupun lanskap, tanpa terdorong keluar seluruhnya.
		const theta = (lerp(25, 65, rng()) * Math.PI) / 180;
		const font = FONTS[Math.floor(rng() * FONTS.length)];
		const italic = rng() < 0.3;
		const colorOffset = Math.floor(rng() * COLORS);
		// Geseran tumbuh bersama drift dan ukuran glif, jadi glif kecil
		// tetap di dekat tengah dan glif raksasa makin berani keluar tepi.
		const reach = drift * (0.35 * unit + 0.25 * fontSize);
		const dirX = signX * Math.cos(theta);
		const dirY = signY * Math.sin(theta);
		const cx = width / 2 + dirX * reach;
		const cy = height / 2 + dirY * reach;

		const text = (x: number, y: number, fill: string, opacity?: number) =>
			el(
				'text',
				{
					x,
					// Baseline turun ~sepertiga em agar glif terpusat di titiknya
					// tanpa bergantung dominant-baseline.
					y: y + fontSize * 0.35,
					'font-family': font.family,
					'font-size': fontSize,
					'font-weight': font.weight,
					'text-anchor': 'middle',
					fill,
					...(opacity === undefined ? {} : { 'fill-opacity': opacity }),
					// Skew harus berpusat di glif ini sendiri (x, y): skewX polos
					// berputar pada titik asal kanvas, jadi glif bergeser sejauh
					// tan(10°) × y — di kanvas potret ratusan piksel ke kiri,
					// sampai anchor keluar tepi dan hurufnya hilang terpotong.
					transform: `rotate(${num(angle)} ${num(cx)} ${num(cy)})${
						italic
							? ` translate(${num(x)} ${num(y)}) skewX(-10) translate(${num(-x)} ${num(-y)})`
							: ''
					}`
				},
				glyph
			);

		let out = el('rect', { width, height, fill: background });
		// Gema digambar dulu, tertinggal berlawanan arah geseran; yang
		// terjauh paling pucat, glif utama solid di atasnya.
		for (const [step, opacity] of [
			[2, 0.15],
			[1, 0.3]
		] as const) {
			const back = step * fontSize * 0.018;
			out += text(
				cx - dirX * back,
				cy - dirY * back,
				colors[(colorOffset + step) % COLORS],
				opacity
			);
		}
		out += text(cx, cy, colors[colorOffset]);
		return out;
	}
};

export default bigGlyph;
