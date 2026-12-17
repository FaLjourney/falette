import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 48, max: 120, step: 8, default: 80 };
const LAYERS: NumberParamDef = { type: 'number', min: 16, max: 80, step: 4, default: 44 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

/**
 * Pusat zoom Mandelbrot di dekat batas himpunan (lembah kuda laut, antena,
 * mini-brot), supaya zoom dalam tetap berisi struktur, bukan bidang rata.
 */
const CENTERS: ReadonlyArray<readonly [number, number]> = [
	[-0.743643887, 0.131825904],
	[-0.77568377, 0.13646737],
	[-0.235125, 0.827215],
	[-1.25066, 0.02012],
	[-1.768778833, 0.001738996],
	[-0.1011, 0.9563],
	[0.285, 0.01],
	[-0.16, 0.65]
];

/** Konstanta Julia c yang menghasilkan himpunan terhubung yang menarik. */
const JULIA: ReadonlyArray<readonly [number, number]> = [
	[-0.7, 0.27015],
	[-0.8, 0.156],
	[0.285, 0.01],
	[-0.4, 0.6],
	[0.355, 0.355],
	[-0.54, 0.54],
	[0.37, -0.1],
	[-0.70176, -0.3842]
];

/**
 * Fraktal Mandelbrot/Julia dari bilangan kompleks (katalog math): tiap sel
 * grid diiterasi z = z^2 + c, dan jumlah iterasi sebelum lolos dipetakan
 * menjadi pita-pita warna palet; bagian dalam himpunan memakai latar.
 * Seed memilih jenis fraktal, pusat zoom / konstanta Julia, putaran kecil,
 * dan geseran warna secara deterministik.
 */
const mandelbrot: PatternModule = {
	id: 'mandelbrot',
	name: 'Mandelbrot',
	category: 'math',
	params: { density: DENSITY, layers: LAYERS, focus: FOCUS },
	// Thumbnail: grid lebih kasar dan zoom lebih lebar supaya bentuknya terbaca.
	thumbParams: { density: 56, layers: 36, focus: 0.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const maxIter = Math.round(Number(params.layers));
		const focus = Number(params.focus);

		// Seed: jenis fraktal, wilayah/konstanta, putaran, dan geseran warna.
		const julia = rng() < 0.5;
		const pick = Math.floor(rng() * CENTERS.length);
		const angle = (rng() - 0.5) * 0.6;
		const colorOffset = Math.floor(rng() * colors.length);
		const jitterX = (rng() - 0.5) * 0.04;
		const jitterY = (rng() - 0.5) * 0.04;

		const [cx, cy] = julia ? [jitterX, jitterY] : CENTERS[pick];
		const [jx, jy] = JULIA[pick];
		// Focus: rentang bidang kompleks menyusut secara eksponensial.
		const span = julia ? 3.2 * Math.pow(0.25 / 3.2, focus) : 3.4 * Math.pow(0.02 / 3.4, focus);
		const unit = span / Math.min(width, height);
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);

		// Grid: sisi panjang = density sel, sisi lain mengikuti rasio kanvas,
		// jadi sel tetap bujur sangkar dan grid tak pernah lewat ~120x120.
		const cols = width >= height ? density : Math.max(8, Math.round((density * width) / height));
		const rows = width >= height ? Math.max(8, Math.round((density * height) / width)) : density;
		const cellW = width / cols;
		const cellH = height / rows;

		// Indeks warna sel: -1 = dalam himpunan (latar), selain itu pita palet.
		const band = (col: number, row: number): number => {
			const px = ((col + 0.5) * cellW - width / 2) * unit;
			const py = ((row + 0.5) * cellH - height / 2) * unit;
			const re = cx + px * cos - py * sin;
			const im = cy + px * sin + py * cos;
			let zx = julia ? re : 0;
			let zy = julia ? im : 0;
			const cr = julia ? jx : re;
			const ci = julia ? jy : im;
			if (!julia) {
				// Jalan pintas kardioid utama & bola periode-2: pasti di dalam.
				const q = (cr - 0.25) * (cr - 0.25) + ci * ci;
				if (q * (q + (cr - 0.25)) < 0.25 * ci * ci) return -1;
				if ((cr + 1) * (cr + 1) + ci * ci < 0.0625) return -1;
			}
			let iter = 0;
			let zx2 = zx * zx;
			let zy2 = zy * zy;
			while (iter < maxIter && zx2 + zy2 <= 4) {
				zy = 2 * zx * zy + ci;
				zx = zx2 - zy2 + cr;
				zx2 = zx * zx;
				zy2 = zy * zy;
				iter++;
			}
			if (iter >= maxIter) return -1;
			// Iterasi halus supaya pita warna mengikuti kontur, bukan tangga kasar.
			const mu = iter + 1 - Math.log2(Math.log(Math.sqrt(zx2 + zy2)));
			// Lebar pita mengikuti layers agar menaikkan iterasi juga merapatkan kontur.
			return (Math.floor((Math.max(0, mu) * maxIter) / 110) + colorOffset) % colors.length;
		};

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			// Gabungkan run sewarna yang berurutan dalam satu baris jadi satu rect.
			let runStart = 0;
			let runBand = band(0, row);
			for (let col = 1; col <= cols; col++) {
				const b = col < cols ? band(col, row) : -2;
				if (b !== runBand) {
					if (runBand >= 0) {
						out += el('rect', {
							x: runStart * cellW,
							y: row * cellH,
							// +0.5 menutup celah rambut akibat pembulatan koordinat.
							width: (col - runStart) * cellW + 0.5,
							height: cellH + 0.5,
							fill: colors[runBand]
						});
					}
					runStart = col;
					runBand = b;
				}
			}
		}
		return out;
	}
};

export default mandelbrot;
