import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 60, max: 160, step: 10, default: 140 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.3, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.1, default: 0.4 };

const COLORS = 5;
const ITERATIONS = 60000;

interface Formula {
	kind: 'clifford' | 'dejong';
	a: number;
	b: number;
	c: number;
	d: number;
}

/**
 * Set koefisien yang terbukti membentuk attractor (bukan titik tetap atau
 * siklus pendek): Clifford x'=sin(a·y)+c·cos(a·x), y'=sin(b·x)+d·cos(b·y)
 * dan de Jong x'=sin(a·y)−cos(b·x), y'=sin(c·x)−cos(d·y). Seed memilih satu
 * set utuh, bukan mengacak koefisien bebas yang sering runtuh jadi bintik.
 */
const FORMULAS: readonly Formula[] = [
	{ kind: 'clifford', a: -1.4, b: 1.6, c: 1.0, d: 0.7 },
	{ kind: 'clifford', a: 1.7, b: 1.7, c: 0.6, d: 1.2 },
	{ kind: 'clifford', a: -1.7, b: 1.3, c: -0.1, d: -1.21 },
	{ kind: 'clifford', a: 1.6, b: -0.6, c: -1.2, d: 1.6 },
	{ kind: 'clifford', a: -1.8, b: -2.0, c: -0.5, d: -0.9 },
	{ kind: 'dejong', a: 1.4, b: -2.3, c: 2.4, d: -2.1 },
	{ kind: 'dejong', a: -2.24, b: 0.43, c: -0.65, d: -2.43 },
	{ kind: 'dejong', a: 2.01, b: -2.53, c: 1.61, d: -0.33 },
	{ kind: 'dejong', a: -2.7, b: -0.09, c: -0.86, d: -2.2 },
	{ kind: 'dejong', a: 1.641, b: 1.902, c: 0.316, d: 1.525 },
	{ kind: 'dejong', a: -0.827, b: -1.637, c: 1.659, d: -0.943 }
];

