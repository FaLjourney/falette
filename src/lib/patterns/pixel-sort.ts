import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 56, max: 140, step: 4, default: 96 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };
const ANGLE: NumberParamDef = { type: 'number', min: -36, max: 36, step: 4, default: 12 };

const COLORS = 5;
/** Langkah warna turunan interpolasi palet (latar + lima warna), bukan enam pita datar. */
const STEPS = 20;
/**
 * Kolom sortir jauh lebih sempit daripada fitur medan nilainya: lebar kolom
 * diagonal/(density*2.3), sedangkan fitur medan berskala sepersekian diagonal.
 * Baris lebih kasar karena gradasi goresan cukup terbaca dari langkah warna.
 * Batas kolom/baris menjaga SVG tetap terbatas pada sudut dan rasio ekstrem.
 */
const COLS_PER_DENSITY = 2.3;
const ROWS_PER_DENSITY = 1.25;
const MAX_COLS = 176;
const MAX_ROWS = 152;
/** Oktaf value-noise medan nilai: [sel melintasi diagonal, amplitudo]. */
const OCTAVES: readonly (readonly [number, number])[] = [
	[4, 0.58],
	[8, 0.3],
	[16, 0.1]
];

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Medan nilai bertekstur seperti terang-gelap foto (value-noise tiga oktaf,
 * dua gumpalan subjek, gradasi dasar), lalu tiap kolom sempit diurutkan
 * terang ke gelap pada rentetan di atas ambang yang diperpanjang melewati
 * batas bidangnya, sehingga goresan gradasi memanjang searah sortir dan
 * menembus kontur medan. Nilai dipetakan ke ramp interpolasi OKLCH latar +
 * lima warna palet dalam STEPS langkah, jadi goresan bergradasi halus,
 * bukan bidang poster datar.
 */
