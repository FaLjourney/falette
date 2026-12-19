import { polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.3, max: 1.6, step: 0.05, default: 0.8 };
const STRETCH: NumberParamDef = { type: 'number', min: 1, max: 3, step: 0.1, default: 1.5 };

const COLORS = 5;
// Proporsi warna serpihan: satu warna dominan, sisanya penyeimbang,
// tapi kelimanya selalu muncul berapa pun seed-nya.
const COLOR_SEQUENCE = [0, 1, 2, 3, 4, 0, 2, 1, 0, 3];

/** Small angular chips scattered evenly, like a terrazzo floor. */
const terrazzo: PatternModule = {
	id: 'terrazzo',
	name: 'Terrazzo',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, stretch: STRETCH },
	// Serpihan lebih besar dan jarang di thumbnail supaya bentuknya terbaca,
	// bukan sekadar bintik-bintik.
	thumbParams: { density: 5, size: 1.3, stretch: 1.8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const stretch = Number(params.stretch);
		const aspect = width / height;
		// Jumlah serpihan mengikuti luas relatif terhadap sisi terpendek,
		// jadi kerapatan terasa sama di potret maupun lanskap.
		const count = Math.min(3000, Math.round(density * density * 4 * Math.max(aspect, 1 / aspect)));
		// Grid berjitter: sebaran merata tanpa gumpalan atau ruang kosong
		// besar, seperti agregat yang tercampur rata di lantai terrazzo.
		const cols = Math.max(1, Math.ceil(Math.sqrt(count * aspect)));
		const rows = Math.max(1, Math.ceil(count / cols));
		const cellW = width / cols;
		const cellH = height / rows;
		const base = Math.min(width, height) * 0.03 * size;
		const colorOffset = Math.floor(rng() * COLOR_SEQUENCE.length);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < count; i++) {
			const col = i % cols;
			const row = Math.floor(i / cols);
			// Seed: posisi, ukuran, bentuk, dan arah tiap serpihan.
			const cx = (col + 0.08 + rng() * 0.84) * cellW;
			const cy = (row + 0.08 + rng() * 0.84) * cellH;
			// Kebanyakan serpihan kecil, sesekali satu yang besar.
			const radius = base * (0.35 + Math.pow(rng(), 1.5));
			const rotation = rng() * Math.PI * 2;
			// Regangan memanjangkan serpihan tanpa menambah luasnya.
			const elongation = 1 + (stretch - 1) * (0.4 + rng() * 0.6);
			const scaleX = Math.sqrt(elongation);
			const scaleY = 1 / scaleX;
			const pick = rng();
			const vertices = pick < 0.18 ? 3 : pick < 0.45 ? 4 : pick < 0.75 ? 5 : pick < 0.92 ? 6 : 7;
			const step = (Math.PI * 2) / vertices;
			const cos = Math.cos(rotation);
			const sin = Math.sin(rotation);
			const points: Point[] = [];
			for (let v = 0; v < vertices; v++) {
				const angle = v * step + (rng() - 0.5) * step * 0.7;
				const r = radius * (0.55 + rng() * 0.6);
				// Regangkan di sumbu lokal serpihan, lalu putar ke arahnya,
				// supaya serpihan panjang tidak semuanya mendatar.
				const lx = Math.cos(angle) * r * scaleX;
				const ly = Math.sin(angle) * r * scaleY;
				const x = cx + lx * cos - ly * sin;
				const y = cy + lx * sin + ly * cos;
				points.push([x, y]);
			}
			const color = colors[COLOR_SEQUENCE[(i * 7 + colorOffset) % COLOR_SEQUENCE.length]];
			// Potong eksak di tepi canvas: serpihan yang meluber berakhir
			// tepat di tepi, bukan menggantung di luar viewBox.
			out += polygonEl(points, width, height, { fill: color });
		}
		return out;
	}
};

export default terrazzo;
