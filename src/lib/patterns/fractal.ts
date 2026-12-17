import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 0.6, step: 0.05, default: 0.1 };
const SIZE: NumberParamDef = { type: 'number', min: 0.65, max: 1.3, step: 0.05, default: 1 };

const COLORS = 5;

type Point = readonly [number, number];

/** Sierpinski triangle: the same shape repeating at ever smaller scales (catalog: fractal). */
const fractal: PatternModule = {
	id: 'fractal',
	name: 'Fractal',
	category: 'math',
	params: { layers: LAYERS, spread: SPREAD, size: SIZE },
	// Kedalaman penuh jadi bintik di thumbnail; satu tingkat lebih kasar terbaca.
	thumbParams: { layers: 4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const size = Number(params.size);
		// Rasio kontraksi sub-segitiga: 0.5 = Sierpinski klasik yang saling
		// menyentuh, makin kecil makin renggang gugus-gugusnya terpisah.
		const k = 0.5 - Number(params.spread) * 0.22;
		// Seed: kemiringan halus, geseran puncak, dan urutan warna.
		const tilt = (rng() - 0.5) * 0.12;
		const apexShift = (rng() - 0.5) * 0.16;
		const colorOffset = Math.floor(rng() * COLORS);
		const cx = width / 2;
		const cy = height / 2;
		const cos = Math.cos(tilt);
		const sin = Math.sin(tilt);
		// Segitiga direntangkan mengikuti aspek kanvas supaya potret dan
		// lanskap sama-sama terisi, lalu diskalakan dan dimiringkan dari pusat.
		const place = (nx: number, ny: number): Point => {
			const x = cx + (nx * width - cx) * size;
			const y = cy + (ny * height - cy) * size;
			return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
		};
		const apex = place(0.5 + apexShift, -0.04);
		const left = place(-0.06, 1.04);
		const right = place(1.06, 1.04);

		let out = el('rect', { width, height, fill: background });
		// Daun terbanyak 3^6 = 729 poligon, jauh di bawah batas elemen.
		const draw = (a: Point, b: Point, c: Point, depth: number): void => {
			if (depth === 0) {
				// Warna mengikuti pita diagonal posisi daun, bukan bergilir per
				// daun, supaya gugusnya tenang dan tidak terasa confetti.
				const t = ((a[0] + b[0] + c[0]) / 3 / width + (a[1] + b[1] + c[1]) / 3 / height) / 2;
				const band = Math.min(COLORS - 1, Math.max(0, Math.floor(t * COLORS)));
				const d =
					`M${num(a[0])} ${num(a[1])} L${num(b[0])} ${num(b[1])} ` + `L${num(c[0])} ${num(c[1])} Z`;
				out += el('path', { d, fill: colors[(band + colorOffset) % COLORS] });
				return;
			}
			// Tiga sub-segitiga di sudut-sudutnya; lubang terbalik di tengah
			// muncul sendiri dari celah di antara ketiganya.
			const toward = (from: Point, to: Point): Point => [
				from[0] + (to[0] - from[0]) * k,
				from[1] + (to[1] - from[1]) * k
			];
			draw(a, toward(a, b), toward(a, c), depth - 1);
			draw(b, toward(b, c), toward(b, a), depth - 1);
			draw(c, toward(c, a), toward(c, b), depth - 1);
		};
		draw(apex, left, right, layers);
		return out;
	}
};

export default fractal;
