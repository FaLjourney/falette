import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 8, max: 28, step: 1, default: 16 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 6, step: 0.5, default: 2.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const path = (points: readonly (readonly [number, number])[]) =>
	points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join(' ');

/** A perspective wireframe mesh rising and falling like a digital terrain map. */
const wireframeTerrain: PatternModule = {
	id: 'wireframe-terrain',
	name: 'Wireframe Terrain',
	category: 'landscape',
	params: { density: DENSITY, amplitude: AMPLITUDE, frequency: FREQUENCY },
	// Jaring lebih renggang dan bukit lebih tinggi supaya terbaca di thumbnail.
	thumbParams: { density: 10, amplitude: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const amplitude = Number(params.amplitude);
		const frequency = Number(params.frequency);
		const minDim = Math.min(width, height);

		// Seed: horizon height, ripple phases, and where the hills sit.
		const horizon = height * lerp(0.26, 0.36, rng());
		const phase = rng() * Math.PI * 2;
		const swellPhase = rng() * Math.PI * 2;
		const peaks = Array.from({ length: 4 }, (_, i) => ({
			x: lerp(0.08, 0.92, rng()),
			y: lerp(0.05, 0.95, rng()),
			sigma: lerp(0.15, 0.3, rng()),
			// Tiga bukit dan satu lembah supaya permukaannya tidak monoton.
			mag: i === 3 ? -0.55 : lerp(0.55, 1, rng())
		}));

		// Ketinggian ternormalisasi kira-kira -1..1; tanh menjaga puncak
		// yang bertumpuk tidak meledak keluar kanvas pada amplitude maksimum.
		const elevation = (u: number, v: number) => {
			let sum = 0.22 * Math.sin(Math.PI * (u * 1.2 + v * 0.4) + swellPhase);
			sum += 0.16 * Math.sin(2 * Math.PI * frequency * (u * 0.85 + v * 0.55) + phase);
			for (const peak of peaks) {
				const du = u - peak.x;
				const dv = (v - peak.y) * 0.8;
				sum += peak.mag * Math.exp((-(du * du + dv * dv) * frequency) / (2 * peak.sigma ** 2));
			}
			return Math.tanh(sum * 0.95);
		};

		// Proyeksi perspektif sederhana: v=0 di horizon yang sempit dan rapat,
		// v=1 di latar depan yang melebar melewati tepi bawah kanvas.
		const project = (u: number, v: number): [number, number] => {
			const spread = lerp(0.58, 1.78, v ** 1.15);
			const x = width / 2 + (u - 0.5) * width * spread;
			const base = horizon + (height * 1.08 - horizon) * v ** 1.65;
			const lift = elevation(u, v) * amplitude * minDim * 0.34 * lerp(0.35, 1, v);
			return [x, base - lift];
		};

		let out = el('rect', { width, height, fill: background });

		// Garis memanjang dulu, samar, supaya baris melintang tetap yang utama.
		const cols = Math.min(48, Math.max(7, Math.round(density * (width / height) * 0.9)));
		const colWidth = Math.max(0.7, minDim * 0.0014);
		for (let col = 0; col < cols; col++) {
			const u = col / (cols - 1);
			const points = Array.from({ length: 49 }, (_, i) => project(u, i / 48));
			out += el('path', {
				d: path(points),
				fill: 'none',
				stroke: colors[Math.min(COLORS - 1, Math.floor(u * COLORS))],
				'stroke-width': colWidth,
				'stroke-opacity': 0.34,
				'stroke-linejoin': 'round'
			});
		}

		// Baris melintang: warna mengikuti kedalaman, makin dekat makin
		// tebal dan pekat, seperti peta digital yang mendekat ke penonton.
		for (let row = 0; row < density; row++) {
			const v = row / (density - 1);
			const points = Array.from({ length: 65 }, (_, i) => project(i / 64, v));
			out += el('path', {
				d: path(points),
				fill: 'none',
				stroke: colors[Math.min(COLORS - 1, Math.floor(v * COLORS))],
				'stroke-width': Math.max(0.8, minDim * 0.0016 * lerp(0.6, 1.9, v)),
				'stroke-opacity': Number(lerp(0.4, 0.95, v).toFixed(2)),
				'stroke-linejoin': 'round',
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default wireframeTerrain;
