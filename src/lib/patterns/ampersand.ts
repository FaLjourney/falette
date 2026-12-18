import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 1.5, step: 0.05, default: 0.95 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 40, step: 2, default: 16 };

const COLORS = 5;
const FONT = "Georgia, 'Times New Roman', Times, serif";
// el() hanya meng-escape atribut, bukan isi elemen, jadi & ditulis &amp;.
const GLYPH = '&amp;';
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Tanda & serif berulang seperti kertas kado tipografis: grid bergeser
 * berisi glif solid berbagai ukuran — campuran italic dan tegak, tebal
 * dan tipis, sebagian hanya outline — ditambah & kecil pengisi di sela
 * sel dan glif yang terpotong tepi kanvas. Warna penuh dan rapat,
 * bukan watermark pucat.
 */
const ampersand: PatternModule = {
	id: 'ampersand',
	name: 'Ampersand',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Thumbnail 240×300: jumlah kolom sama dengan wallpaper tinggi bawaan
	// (density 6) dan glif hanya sedikit lebih besar, jadi ritme dan
	// proporsinya mewakili hasil akhir, bukan versi jauh lebih kasar.
	thumbParams: { density: 6, size: 1.05, angle: 16 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const angle = Number(params.angle);
		// Sel dari sisi terpendek supaya skala glif konsisten di potret
		// maupun lanskap; dibatasi anggaran sel agar rasio ekstrem pun
		// jumlah elemennya tetap jauh di bawah 3000.
		const cell = Math.max(
			Math.min(width, height) / Number(params.density),
			Math.sqrt((width * height) / 900)
		);
		const cols = Math.ceil(width / cell);
		const rows = Math.ceil(height / cell);
		const colorOffset = Math.floor(rng() * COLORS);

		const glyph = (x: number, y: number, fontSize: number, spread: number) => {
			// Seed per glif: rotasi, warna, gaya huruf, dan outline sesekali.
			const rotate = (rng() * 2 - 1) * spread;
			const color = colors[(Math.floor(rng() * COLORS) + colorOffset) % COLORS];
			const italic = rng() < 0.45;
			const bold = rng() < 0.4;
			const outline = rng() < 0.15;
			return el(
				'text',
				{
					x,
					// Baseline digeser turun ~sepertiga em agar glif terpusat
					// di selnya tanpa bergantung dominant-baseline.
					y: y + fontSize * 0.35,
					'font-family': FONT,
					'font-size': fontSize,
					'font-weight': bold ? 700 : 400,
					'text-anchor': 'middle',
					fill: outline ? 'none' : color,
					...(outline ? { stroke: color, 'stroke-width': Math.max(1, fontSize * 0.035) } : {}),
					// Rotasi dan skew italic sama-sama berpusat di glif ini
					// (translate–rotate–skew–translate). skewX telanjang
					// berputar di titik asal (0,0), sehingga glif makin ke
					// bawah makin bergeser ke kiri — pada wallpaper tinggi
					// ratusan piksel — dan kuadran kanan-bawah kosong.
					transform: `translate(${num(x)} ${num(y)}) rotate(${num(rotate)})${italic ? ' skewX(-10)' : ''} translate(${num(-x)} ${num(-y)})`
				},
				GLYPH
			);
		};

		let out = el('rect', { width, height, fill: background });
		// Grid diperluas satu sel ke segala arah: glif di tepi terpotong
		// kanvas seperti motif kertas kado, bukan berhenti sebelum tepi.
		for (let row = -1; row <= rows; row++) {
			const stagger = row % 2 === 0 ? 0 : cell / 2;
			for (let col = -1; col <= cols; col++) {
				const cx = (col + 0.5) * cell + stagger + (rng() * 2 - 1) * cell * 0.13;
				const cy = (row + 0.5) * cell + (rng() * 2 - 1) * cell * 0.13;
				// Ukuran bimodal: kebanyakan sedang, sebagian besar menonjol,
				// sebagian kecil menyusut, supaya ritmenya tidak seragam.
				const roll = rng();
				const scale =
					roll < 0.2
						? lerp(1.15, 1.45, rng())
						: roll < 0.85
							? lerp(0.75, 1.1, rng())
							: lerp(0.45, 0.65, rng());
				out += glyph(cx, cy, cell * size * scale, angle);
				// & kecil pengisi di sudut sel, lebih bebas berputar.
				if (rng() < 0.45) {
					out += glyph(
						cx + cell * 0.42,
						cy + cell * 0.42,
						cell * size * lerp(0.26, 0.42, rng()),
						Math.min(55, angle * 1.6)
					);
				}
			}
		}
		return out;
	}
};

export default ampersand;
