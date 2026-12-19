import { circleEl } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 30, max: 240, step: 10, default: 90 };
const SIZE: NumberParamDef = { type: 'number', min: 0.06, max: 0.28, step: 0.02, default: 0.14 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
// Calon posisi per lingkaran; dibatasi supaya usaha packing tetap ringan
// walau kerapatan maksimum.
const CANDIDATES = 24;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Placed {
	x: number;
	y: number;
	r: number;
}

/** Lingkaran beragam ukuran memenuhi bidang tanpa tumpang tindih. */
const circlePacking: PatternModule = {
	id: 'circle-packing',
	name: 'Circle Packing',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Lebih sedikit dan lebih besar di thumbnail supaya packing-nya terbaca.
	thumbParams: { density: 50, size: 0.2, spread: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const target = Math.round(Number(params.density));
		const unit = Math.min(width, height);
		const maxR = unit * Number(params.size);
		const minR = unit * 0.007;
		const gap = unit * 0.006;
		// Spread mengatur rentang ukuran: 0 nyaris seragam (terkecil separuh
		// terbesar), 1 sangat beragam (terkecil seperduapuluh terbesar).
		const minRatio = Math.exp(lerp(Math.log(0.5), Math.log(0.05), Number(params.spread)));
		const colorOffset = Math.floor(rng() * COLORS);

		// Jari-jari menurun secara geometris dari terbesar ke terkecil, lalu
		// diurutkan supaya lingkaran besar menempati bidang lebih dulu dan
		// yang kecil mengisi celah sisanya.
		const radii: number[] = [];
		for (let i = 0; i < target; i++) {
			const t = target === 1 ? 0 : i / (target - 1);
			const jitter = 0.78 + rng() * 0.22;
			radii.push(Math.max(minR, maxR * Math.pow(minRatio, t) * jitter));
		}
		radii.sort((a, b) => b - a);

		const placed: Placed[] = [];
		for (const desired of radii) {
			// Pusat boleh mendekati tepi sampai sebagian lingkaran terpotong
			// bingkai, tetapi tidak sampai separuhnya hilang.
			const inset = desired * 0.35;
			let bestX = inset;
			let bestY = inset;
			let bestClear = -Infinity;
			for (let k = 0; k < CANDIDATES; k++) {
				const x = inset + rng() * Math.max(0, width - inset * 2);
				const y = inset + rng() * Math.max(0, height - inset * 2);
				let clear = Infinity;
				for (const c of placed) {
					clear = Math.min(clear, Math.hypot(x - c.x, y - c.y) - c.r);
					// Calon ini sudah tidak mungkin mengalahkan yang terbaik.
					if (clear <= bestClear) break;
				}
				if (clear > bestClear) {
					bestClear = clear;
					bestX = x;
					bestY = y;
				}
			}
			// Mengecil secukupnya agar muat di celah terbesar yang ditemukan,
			// tetapi jangan sampai jauh di bawah ukuran yang direncanakan;
			// celah sempit dibiarkan jadi latar supaya bidang tetap bernapas.
			const r = Math.min(desired, bestClear - gap);
			if (r >= Math.max(minR, desired * 0.45)) placed.push({ x: bestX, y: bestY, r });
		}

		let out = el('rect', { width, height, fill: background });
		placed.forEach((c, i) => {
			out += circleEl(c.x, c.y, c.r, width, height, {
				fill: colors[(colorOffset + i * 2) % COLORS]
			});
		});
		return out;
	}
};

export default circlePacking;