const pixelSort: PatternModule = {
	id: 'pixel-sort',
	name: 'Pixel Sort',
	category: 'retro-digital',
	params: { density: DENSITY, stretch: STRETCH, angle: ANGLE },
	// Di thumbnail kolom sekasar yang diizinkan skema dan goresan lebih
	// panjang agar striasinya tetap terbaca kecil.
	thumbParams: { density: 56, stretch: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const stretch = Number(params.stretch);
		const angle = Number(params.angle);
		const rad = (angle * Math.PI) / 180;
		const cos = Math.cos(rad);
		const sin = Math.sin(rad);
		const cx = width / 2;
		const cy = height / 2;
		const diag = Math.hypot(width, height);
		// Kisi hidup di bingkai terputar sebesar angle; rentang u/v adalah
		// kotak pembatas kanvas dalam bingkai itu, jadi goresan miring tetap
		// menutupi sudut-sudut.
		const eu = (width * Math.abs(cos) + height * Math.abs(sin)) / 2;
		const ev = (width * Math.abs(sin) + height * Math.abs(cos)) / 2;
		const cols = Math.min(MAX_COLS, Math.ceil((2 * eu * density * COLS_PER_DENSITY) / diag));
		const rows = Math.min(MAX_ROWS, Math.ceil((2 * ev * density * ROWS_PER_DENSITY) / diag));
		const cw = (2 * eu) / cols;
		const ch = (2 * ev) / rows;
		// Seed: kisi noise tiap oktaf, dua gumpalan subjek (terang dan gelap),
		// arah gradasi dasar yang melintasi kolom, riak, detail halus, dan
		// geseran urutan warna. Urutan rng tetap apa pun parameternya, jadi
		// mengubah stretch tidak mengacak medan.
		const octaves = OCTAVES.map(([cells, amp]) => ({
			cells,
			amp,
			grid: Array.from({ length: (cells + 1) * (cells + 1) }, () => rng())
		}));
		const blobs = [0.45, -0.42].map((weight) => ({
			x: lerp(0.15, 0.85, rng()),
			y: lerp(0.12, 0.88, rng()),
			sigma: lerp(0.14, 0.24, rng()),
			weight: weight * lerp(0.8, 1.15, rng())
		}));
		const dir = lerp(-0.85, 0.85, rng());
		const rippleFreq = lerp(2, 5, rng());
		const ripplePhase = rng() * Math.PI * 2;
		const detailFreq = lerp(7, 11, rng());
		const detailPhase = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		// Tekstur per kolom: geseran nilai, ambang, panjang perpanjangan, dan
		// kontras goresan berbeda tiap kolom, jadi goresan tetangga tidak
		// pernah sama panjang atau sama gradasinya.
		const columnOffset = Array.from({ length: cols }, () => lerp(-0.04, 0.04, rng()));
		const columnThreshold = Array.from({ length: cols }, () => lerp(-0.05, 0.05, rng()));
		const columnExtend = Array.from({ length: cols }, () => lerp(0.55, 1.45, rng()));
		const columnContrast = Array.from({ length: cols }, () => lerp(0.7, 1.3, rng()));
		const noise = (px: number, py: number) => {
			let total = 0;
			for (const { cells, amp, grid } of octaves) {
				const gx = Math.min(cells - 1e-6, Math.max(0, (px + 0.5) * cells));
				const gy = Math.min(cells - 1e-6, Math.max(0, (py + 0.5) * cells));
				const ix = Math.floor(gx);
				const iy = Math.floor(gy);
				const fx = gx - ix;
				const fy = gy - iy;
				const sx = fx * fx * (3 - 2 * fx);
				const sy = fy * fy * (3 - 2 * fy);
				const at = (x: number, y: number) => grid[y * (cells + 1) + x];
				const v =
					lerp(at(ix, iy), at(ix + 1, iy), sx) * (1 - sy) +
					lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx) * sy;
				total += amp * (v - 0.5);
			}
			return total;
		};
		// Medan nilai per sel. Jitter kecil memberi tekstur piksel; di dalam
		// segmen terurut ia menjadi gradasi halus.
		const values: number[][] = [];
		let lo = Infinity;
		let hi = -Infinity;
		for (let col = 0; col < cols; col++) {
			const nx = (col + 0.5) / cols;
			const px = (nx - 0.5) * ((2 * eu) / diag);
			const column: number[] = [];
			for (let row = 0; row < rows; row++) {
				const ny = (row + 0.5) / rows;
				const py = (ny - 0.5) * ((2 * ev) / diag);
				let v =
					0.5 +
					noise(px, py) +
					0.16 * ((nx - 0.5) * Math.cos(dir) + (ny - 0.5) * Math.sin(dir)) +
					0.035 *
						Math.sin(
							(nx * Math.cos(dir) + ny * Math.sin(dir)) * rippleFreq * Math.PI * 2 + ripplePhase
						) +
					0.01 *
						Math.sin(
							px * detailFreq * Math.PI * 2 + detailPhase + 1.7 * Math.sin(py * 3 + ripplePhase)
						);
				for (const blob of blobs) {
					const dx = (nx - blob.x) * ((2 * eu) / diag);
					const dy = (ny - blob.y) * ((2 * ev) / diag);
					const q = (dx * dx + dy * dy) / (2 * blob.sigma ** 2);
					v += blob.weight * Math.exp(-(q ** 1.4));
				}
				v += columnOffset[col] + (rng() - 0.5) * 0.01;
				column.push(v);
				if (v < lo) lo = v;
				if (v > hi) hi = v;
			}
			values.push(column);
		}
		// Normalisasi tanh: rentang nilai selalu terpakai penuh tanpa bidang
		// jenuh datar di ujung terang/gelap.
		const mid = (lo + hi) / 2;
		const scale = (hi - lo || 1) / 2.9;
		// stretch menurunkan ambang dan memperpanjang segmen: makin besar,
		// makin panjang goresan yang menjalar melewati batas bidang.
		const threshold = 0.84 - 0.64 * stretch;
		// Ramp warna: latar lalu lima warna palet (digeser seed), diinterpolasi
		// OKLCH menjadi STEPS langkah. Langkah 0 persis latar, tidak digambar.
		const stops = [background, ...colors.map((_, i) => colors[(i + colorOffset) % COLORS])].map(
			(color) => hexToOklab(color.slice(1))
		);
		const ramp = Array.from({ length: STEPS }, (_, step) => {
			const pos = (step / (STEPS - 1)) * (stops.length - 1);
			const i = Math.min(stops.length - 2, Math.floor(pos));
			return `#${oklabToHex(gamutMap(mixOklch(stops[i], stops[i + 1], pos - i)))}`;
		});
		// Run sewarna digabung vertikal, lalu run identik di kolom bersebelahan
		// digabung horizontal; semua run satu langkah jadi satu path dalam
		// koordinat sel satuan (grup diskalakan cw/ch), jadi subpath pendek.
		const paths: string[] = Array.from({ length: STEPS }, () => '');
		const padU = 0.6 / cw;
		const padV = 0.6 / ch;
		interface OpenRun {
			step: number;
			col: number;
			row: number;
			length: number;
			lastCol: number;
		}
		const open = new Map<string, OpenRun>();
		const flush = (run: OpenRun) => {
			const w = run.lastCol - run.col + 1 + padU;
			const h = run.length + padV;
			paths[run.step] += `M${run.col} ${run.row}h${num(w)}v${num(h)}h${num(-w)}Z`;
		};
		// Run yang seluruhnya di luar kanvas (sudut kotak pembatas terputar)
		// tidak digambar.
		const visible = (col: number, row: number, length: number) => {
			const x0 = cx - eu + col * cw;
			const x1 = x0 + cw;
			const y0 = cy - ev + row * ch;
			const y1 = y0 + length * ch;
			let minX = Infinity;
			let maxX = -Infinity;
			let minY = Infinity;
			let maxY = -Infinity;
			for (const [x, y] of [
				[x0, y0],
				[x1, y0],
				[x0, y1],
				[x1, y1]
			]) {
				const dx = x - cx;
				const dy = y - cy;
				const rx = cx + dx * cos - dy * sin;
				const ry = cy + dx * sin + dy * cos;
				if (rx < minX) minX = rx;
				if (rx > maxX) maxX = rx;
				if (ry < minY) minY = ry;
				if (ry > maxY) maxY = ry;
			}
			return maxX >= -1 && minX <= width + 1 && maxY >= -1 && minY <= height + 1;
		};
		for (let col = 0; col < cols; col++) {
			const column = values[col].map((v) => 0.5 + 0.5 * Math.tanh((v - mid) / scale));
			// Inti pixel sort: rentetan di atas ambang kolom ini diperpanjang
			// ke bawah (dan sedikit ke atas) melewati batas bidang, interval
			// yang tumpang tindih digabung, lalu seluruhnya diurutkan menurun:
			// terang di kepala, memudar bergradasi sampai ekor di wilayah gelap.
			const thr = threshold + columnThreshold[col];
			const intervals: [number, number][] = [];
			let row = 0;
			while (row < rows) {
				if (column[row] < thr) {
					row++;
					continue;
				}
				let end = row + 1;
				while (end < rows && column[end] >= thr) end++;
				const run = end - row;
				if (run >= 3) {
					const up = Math.round(run * 0.22 * stretch * columnExtend[col]);
					const down = Math.round(run * (0.1 + 1.15 * stretch) * columnExtend[col]);
					const interval: [number, number] = [Math.max(0, row - up), Math.min(rows, end + down)];
					const last = intervals[intervals.length - 1];
					if (last && interval[0] <= last[1]) last[1] = Math.max(last[1], interval[1]);
					else intervals.push(interval);
				}
				row = end;
			}
			for (const [start, end] of intervals) {
				const segment = column.slice(start, end).sort((a, b) => b - a);
				// Kontras per kolom: rentang nilai segmen direntangkan, terutama
				// ekornya ke bawah, supaya gradasi goresan benar-benar melintasi
				// banyak langkah warna walau medan sumbernya landai.
				const top = segment[0];
				const bottom = segment[segment.length - 1];
				if (top > bottom) {
					const newTop = Math.min(1, top + 0.1 * stretch * columnContrast[col]);
					const newBottom = Math.max(0, bottom - 0.3 * stretch * columnContrast[col]);
					for (let i = 0; i < segment.length; i++) {
						segment[i] =
							newBottom + ((segment[i] - bottom) / (top - bottom)) * (newTop - newBottom);
					}
				}
				for (let i = 0; i < segment.length; i++) column[start + i] = segment[i];
			}
			// Kuantisasi ke langkah ramp dengan histeresis: langkah hanya
			// berganti setelah nilai melewati batasnya cukup jauh, jadi run
			// tidak pecah oleh tekstur kecil di wilayah tak terurut.
			const hysteresis = 0.3 / STEPS;
			let step = -1;
			let runStart = 0;
			let runStep = 0;
			for (let r = 0; r <= rows; r++) {
				if (r < rows) {
					const t = column[r] ** 0.92;
					if (step < 0) step = Math.min(STEPS - 1, Math.floor(t * STEPS));
					while (step < STEPS - 1 && t >= (step + 1) / STEPS + hysteresis) step++;
					while (step > 0 && t < step / STEPS - hysteresis) step--;
				}
				const current = r < rows ? step : -1;
				if (r === 0) {
					runStep = current;
					continue;
				}
				if (current === runStep) continue;
				const length = r - runStart;
				if (runStep > 0 && visible(col, runStart, length)) {
					const key = `${runStep}|${runStart}|${length}`;
					const existing = open.get(key);
					if (existing && existing.lastCol === col - 1) {
						existing.lastCol = col;
					} else {
						if (existing) flush(existing);
						open.set(key, { step: runStep, col, row: runStart, length, lastCol: col });
					}
				}
				runStart = r;
				runStep = current;
			}
		}
		for (const run of open.values()) flush(run);
		let cells = '';
		for (let step = 1; step < STEPS; step++) {
			if (paths[step]) cells += el('path', { d: paths[step], fill: ramp[step] });
		}
		const transform =
			`rotate(${num(angle)} ${num(cx)} ${num(cy)}) ` +
			`translate(${num(cx - eu)} ${num(cy - ev)}) scale(${num(cw)} ${num(ch)})`;
		return el('rect', { width, height, fill: background }) + el('g', { transform }, cells);
	}
};

export default pixelSort;
