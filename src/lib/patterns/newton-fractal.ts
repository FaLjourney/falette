import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 56, max: 130, step: 2, default: 108 };
const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.65, max: 1.6, step: 0.05, default: 1 };

const COLORS = 5;
const MAX_ITER = 40;

interface RunRect {
	group: number;
	start: number;
	end: number;
	top: number;
	rows: number;
}

/**
 * Newton fractal: every point of the complex plane is iterated with
 * Newton's method for z^p - 1 (p = 3, 4 or 5 from the seed) and coloured
 * by the root it converges to; the iteration count becomes sharp opacity
 * bands, so basin boundaries fringe into fractal filaments.
 */
const newtonFractal: PatternModule = {
	id: 'newton-fractal',
	name: 'Newton Fractal',
	category: 'math',
	params: { density: DENSITY, layers: LAYERS, size: SIZE },
	// Kisi lebih kasar dan pandangan lebih lebar supaya cekungan akarnya
	// terbaca di thumbnail, bukan bintik pita.
	thumbParams: { density: 64, layers: 5, size: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		// Kisi dibatasi 130 sel pada sisi terpanjang; sisi lain mengikuti
		// aspek kanvas supaya selnya tetap mendekati bujur sangkar.
		const longest = Math.min(130, Math.max(8, Math.round(Number(params.density))));
		const cols = width >= height ? longest : Math.max(8, Math.round((longest * width) / height));
		const rows = height > width ? longest : Math.max(8, Math.round((longest * height) / width));
		const cellW = width / cols;
		const cellH = height / rows;

		// Seed: pangkat polinomial, putaran, geseran pusat, zoom, dan
		// urutan warna. Jumlah tarikan tetap apa pun parameternya, jadi
		// mengubah parameter tidak mengacak ulang komposisi seed.
		const power = 3 + Math.floor(rng() * 3);
		const rotation = rng() * Math.PI * 2;
		const centreRe = (rng() - 0.5) * 0.36;
		const centreIm = (rng() - 0.5) * 0.36;
		const zoomJitter = 0.88 + rng() * 0.28;
		const colorOffset = Math.floor(rng() * COLORS);

		// Setengah rentang bidang kompleks pada sisi terpendek kanvas;
		// size besar berarti mendekat ke pusat fraktal.
		const extent = (1.5 / Number(params.size)) * zoomJitter;
		const scale = (2 * extent) / Math.min(width, height);
		const cos = Math.cos(rotation);
		const sin = Math.sin(rotation);

		const rootRe: number[] = [];
		const rootIm: number[] = [];
		for (let k = 0; k < power; k++) {
			rootRe.push(Math.cos((2 * Math.PI * k) / power));
			rootIm.push(Math.sin((2 * Math.PI * k) / power));
		}

		// Satu path per pasangan warna+pita; run sel segrup yang berurutan
		// digabung mendatar dan diteruskan tegak selama bentuknya sama.
		const paths: string[] = Array.from({ length: COLORS * layers }, () => '');
		const bleedX = Math.min(0.75, cellW * 0.05);
		const bleedY = Math.min(0.75, cellH * 0.05);
		const flush = (rect: RunRect): void => {
			const x = rect.start * cellW;
			const y = rect.top * cellH;
			const w = (rect.end - rect.start) * cellW + bleedX;
			const h = rect.rows * cellH + bleedY;
			paths[rect.group] += `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`;
		};
		let active = new Map<string, RunRect>();

		for (let row = 0; row < rows; row++) {
			const dy = (row + 0.5) * cellH - height / 2;
			// Grup tiap sel baris ini: indeks warna * layers + pita, -1 bila
			// tidak konvergen (dibiarkan warna latar sebagai filamen batas).
			const groups = new Int16Array(cols).fill(-1);
			for (let col = 0; col < cols; col++) {
				const dx = (col + 0.5) * cellW - width / 2;
				// Sumbu imajiner ke atas, berlawanan arah y layar.
				let zr = centreRe + (dx * cos + dy * sin) * scale;
				let zi = centreIm + (dx * sin - dy * cos) * scale;
				let root = -1;
				let iter = 0;
				for (; iter < MAX_ITER; iter++) {
					let nearest = Infinity;
					for (let k = 0; k < power; k++) {
						const dr = zr - rootRe[k];
						const di = zi - rootIm[k];
						const dist = dr * dr + di * di;
						if (dist < nearest) {
							nearest = dist;
							root = k;
						}
					}
					if (nearest < 0.0001) break;
					// Langkah Newton z^p - 1: z <- z(p-1)/p + 1/(p z^(p-1)).
					let pr = zr;
					let pi = zi;
					for (let e = 1; e < power - 1; e++) {
						const nextRe = pr * zr - pi * zi;
						pi = pr * zi + pi * zr;
						pr = nextRe;
					}
					const denom = power * (pr * pr + pi * pi);
					if (denom < 1e-12) {
						root = -1;
						break;
					}
					zr = (zr * (power - 1)) / power + pr / denom;
					zi = (zi * (power - 1)) / power - pi / denom;
					if (!Number.isFinite(zr) || !Number.isFinite(zi)) {
						root = -1;
						break;
					}
				}
				if (root < 0 || iter >= MAX_ITER) continue;
				// Pita tajam dari jumlah iterasi: cepat konvergen pekat di
				// sekitar akar, lambat memucat ke arah batas cekungan.
				const band = Math.min(layers - 1, Math.max(0, Math.floor(((iter - 1) * layers) / 13)));
				groups[col] = ((root + colorOffset) % COLORS) * layers + band;
			}

			const next = new Map<string, RunRect>();
			let col = 0;
			while (col < cols) {
				const group = groups[col];
				if (group < 0) {
					col++;
					continue;
				}
				const start = col;
				while (col < cols && groups[col] === group) col++;
				const key = `${group}:${start}:${col}`;
				const carried = active.get(key);
				if (carried) {
					carried.rows++;
					next.set(key, carried);
					active.delete(key);
				} else {
					next.set(key, { group, start, end: col, top: row, rows: 1 });
				}
			}
			for (const rect of active.values()) flush(rect);
			active = next;
		}
		for (const rect of active.values()) flush(rect);

		let out = el('rect', { width, height, fill: background });
		for (let color = 0; color < COLORS; color++) {
			for (let band = 0; band < layers; band++) {
				const d = paths[color * layers + band];
				if (!d) continue;
				const opacity = 1 - (0.6 * band) / (layers - 1);
				out += el('path', { d, fill: colors[color], opacity });
			}
		}
		return out;
	}
};

export default newtonFractal;
