import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

// Kerapatan: jumlah petak papan di sisi pendek kanvas; sisi panjang
// mengikuti rasio aspek supaya petaknya tetap nyaris persegi.
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 16, step: 1, default: 10 };
// Ketebalan lintasan sebagai fraksi lebar petak.
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.06,
	max: 0.4,
	step: 0.02,
	default: 0.18
};
// Sebaran: fraksi petak papan yang dikunjungi tur kuda.
const SPREAD: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;
// Batas petak total: menjaga elemen (papan samar + ruas + titik) tetap
// jauh di bawah 3000 bahkan pada rasio aspek ekstrem.
const MAX_CELLS = 1000;
const MOVES: readonly (readonly [number, number])[] = [
	[1, 2],
	[2, 1],
	[-1, 2],
	[-2, 1],
	[1, -2],
	[2, -1],
	[-1, -2],
	[-2, -1]
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Campuran dua warna `#rrggbb` pada t 0–1, untuk gradasi sepanjang tur. */
function mixHex(a: string, b: string, t: number): string {
	const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
	const part = (i: number) =>
		Math.round(channel(a, i) * (1 - t) + channel(b, i) * t)
			.toString(16)
			.padStart(2, '0');
	return `#${part(1)}${part(3)}${part(5)}`;
}

/** Warna pada posisi t 0–1 di sepanjang urutan palet. */
function gradientColor(colors: readonly string[], t: number): string {
	const pos = clamp(t, 0, 1) * (colors.length - 1);
	const i = Math.min(Math.floor(pos), colors.length - 2);
	return mixHex(colors[i], colors[i + 1], pos - i);
}

/**
 * Tur kuda parsial yang valid: setiap langkah lompatan L (2+1) dan tidak
 * ada petak yang dikunjungi dua kali. Warnsdorff (dahulukan petak dengan
 * jalan keluar tersedikit) plus backtrack ringan berbatas anggaran, diulang
 * dari petak awal acak seed sampai target kunjungan tercapai; bila target
 * tak tercapai, lintasan terpanjang yang ditemukan yang dipakai.
 */
function findTour(cols: number, rows: number, target: number, rng: () => number): number[] {
	const total = cols * rows;
	let best: number[] = [];
	for (let attempt = 0; attempt < 8 && best.length < target; attempt++) {
		// Seed: prioritas acak pemecah seri Warnsdorff dan petak awal.
		const priority = Array.from({ length: total }, () => rng());
		const visited = new Uint8Array(total);
		const path: number[] = [];
		let budget = 6000;
		const visit = (cell: number): boolean => {
			visited[cell] = 1;
			path.push(cell);
			if (path.length > best.length) best = [...path];
			if (path.length >= target) return true;
			if (--budget < 0) {
				visited[cell] = 0;
				path.pop();
				return false;
			}
			const cx = cell % cols;
			const cy = Math.floor(cell / cols);
			const candidates: [number, number, number][] = [];
			for (const [dx, dy] of MOVES) {
				const nx = cx + dx;
				const ny = cy + dy;
				if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
				const next = ny * cols + nx;
				if (visited[next]) continue;
				let onward = 0;
				for (const [ex, ey] of MOVES) {
					const mx = nx + ex;
					const my = ny + ey;
					if (mx >= 0 && my >= 0 && mx < cols && my < rows && !visited[my * cols + mx]) {
						onward++;
					}
				}
				candidates.push([onward, priority[next], next]);
			}
			candidates.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
			for (const [, , next] of candidates) {
				if (visit(next)) return true;
				if (budget < 0) break;
			}
			visited[cell] = 0;
			path.pop();
			return false;
		};
		visit(Math.floor(rng() * total));
	}
	return best;
}

/** A knight's L-shaped tour across a faint chessboard, coloured along its path. */
const knightTour: PatternModule = {
	id: 'knight-tour',
	name: 'Knight Tour',
	category: 'math',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Petak lebih besar dan lintasan lebih tebal di thumbnail supaya
	// lompatan L-nya terbaca kecil.
	thumbParams: { density: 7, thickness: 0.26, spread: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		let cols = Math.max(4, Math.round((density * width) / unit));
		let rows = Math.max(4, Math.round((density * height) / unit));
		if (cols * rows > MAX_CELLS) {
			const scale = Math.sqrt(MAX_CELLS / (cols * rows));
			cols = Math.max(4, Math.floor(cols * scale));
			rows = Math.max(4, Math.floor(rows * scale));
		}
		const cellW = width / cols;
		const cellH = height / rows;
		const cell = Math.min(cellW, cellH);
		const target = clamp(Math.round(spread * cols * rows), 2, cols * rows);
		const tour = findTour(cols, rows, target, rng);
		const center = (index: number): [number, number] => [
			((index % cols) + 0.5) * cellW,
			(Math.floor(index / cols) + 0.5) * cellH
		];

		let out = el('rect', { width, height, fill: background });
		// Papan samar: petak selang-seling bertinta tipis warna tengah palet.
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				if ((x + y) % 2 === 0) continue;
				out += el('rect', {
					x: x * cellW,
					y: y * cellH,
					width: cellW,
					height: cellH,
					fill: colors[2],
					'fill-opacity': 0.1
				});
			}
		}
		// Lintasan: ruas antar pusat petak, warnanya bergradasi mengikuti
		// urutan palet dari awal sampai akhir tur.
		const strokeWidth = Math.max(1, thickness * cell);
		const last = Math.max(1, tour.length - 1);
		for (let i = 0; i + 1 < tour.length; i++) {
			const [x1, y1] = center(tour[i]);
			const [x2, y2] = center(tour[i + 1]);
			out += el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke: gradientColor(colors, i / last),
				'stroke-width': strokeWidth,
				'stroke-linecap': 'round'
			});
		}
		// Titik di tiap petak pendaratan, sedikit lebih besar dari ruasnya.
		for (let i = 0; i < tour.length; i++) {
			const [cx, cy] = center(tour[i]);
			out += el('circle', {
				cx,
				cy,
				r: Math.max(1.2, strokeWidth * 0.85),
				fill: gradientColor(colors, i / last)
			});
		}
		// Penanda awal (cincin) dan akhir (titik penuh) tur.
		if (tour.length > 0) {
			const [sx, sy] = center(tour[0]);
			out += el('circle', {
				cx: sx,
				cy: sy,
				r: cell * 0.32,
				fill: background,
				stroke: colors[0],
				'stroke-width': Math.max(1.5, strokeWidth * 0.55)
			});
			out += el('circle', { cx: sx, cy: sy, r: cell * 0.1, fill: colors[0] });
			const [ex, ey] = center(tour[tour.length - 1]);
			out += el('circle', { cx: ex, cy: ey, r: cell * 0.24, fill: colors[COLORS - 1] });
			out += el('circle', { cx: ex, cy: ey, r: cell * 0.09, fill: background });
		}
		return out;
	}
};

export default knightTour;
