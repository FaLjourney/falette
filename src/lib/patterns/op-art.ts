import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 9 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

type Point = [number, number];

/** Alternating squares warped outward around a focus, bulging like a lens. */
const opArt: PatternModule = {
	id: 'op-art',
	name: 'Op Art',
	category: 'geometry',
	params: { density: DENSITY, curve: CURVE, focus: FOCUS },
	// Kotak lebih besar di thumbnail supaya tonjolannya terbaca.
	thumbParams: { density: 6, curve: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const curve = Number(params.curve);
		// Seed: tinggi titik fokus, lebar tonjolan, fase papan catur, geser warna.
		const cx = width * Number(params.focus);
		const cy = height * lerp(0.42, 0.58, rng());
		const radius = Math.min(width, height) * 0.55 * lerp(0.85, 1.15, rng());
		const phase = rng() < 0.5 ? 0 : 1;
		const colorOffset = Math.floor(rng() * COLORS);
		// Kotak tetap persegi di potret maupun lanskap: density menghitung
		// sisi terpendek, grid dipusatkan dan meluber sedikit di sisi panjang.
		const step = Math.min(width, height) / density;
		const cols = Math.ceil(width / step);
		const rows = Math.ceil(height / step);
		const originX = (width - cols * step) / 2;
		const originY = (height - rows * step) / 2;
		// Tonjolan lensa: titik didorong menjauhi fokus, terkuat di dekatnya
		// dan memudar ke tepi. Faktor maksimum dijaga di bawah titik lipat
		// (turunan radial tetap positif), jadi grid tidak pernah terbalik.
		const strength = curve * 0.9;
		const warp = (x: number, y: number): Point => {
			const dx = x - cx;
			const dy = y - cy;
			const falloff = Math.exp(-(dx * dx + dy * dy) / (radius * radius));
			const scale = 1 + strength * falloff;
			return [cx + dx * scale, cy + dy * scale];
		};
		// Tepi sel sebagai kurva kuadratik yang melewati titik tengah
		// ter-warp, supaya garis grid melengkung halus, bukan patah di sudut.
		const edge = (from: Point, mid: Point, to: Point) =>
			`Q${num(2 * mid[0] - (from[0] + to[0]) / 2)} ${num(2 * mid[1] - (from[1] + to[1]) / 2)} ` +
			`${num(to[0])} ${num(to[1])}`;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Berselang-seling: separuh kotak adalah latar itu sendiri.
				if ((col + row + phase) % 2 !== 0) continue;
				const x = originX + col * step;
				const y = originY + row * step;
				const half = step / 2;
				const tl = warp(x, y);
				const tr = warp(x + step, y);
				const br = warp(x + step, y + step);
				const bl = warp(x, y + step);
				const d =
					`M${num(tl[0])} ${num(tl[1])} ` +
					`${edge(tl, warp(x + half, y), tr)} ` +
					`${edge(tr, warp(x + step, y + half), br)} ` +
					`${edge(br, warp(x + half, y + step), bl)} ` +
					`${edge(bl, warp(x, y + half), tl)} Z`;
				// Warna berputar mengikuti diagonal, jadi kelima warna muncul
				// merata tanpa mengacak kontras papan caturnya.
				const color = colors[(((col - row + colorOffset) % COLORS) + COLORS) % COLORS];
				out += el('path', { d, fill: color });
			}
		}
		return out;
	}
};

export default opArt;
