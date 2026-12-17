import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

// Kelipatan lima supaya tiap warna muncul sama sering di satu putaran dan
// tidak ada jahitan warna di tempat sudut melompat dari +π ke −π.
const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 20, step: 5, default: 10 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 2, step: 0.1, default: 1.1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const MAX_CELLS = 128;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Seeded value-noise lattice, sampled with smoothstep interpolation. */
function makeNoise(rng: () => number, size: number) {
	const values = Array.from({ length: size * size }, () => rng() * 2 - 1);
	return (x: number, y: number) => {
		const ix = Math.floor(x);
		const iy = Math.floor(y);
		const fx = x - ix;
		const fy = y - iy;
		const sx = fx * fx * (3 - 2 * fx);
		const sy = fy * fy * (3 - 2 * fy);
		const at = (i: number, j: number) =>
			values[clamp(j, 0, size - 1) * size + clamp(i, 0, size - 1)];
		const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx;
		const bottom = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx;
		return top * (1 - sy) + bottom * sy;
	};
}

/** Spiral warna-warni yang tepinya meresap seperti kain celup ikat. */
const tieDye: PatternModule = {
	id: 'tie-dye',
	name: 'Tie-Dye',
	category: 'organic',
	params: { density: DENSITY, curve: CURVE, softness: SOFTNESS },
	// Lengan sedikit dan besar di thumbnail supaya spiralnya terbaca kecil.
	thumbParams: { density: 5, curve: 1.3, softness: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const curve = Number(params.curve);
		const softness = Number(params.softness);
		const minDim = Math.min(width, height);
		const halfMin = minDim / 2;

		// Seed: pusat spiral, regangan elips, arah putar, putaran awal,
		// geseran warna, lalu dua lapisan noise untuk resapan tepi.
		const cx = width * (0.44 + rng() * 0.12);
		const cy = height * (0.42 + rng() * 0.16);
		const stretch = 0.92 + rng() * 0.16;
		const direction = rng() < 0.5 ? -1 : 1;
		const rotation = rng();
		const colorOffset = Math.floor(rng() * COLORS);
		const noiseCoarse = makeNoise(rng, 20);
		const noiseFine = makeNoise(rng, 40);

		// Garis latar tipis di tiap batas warna: bagian kain yang tidak
		// terjangkau celupan. Makin lunak, makin lebar dan makin meresap.
		const gap = 0.04 + softness * 0.1;
		const bleed = softness * 1.7;

		const maxDim = Math.max(width, height);
		const cols = Math.max(16, Math.round((MAX_CELLS * width) / maxDim));
		const rows = Math.max(16, Math.round((MAX_CELLS * height) / maxDim));
		const cellW = width / cols;
		const cellH = height / rows;
		// Tumpang-tindih seujung rambut supaya antar-sel tidak muncul garis.
		const eps = Math.min(cellW, cellH) * 0.03;

		const paths = new Array<string>(COLORS).fill('');
		for (let row = 0; row < rows; row++) {
			const y = (row + 0.5) * cellH;
			let runStart = 0;
			let runColor = -2;
			const flush = (end: number) => {
				if (runColor < 0) return;
				const x = runStart * cellW;
				const w = (end - runStart) * cellW + eps;
				paths[runColor] +=
					`M${num(x)} ${num(row * cellH)}h${num(w)}v${num(cellH + eps)}h${num(-w)}Z`;
			};
			for (let col = 0; col <= cols; col++) {
				let color = -1;
				if (col < cols) {
					const x = (col + 0.5) * cellW;
					const dx = (x - cx) / stretch;
					const dy = (y - cy) * stretch;
					const r = Math.hypot(dx, dy);
					const turns = Math.atan2(dy, dx) / (Math.PI * 2);
					// Fase spiral: sektor sudut yang terpuntir makin jauh dari
					// pusat, digeser noise supaya batasnya meresap tidak rata.
					// Resapan diredam di dekat pusat agar kincirnya tetap utuh.
					const noise =
						0.68 * noiseCoarse((x / minDim) * 2.4, (y / minDim) * 2.4) +
						0.32 * noiseFine((x / minDim) * 5.5, (y / minDim) * 5.5);
					const damp = r / (r + halfMin * 0.1);
					const phase =
						density * (direction * (turns + curve * 0.5 * (r / halfMin)) + rotation) +
						noise * bleed * damp;
					const band = Math.floor(phase);
					if (phase - band >= gap) {
						color = (((band + colorOffset) % COLORS) + COLORS) % COLORS;
					}
				}
				if (color !== runColor) {
					flush(col);
					runStart = col;
					runColor = color;
				}
			}
		}

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (paths[i]) out += el('path', { d: paths[i], fill: colors[i] });
		}
		return out;
	}
};

export default tieDye;
