import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.8, max: 2.4, step: 0.05, default: 1.45 };
const SIZE: NumberParamDef = { type: 'number', min: 0.015, max: 0.1, step: 0.005, default: 0.04 };

const COLORS = 5;
// Batas garis per titik: jaringan tetap terbaca sebagai rasi, bukan jaring rapat,
// sekaligus menjaga jumlah elemen jauh di bawah batas pada density/spread maksimum.
const MAX_DEGREE = 4;

interface Point {
	x: number;
	y: number;
	r: number;
	color: number;
	degree: number;
}

interface Link {
	a: number;
	b: number;
	dist: number;
}

/** Points joined to near neighbours, like a constellation network. */
const plexus: PatternModule = {
	id: 'plexus',
	name: 'Plexus',
	category: 'lines-flow',
	params: { density: DENSITY, spread: SPREAD, size: SIZE },
	// Titik lebih sedikit dan lebih besar di thumbnail supaya jaringannya terbaca.
	thumbParams: { density: 4, spread: 1.6, size: 0.07 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const spread = Number(params.spread);
		const size = Number(params.size);
		// Jumlah titik hanya dari density, dibagi ke kolom/baris mengikuti
		// rasio aspek supaya jarak antar titik serupa di potret dan lanskap
		// dan jumlah elemen tetap kecil di ukuran apa pun. Satu sel ekstra
		// di tiap tepi mengisi bingkai sampai ke pinggir.
		const target = density * density * 1.6;
		const cols = Math.max(2, Math.round(Math.sqrt((target * width) / height)));
		const rows = Math.max(2, Math.round(target / cols));
		const cellX = width / cols;
		const cellY = height / rows;
		const cell = Math.sqrt(cellX * cellY);
		const points: Point[] = [];
		for (let row = 0; row <= rows; row++) {
			for (let col = 0; col <= cols; col++) {
				// Seed: posisi berjitter di dalam sel dan besar tiap titik;
				// sesekali satu titik jadi simpul yang lebih besar.
				const hub = rng() < 0.12;
				points.push({
					x: (col - 0.5 + rng()) * cellX,
					y: (row - 0.5 + rng()) * cellY,
					r: cell * size * (0.55 + rng() * 0.8) * (hub ? 1.7 : 1),
					color: 0,
					degree: 0
				});
			}
		}
		// Warna dibagi rata ke semua titik dalam urutan acak seed, supaya
		// kelima warna selalu terpakai tanpa pola bergilir yang terbaca.
		const order = points.map((_, i) => i);
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		const colorOffset = Math.floor(rng() * COLORS);
		order.forEach((pointIndex, i) => {
			points[pointIndex].color = (i + colorOffset) % COLORS;
		});
		// Calon garis: semua pasangan dalam jangkauan spread sel.
		const reach = spread * cell;
		const candidates: Link[] = [];
		for (let a = 0; a < points.length; a++) {
			for (let b = a + 1; b < points.length; b++) {
				const dist = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
				if (dist < reach) candidates.push({ a, b, dist });
			}
		}
		// Garis terpendek diterima dulu sampai batas derajat tiap titik.
		candidates.sort((p, q) => p.dist - q.dist);
		let out = el('rect', { width, height, fill: background });
		for (const { a, b, dist } of candidates) {
			if (points[a].degree >= MAX_DEGREE || points[b].degree >= MAX_DEGREE) continue;
			points[a].degree++;
			points[b].degree++;
			// Garis dekat lebih pekat dan sedikit lebih tebal; yang jauh memudar.
			const t = dist / reach;
			out += el('line', {
				x1: points[a].x,
				y1: points[a].y,
				x2: points[b].x,
				y2: points[b].y,
				stroke: colors[points[a].color],
				'stroke-width': Math.max(0.8, cell * size * 0.3 * (1.15 - 0.5 * t)),
				'stroke-opacity': 0.15 + 0.6 * (1 - t),
				'stroke-linecap': 'round'
			});
		}
		for (const point of points) {
			out += el('circle', { cx: point.x, cy: point.y, r: point.r, fill: colors[point.color] });
		}
		return out;
	}
};

export default plexus;