/** Titik-titik rumus Clifford/de Jong membentuk pusaran halus (catalog: strange-attractor). */
const strangeAttractor: PatternModule = {
	id: 'strange-attractor',
	name: 'Strange Attractor',
	category: 'math',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Kisi lebih kasar dan halo lebih terangkat supaya pusaran terbaca kecil.
	thumbParams: { density: 70, softness: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const softness = Number(params.softness);
		// Seed: rumus, putaran halus, cermin, dan urutan warna.
		const formula = FORMULAS[Math.floor(rng() * FORMULAS.length)];
		const angle = (rng() - 0.5) * 0.6;
		const mirror = rng() < 0.5 ? -1 : 1;
		const colorOffset = Math.floor(rng() * COLORS);
		const { kind, a, b, c, d } = formula;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);

		// Iterasi orbit; 200 langkah pertama dibuang supaya titik sudah
		// menempel di attractor, bukan masih berjalan menuju ke sana.
		let x = 0.1;
		let y = 0.1;
		const step = (): void => {
			const nx =
				kind === 'clifford'
					? Math.sin(a * y) + c * Math.cos(a * x)
					: Math.sin(a * y) - Math.cos(b * x);
			const ny =
				kind === 'clifford'
					? Math.sin(b * x) + d * Math.cos(b * y)
					: Math.sin(c * x) - Math.cos(d * y);
			x = nx;
			y = ny;
		};
		for (let i = 0; i < 200; i++) step();
		const points = new Float64Array(ITERATIONS * 2);
		let minX = Infinity;
		let maxX = -Infinity;
		let minY = Infinity;
		let maxY = -Infinity;
		for (let i = 0; i < ITERATIONS; i++) {
			step();
			const rx = mirror * (x * cos - y * sin);
			const ry = x * sin + y * cos;
			points[i * 2] = rx;
			points[i * 2 + 1] = ry;
			if (rx < minX) minX = rx;
			if (rx > maxX) maxX = rx;
			if (ry < minY) minY = ry;
			if (ry > maxY) maxY = ry;
		}

		// Kisi densitas: sisi terpanjang = density sel (maks 160×160), sel
		// dijaga persegi mengikuti aspek kanvas.
		const cols = width >= height ? density : Math.max(24, Math.round((density * width) / height));
		const rows = height > width ? density : Math.max(24, Math.round((density * height) / width));
		// Skala di antara seragam dan penuh-kanvas (pangkat 0,5): pusaran
		// mengisi potret/lanskap tanpa meregang sejauh aspeknya.
		const fillX = width / (maxX - minX);
		const fillY = height / (maxY - minY);
		const uniform = Math.min(fillX, fillY);
		const scaleX = uniform * Math.sqrt(fillX / uniform) * 0.94 * size;
		const scaleY = uniform * Math.sqrt(fillY / uniform) * 0.94 * size;
		const centerX = (minX + maxX) / 2;
		const centerY = (minY + maxY) / 2;
		const grid = new Float64Array(cols * rows);
		for (let i = 0; i < ITERATIONS; i++) {
			const px = width / 2 + (points[i * 2] - centerX) * scaleX;
			const py = height / 2 + (points[i * 2 + 1] - centerY) * scaleY;
			const gx = Math.floor((px / width) * cols);
			const gy = Math.floor((py / height) * rows);
			if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
			grid[gy * cols + gx]++;
		}

		// Blur 3×3 sekali: menghaluskan bintik hitungan dan menyatukan run.
		const blurred = new Float64Array(cols * rows);
		let maxDensity = 0;
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				let sum = 0;
				for (let dj = -1; dj <= 1; dj++) {
					for (let di = -1; di <= 1; di++) {
						const ii = i + di;
						const jj = j + dj;
						if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
						sum += grid[jj * cols + ii] * (di === 0 && dj === 0 ? 4 : di === 0 || dj === 0 ? 2 : 1);
					}
				}
				blurred[j * cols + i] = sum / 16;
				if (sum / 16 > maxDensity) maxDensity = sum / 16;
			}
		}

		// Densitas log dinormalkan lalu dikurvakan softness: makin lembut,
		// halo tipis makin terangkat dan ambang buang makin rendah. Pita
		// 0..4 = warna sekaligus opasitas, dari pinggir ke inti pusaran.
		const gamma = 1.15 - 0.7 * softness;
		const logMax = Math.log1p(maxDensity);
		const bands = new Int8Array(cols * rows);
		const buildBands = (minT: number): number => {
			let runs = 0;
			for (let j = 0; j < rows; j++) {
				let prev = -2;
				for (let i = 0; i < cols; i++) {
					const value = blurred[j * cols + i];
					let band = -1;
					if (value > 0) {
						const t = Math.pow(Math.log1p(value) / logMax, gamma);
						if (t >= minT)
							band = Math.min(COLORS - 1, Math.floor(((t - minT) / (1 - minT)) * COLORS));
					}
					bands[j * cols + i] = band;
					if (band >= 0 && band !== prev) runs++;
					prev = band;
				}
			}
			return runs;
		};
		let minT = 0.34 - 0.26 * softness;
		// Jaga elemen tetap di bawah 12.000: naikkan ambang bila run meledak.
		while (buildBands(minT) > 11000 && minT < 0.9) minT += 0.05;

		const cellW = width / cols;
		const cellH = height / rows;
		let out = el('rect', { width, height, fill: background });
		for (let j = 0; j < rows; j++) {
			let runStart = 0;
			let runBand = -1;
			for (let i = 0; i <= cols; i++) {
				const band = i < cols ? bands[j * cols + i] : -1;
				if (band === runBand) continue;
				if (runBand >= 0) {
					out += el('rect', {
						x: runStart * cellW,
						y: j * cellH,
						// +0,5 menutup celah rambut antar sel akibat pembulatan.
						width: (i - runStart) * cellW + 0.5,
						height: cellH + 0.5,
						fill: colors[(runBand + colorOffset) % COLORS],
						'fill-opacity': 0.32 + 0.17 * runBand
					});
				}
				runStart = i;
				runBand = band;
			}
		}
		return out;
	}
};

export default strangeAttractor;
