import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.1, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
// Batas gulungan supaya elemen tetap di bawah 3000 pada rasio ekstrem
// (13 elemen per gulungan, jadi paling banyak sekitar 2600 elemen).
const MAX_ROLLS = 200;
const GRAINS = 6;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Rows of maki rolls seen from above: dark nori, white rice, coloured filling. */
const sushiRolls: PatternModule = {
	id: 'sushi-rolls',
	name: 'Sushi Rolls',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Gulungan lebih sedikit dan lebih besar di thumbnail supaya cincin
	// nori–nasi–inti tetap terbaca pada ukuran pemilih pola.
	thumbParams: { density: 4, size: 1, spread: 0.25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Kisi baris berselang-seling (staggered) memenuhi kanvas; density
		// adalah jumlah gulungan melintasi sisi terpendek. Sel diperbesar
		// bila rasio kanvas ekstrem supaya jumlah gulungan tetap terbatas.
		let cell = unit / density;
		let cols = 0;
		let rows = 0;
		for (let guard = 0; guard < 60; guard++) {
			cols = Math.ceil(width / cell) + 2;
			rows = Math.ceil(height / (cell * 0.9)) + 2;
			if (cols * rows <= MAX_ROLLS) break;
			cell *= 1.08;
		}
		const rowStep = cell * 0.9;

		// Seed: fase kisi, arah selang baris, dan geseran urutan warna inti.
		const phaseX = rng() * cell * 0.5;
		const phaseY = rng() * rowStep * 0.5;
		const stagger = (rng() < 0.5 ? 1 : -1) * cell * 0.5;
		const colorOffset = Math.floor(rng() * COLORS);

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Spread menggeser gulungan dari kisi rapi dan memvariasikan
				// ukurannya; pada 0 barisannya lurus dan seragam seperti di nampan.
				const jitter = spread * cell * 0.22;
				const cx =
					(col - 0.5) * cell + phaseX + (row % 2 === 1 ? stagger : 0) + (rng() - 0.5) * 2 * jitter;
				const cy = (row - 0.5) * rowStep + phaseY + (rng() - 0.5) * 2 * jitter;
				const r = cell * 0.5 * size * (1 + (rng() - 0.5) * 2 * spread * 0.16);
				// Urutan warna diagonal supaya gulungan bertetangga tidak sewarna.
				const main = colors[(col + row * 2 + colorOffset) % COLORS];
				const sideA = colors[(col + row * 2 + colorOffset + 1) % COLORS];
				const sideB = colors[(col + row * 2 + colorOffset + 3) % COLORS];

				// Bayangan lembut di bawah gulungan, memisahkannya dari latar.
				out += el('circle', {
					cx: cx + r * 0.07,
					cy: cy + r * 0.09,
					r: r * 0.98,
					fill: '#000000',
					'fill-opacity': 0.12
				});
				// Nori: warna palet digelapkan overlay hitam supaya tetap gelap
				// di varian terang maupun gelap, dengan tepi warna aslinya.
				out += el('circle', {
					cx,
					cy,
					r,
					fill: main,
					stroke: main,
					'stroke-width': Math.max(1, r * 0.035),
					'stroke-opacity': 0.45
				});
				out += el('circle', { cx, cy, r, fill: '#000000', 'fill-opacity': 0.76 });
				// Nasi putih.
				out += el('circle', { cx, cy, r: r * 0.8, fill: '#ffffff' });
				// Butir nasi: elips kecil pudar mengelilingi cincin nasi.
				for (let g = 0; g < GRAINS; g++) {
					const angle = rng() * Math.PI * 2;
					const ring = r * lerp(0.56, 0.68, rng());
					const gx = cx + Math.cos(angle) * ring;
					const gy = cy + Math.sin(angle) * ring;
					const turn = (angle * 180) / Math.PI + 90 + (rng() - 0.5) * 50;
					out += el('ellipse', {
						cx: gx,
						cy: gy,
						rx: r * 0.085,
						ry: r * 0.045,
						fill: '#000000',
						'fill-opacity': 0.08,
						transform: `rotate(${num(turn)} ${num(gx)} ${num(gy)})`
					});
				}
				// Inti: satu potong lonjong dan dua potong bulat, berputar
				// mengikuti seed supaya tiap gulungan tidak sama persis.
				const turn = rng() * Math.PI * 2;
				const place = (dist: number, offset: number) => ({
					x: cx + Math.cos(turn + offset) * r * dist,
					y: cy + Math.sin(turn + offset) * r * dist
				});
				const core = place(0.08, 0);
				const edge = {
					stroke: '#000000',
					'stroke-width': Math.max(0.6, r * 0.03),
					'stroke-opacity': 0.12
				};
				out += el('ellipse', {
					cx: core.x,
					cy: core.y,
					rx: r * 0.37,
					ry: r * 0.23,
					fill: main,
					...edge,
					transform: `rotate(${num((turn * 180) / Math.PI)} ${num(core.x)} ${num(core.y)})`
				});
				const a = place(0.29, 2.2);
				out += el('circle', { cx: a.x, cy: a.y, r: r * 0.185, fill: sideA, ...edge });
				const b = place(0.31, 4.1);
				out += el('circle', { cx: b.x, cy: b.y, r: r * 0.15, fill: sideB, ...edge });
			}
		}
		return out;
	}
};

export default sushiRolls;
