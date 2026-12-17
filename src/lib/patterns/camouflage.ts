import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.1, max: 0.5, step: 0.05, default: 0.25 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const VERTICES = 9;

/** Overlapping organic blotches in five colours, like camouflage cloth. */
const camouflage: PatternModule = {
	id: 'camouflage',
	name: 'Camouflage',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, curve: CURVE },
	// Bercak lebih besar dan sedikit di thumbnail supaya lapisannya terbaca.
	thumbParams: { density: 4, size: 0.34 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const curve = Number(params.curve);
		const base = size * Math.min(width, height);
		let out = el('rect', { width, height, fill: background });
		// Satu lapisan per warna; lapisan belakangan sedikit lebih kecil
		// supaya bercaknya bertumpuk seperti kain kamuflase, bukan confetti.
		for (let layer = 0; layer < COLORS; layer++) {
			const layerScale = 1 - layer * 0.08;
			for (let i = 0; i < density; i++) {
				// Seed: posisi, ukuran, kemiringan, dan lekuk tiap bercak.
				const cx = (rng() * 1.2 - 0.1) * width;
				const cy = (rng() * 1.2 - 0.1) * height;
				const radius = base * layerScale * (0.65 + rng() * 0.7);
				const stretch = 0.65 + rng() * 0.9;
				const rotation = rng() * Math.PI;
				const cos = Math.cos(rotation);
				const sin = Math.sin(rotation);
				const points: [number, number][] = [];
				for (let v = 0; v < VERTICES; v++) {
					const angle = (v / VERTICES) * Math.PI * 2;
					const r = radius * (1 + (rng() - 0.5) * curve * 0.9);
					const lx = Math.cos(angle) * r * stretch;
					const ly = (Math.sin(angle) * r) / stretch;
					points.push([cx + lx * cos - ly * sin, cy + lx * sin + ly * cos]);
				}
				// Kurva kuadratik lewat titik tengah antar-sudut: tepi mulus
				// tanpa sudut tajam, tetap satu path tertutup per bercak.
				const mid = (a: [number, number], b: [number, number]) =>
					`${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2)}`;
				let d = `M${mid(points[VERTICES - 1], points[0])}`;
				for (let v = 0; v < VERTICES; v++) {
					const p = points[v];
					d += ` Q${num(p[0])} ${num(p[1])} ${mid(p, points[(v + 1) % VERTICES])}`;
				}
				out += el('path', { d: `${d} Z`, fill: colors[layer] });
			}
		}
		return out;
	}
};

export default camouflage;
