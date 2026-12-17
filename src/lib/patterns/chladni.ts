import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const FREQUENCY: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 3 };
const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 5, step: 1, default: 3 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.2, max: 2, step: 0.1, default: 0.7 };

const COLORS = 5;

/**
 * Nodal lines of a vibrating plate (Chladni figure): contours of the
 * standing wave cos(nπx)cos(mπy) ± cos(mπx)cos(nπy) over x, y ∈ [-1, 1],
 * traced with marching squares. The field is even in both axes, so every
 * figure is symmetric left–right and top–bottom in portrait or landscape.
 */
const chladni: PatternModule = {
	id: 'chladni',
	name: 'Chladni',
	category: 'math',
	params: { frequency: FREQUENCY, layers: LAYERS, thickness: THICKNESS },
	// Mode rendah dan garis lebih tebal supaya figur terbaca di thumbnail.
	thumbParams: { frequency: 2, layers: 2, thickness: 1.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const base = Number(params.frequency);
		const layers = Number(params.layers);
		const thickness = Number(params.thickness);
		// Seed: jarak mode kedua, tanda superposisi, dan putaran warna.
		const n = base;
		const m = base + 1 + Math.floor(rng() * 2);
		const sign = rng() < 0.5 ? 1 : -1;
		const colorOffset = Math.floor(rng() * COLORS);

		// Kisi genap supaya sumbu simetri jatuh tepat di tengah sel; resolusi
		// mengikuti mode tertinggi dan ukuran keluaran, dibatasi agar ringan.
		let cells = Math.min(256, Math.max(20 * m, Math.round(Math.max(width, height) / 8)));
		cells += cells % 2;
		const cosN = new Float64Array(cells + 1);
		const cosM = new Float64Array(cells + 1);
		for (let i = 0; i <= cells; i++) {
			const u = (2 * i) / cells - 1;
			cosN[i] = Math.cos(n * Math.PI * u);
			cosM[i] = Math.cos(m * Math.PI * u);
		}
		const field = new Float64Array((cells + 1) * (cells + 1));
		for (let j = 0; j <= cells; j++)
			for (let i = 0; i <= cells; i++)
				field[j * (cells + 1) + i] = cosN[i] * cosM[j] + sign * cosM[i] * cosN[j];

		// Satu lapisan = garis nodal (level 0); lapisan lain mengapitnya
		// simetris sampai ±0.7, jadi figur tetap berpusat pada nodal.
		const levels =
			layers === 1
				? [0]
				: Array.from({ length: layers }, (_, i) => -0.7 + (1.4 * i) / (layers - 1));

		// Warna mengikuti pita radius dari pusat (simetris seperti figurnya),
		// satu path per warna berapa pun banyak segmennya.
		const paths = Array.from({ length: COLORS }, () => '');
		const at = (i: number, j: number) => field[j * (cells + 1) + i];
		for (const level of levels) {
			for (let j = 0; j < cells; j++) {
				for (let i = 0; i < cells; i++) {
					const a = at(i, j);
					const b = at(i + 1, j);
					const c = at(i + 1, j + 1);
					const d = at(i, j + 1);
					// Titik potong kontur dengan tepi sel: atas, kanan, bawah, kiri.
					const pts: [number, number][] = [];
					const cross = (
						x0: number,
						y0: number,
						x1: number,
						y1: number,
						v0: number,
						v1: number
					) => {
						if (v0 < level === v1 < level) return;
						const t = (level - v0) / (v1 - v0);
						pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
					};
					cross(i, j, i + 1, j, a, b);
					cross(i + 1, j, i + 1, j + 1, b, c);
					cross(i, j + 1, i + 1, j + 1, d, c);
					cross(i, j, i, j + 1, a, d);
					if (pts.length < 2) continue;
					// Empat potongan = saddle; pasangan dipilih dari tanda pusat
					// supaya daerah positif/negatif tidak tertukar.
					const pairs: [number, number][] =
						pts.length === 2
							? [[0, 1]]
							: a >= level === (a + b + c + d) / 4 >= level
								? [
										[0, 1],
										[2, 3]
									]
								: [
										[3, 0],
										[1, 2]
									];
					for (const [p, q] of pairs) {
						const [x0, y0] = pts[p];
						const [x1, y1] = pts[q];
						const u = (x0 + x1) / cells - 1;
						const v = (y0 + y1) / cells - 1;
						const band = Math.min(COLORS - 1, Math.floor(Math.hypot(u, v) * 0.7071 * COLORS));
						paths[(band + colorOffset) % COLORS] +=
							`M${num((x0 / cells) * width)} ${num((y0 / cells) * height)}` +
							`L${num((x1 / cells) * width)} ${num((y1 / cells) * height)}`;
					}
				}
			}
		}

		const stroke = Math.max(0.6, Math.min(width, height) * 0.006 * thickness);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (!paths[i]) continue;
			out += el('path', {
				d: paths[i],
				fill: 'none',
				stroke: colors[i],
				'stroke-width': stroke,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default chladni;
