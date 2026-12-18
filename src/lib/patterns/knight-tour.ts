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
 * ada petak yang dikunjungi dua kali.
 *
 * Warnsdorff murni (dahulukan petak dengan jalan keluar tersedikit) memang
 * andal mencapai target, tetapi tur parsialnya menempel di pita tepi dan
 * tengah papan kosong. Karena itu percobaan utama memakai skor cakupan:
 * petak berikutnya dipilih dari blok, lingkungan 5x5, dan pita
 * tepi/tengah yang densitas kunjungannya paling rendah, dengan penalti
 * petak jebakan (jalan keluar 0–2) dan sedikit Warnsdorff. Beberapa
 * percobaan dari petak awal acak seed dijalankan, lalu yang mencapai
 * target dengan sebaran terseragam yang dipakai. Bila percobaan cakupan
 * gagal mencapai target (sebaran mendekati tur penuh atau papan sempit
 * memanjang), percobaan Warnsdorff murni jadi asuransi capaian; bila
 * target tetap tak tercapai, lintasan terpanjang yang ditemukan dipakai.
 */
function findTour(cols: number, rows: number, target: number, rng: () => number): number[] {
	const total = cols * rows;
	const fraction = target / total;
	// Prahitung per petak: tetangga lompatan L, pita jarak-ke-tepi
	// (0 tepi, 1 lapis kedua, 2 tengah), dan ukuran lingkungan 5x5.
	const neighbors: number[][] = new Array(total);
	const band = new Uint8Array(total);
	const bandSize = [0, 0, 0];
	const localTotal = new Int32Array(total);
	// Grid blok kasar untuk skor langkah, grid halus untuk menilai
	// keseragaman hasil akhir.
	const grid = (div: number, maxX: number, maxY: number) => {
		const bx = clamp(Math.round(cols / div), 2, maxX);
		const by = clamp(Math.round(rows / div), 2, maxY);
		const id = new Int32Array(total);
		const size = new Array<number>(bx * by).fill(0);
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				const b = Math.floor((y / rows) * by) * bx + Math.floor((x / cols) * bx);
				id[y * cols + x] = b;
				size[b]++;
			}
		}
		return { id, size };
	};
	const coarse = grid(3, 6, 8);
	const fine = grid(2, 8, 12);
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < cols; x++) {
			const cell = y * cols + x;
			const list: number[] = [];
			for (const [dx, dy] of MOVES) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) list.push(ny * cols + nx);
			}
			neighbors[cell] = list;
			band[cell] = Math.min(x, y, cols - 1 - x, rows - 1 - y, 2);
			bandSize[band[cell]]++;
			let around = 0;
			for (let oy = -2; oy <= 2; oy++) {
				for (let ox = -2; ox <= 2; ox++) {
					const mx = x + ox;
					const my = y + oy;
					if (mx >= 0 && my >= 0 && mx < cols && my < rows) around++;
				}
			}
			localTotal[cell] = around;
		}
	}
	// Ketidakseragaman: deviasi densitas kunjungan tiap blok halus dan
	// tiap pita dari densitas keseluruhan; makin kecil makin seimbang.
	const unevenness = (path: number[]): number => {
		const blockCount = new Array<number>(fine.size.length).fill(0);
		const bandCount = [0, 0, 0];
		for (const cell of path) {
			blockCount[fine.id[cell]]++;
			bandCount[band[cell]]++;
		}
		const overall = path.length / total;
		let sum = 0;
		for (let b = 0; b < fine.size.length; b++) {
			sum += fine.size[b] * Math.abs(blockCount[b] / fine.size[b] - overall);
		}
		for (let b = 0; b < 3; b++) {
			if (bandSize[b] > 0) sum += bandSize[b] * Math.abs(bandCount[b] / bandSize[b] - overall);
		}
		return sum / total;
	};

	let best: number[] | null = null;
	let bestScore = Infinity;
	let longest: number[] = [];
	// Satu percobaan backtrack berbatas anggaran dari petak awal acak
	// seed. `pure` = urutan Warnsdorff murni; selain itu skor cakupan.
	const attempt = (pure: boolean): boolean => {
		const priority = Array.from({ length: total }, () => rng());
		const visited = new Uint8Array(total);
		const path: number[] = [];
		const blockCount = new Array<number>(coarse.size.length).fill(0);
		const bandCount = [0, 0, 0];
		const localCount = new Int32Array(total);
		let budget = 6000;
		let localBest: number[] = [];
		const bumpLocal = (cell: number, delta: number) => {
			const cx = cell % cols;
			const cy = Math.floor(cell / cols);
			for (let oy = -2; oy <= 2; oy++) {
				for (let ox = -2; ox <= 2; ox++) {
					const mx = cx + ox;
					const my = cy + oy;
					if (mx >= 0 && my >= 0 && mx < cols && my < rows) localCount[my * cols + mx] += delta;
				}
			}
		};
		const enter = (cell: number) => {
			visited[cell] = 1;
			path.push(cell);
			blockCount[coarse.id[cell]]++;
			bandCount[band[cell]]++;
			if (!pure) bumpLocal(cell, 1);
		};
		const leave = (cell: number) => {
			visited[cell] = 0;
			path.pop();
			blockCount[coarse.id[cell]]--;
			bandCount[band[cell]]--;
			if (!pure) bumpLocal(cell, -1);
		};
		const visit = (cell: number): boolean => {
			enter(cell);
			if (path.length > localBest.length) localBest = [...path];
			if (path.length >= target) return true;
			if (--budget < 0) {
				leave(cell);
				return false;
			}
			const candidates: [number, number][] = [];
			for (const next of neighbors[cell]) {
				if (visited[next]) continue;
				let onward = 0;
				for (const move of neighbors[next]) if (!visited[move]) onward++;
				let score: number;
				if (pure) {
					score = onward + 0.5 * priority[next];
				} else {
					const trap = onward === 0 ? 10 : onward === 1 ? 0.6 : onward === 2 ? 0.1 : 0;
					score =
						2.2 * (blockCount[coarse.id[next]] / coarse.size[coarse.id[next]]) +
						1.4 * (localCount[next] / localTotal[next]) +
						1.5 * (bandCount[band[next]] / bandSize[band[next]]) +
						trap +
						onward / 8 +
						0.15 * priority[next];
				}
				candidates.push([score, next]);
			}
			candidates.sort((a, b) => a[0] - b[0]);
			for (const [, next] of candidates) {
				if (visit(next)) return true;
				if (budget < 0) break;
			}
			leave(cell);
			return false;
		};
		visit(Math.floor(rng() * total));
		if (localBest.length > longest.length) longest = localBest;
		if (localBest.length < target) return false;
		const tour = localBest.slice(0, target);
		const score = unevenness(tour);
		if (score < bestScore) {
			bestScore = score;
			best = tour;
		}
		return true;
	};

	// Mendekati tur penuh percobaan cakupan makin sering terjebak, jadi
	// dikurangi; asuransi Warnsdorff murni selalu jalan di sana, dan di
	// sebaran lain hanya bila cakupan gagal mencapai target.
	let covered = false;
	for (let i = 0, n = fraction > 0.85 ? 2 : 3; i < n; i++) {
		covered = attempt(false) || covered;
	}
	if (!covered || fraction > 0.85) {
		for (let i = 0; i < 8; i++) {
			if (attempt(true)) break;
		}
	}
	return best ?? longest;
}

/** A knight's L-shaped tour across a faint chessboard, coloured along its path. */
const knightTour: PatternModule = {
	id: 'knight-tour',
	name: 'Knight Tour',
	category: 'math',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Petak lebih besar dan lintasan lebih tebal di thumbnail supaya
	// lompatan L-nya terbaca kecil; sebarannya sama dengan bawaan supaya
	// thumbnail mewakili komposisi wallpaper, bukan lebih penuh.
	thumbParams: { density: 7, thickness: 0.26, spread: 0.6 },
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
