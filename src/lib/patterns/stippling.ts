import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 10, max: 32, step: 1, default: 18 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.65 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const MAX_CANDIDATES = 3400;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Pointillist dots whose density and size follow a soft tonal field. */
const stippling: PatternModule = {
	id: 'stippling',
	name: 'Stippling',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Titik lebih besar dan jarang di thumbnail supaya gradasi gelap-terangnya terbaca.
	thumbParams: { density: 12, size: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const softness = Number(params.softness);
		const short = Math.min(width, height);
		// Seed: posisi dua pusat nada dan arah geser pusat kedua.
		const fx = width * lerp(0.28, 0.72, rng());
		const fy = height * lerp(0.28, 0.72, rng());
		const angle = rng() * Math.PI * 2;
		const reach = lerp(0.22, 0.5, rng());
		const gx = fx + Math.cos(angle) * short * reach;
		const gy = fy + Math.sin(angle) * short * reach;
		const sigma = short * lerp(0.16, 0.62, softness);

		// Sel persegi dari sisi pendek; diperbesar bila rasio ekstrem agar
		// jumlah elemen tetap di bawah batas berapa pun ukurannya.
		let cell = short / density;
		let cols = Math.ceil(width / cell);
		let rows = Math.ceil(height / cell);
		if (cols * rows > MAX_CANDIDATES) {
			cell *= Math.sqrt((cols * rows) / MAX_CANDIDATES);
			cols = Math.ceil(width / cell);
			rows = Math.ceil(height / cell);
		}

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: jitter posisi dan keputusan tampil tiap titik.
				const jx = (rng() - 0.5) * 0.7;
				const jy = (rng() - 0.5) * 0.7;
				const keep = rng();
				const x = (col + 0.5 + jx) * cell;
				const y = (row + 0.5 + jy) * cell;
				// Medan nada: bukit utama ditambah bukit pendamping yang lebih
				// kecil, jadi gelap-terangnya asimetris, bukan lingkaran sempurna.
				const d1 = Math.hypot(x - fx, y - fy) / sigma;
				const d2 = Math.hypot(x - gx, y - gy) / (sigma * 0.55);
				const tone = clamp01(Math.exp(-d1 * d1 * 0.5) + 0.55 * Math.exp(-d2 * d2 * 0.5));
				// Di daerah terang titik jarang; di daerah gelap hampir semua tampil.
				if (keep > 0.06 + 0.94 * Math.pow(tone, 1.4)) continue;
				const r = Math.max(0.6, cell * 0.5 * size * lerp(0.3, 1, tone));
				// Warna mengikuti pita nada, dari terang di tepi ke gelap di pusat.
				const band = Math.min(COLORS - 1, Math.floor(tone * COLORS));
				out += el('circle', { cx: x, cy: y, r, fill: colors[band] });
			}
		}
		return out;
	}
};

export default stippling;
