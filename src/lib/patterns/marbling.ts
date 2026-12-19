import { polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 36, step: 1, default: 18 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;

/**
 * Warna mengalir berpilin seperti kertas marmer: pita-pita warna tipis
 * yang digelombangkan lalu diputar oleh beberapa pusaran (vortex) acak
 * dari seed, sehingga batas antarwarna melengkung dan berpilin.
 */
const marbling: PatternModule = {
	id: 'marbling',
	name: 'Marbling',
	category: 'organic',
	params: { density: DENSITY, curve: CURVE, amplitude: AMPLITUDE },
	// Pita lebih sedikit dan pilinan lebih kuat di thumbnail agar terbaca.
	thumbParams: { density: 10, curve: 0.7, amplitude: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const bands = Math.round(Number(params.density));
		const curve = Number(params.curve);
		const amplitude = Number(params.amplitude);
		const minDim = Math.min(width, height);
		// Pita digambar melewati tepi kanvas supaya pilinan tidak membuka celah latar.
		const margin = minDim * 0.45;
		const spanY = height + margin * 2;
		const x0 = -margin;
		const x1 = width + margin;

		// Seed: pusaran pemilin, fase gelombang, ketebalan tiap pita, urutan warna.
		const vortices = Array.from({ length: 4 + Math.floor(rng() * 3) }, () => ({
			cx: width * (0.1 + rng() * 0.8),
			cy: height * (0.1 + rng() * 0.8),
			r: minDim * (0.22 + rng() * 0.16),
			spin: (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.7)
		}));
		const phase = rng() * Math.PI * 2;
		const phase2 = rng() * Math.PI * 2;
		const weights = Array.from({ length: bands }, () => 0.45 + rng() * 1.15);
		const weightSum = weights.reduce((sum, w) => sum + w, 0);
		const colorOffset = Math.floor(rng() * COLORS);

		// Batas atas tiap pita (plus batas bawah pita terakhir).
		const edges: number[] = [-margin];
		for (const w of weights) edges.push(edges[edges.length - 1] + (spanY * w) / weightSum);
		const bandH = spanY / bands;
		const wave = amplitude * Math.min(bandH * 1.4, minDim * 0.16);

		/** Titik batas pita setelah digelombangkan dan dipilin pusaran. */
		const warp = (x: number, y: number): [number, number] => {
			let px = x;
			let py =
				y +
				wave * Math.sin((x / width) * Math.PI * 3 + (y / height) * Math.PI * 2.4 + phase) +
				wave * 0.45 * Math.sin((x / width) * Math.PI * 7 - (y / height) * Math.PI * 3 + phase2);
			for (const v of vortices) {
				const dx = px - v.cx;
				const dy = py - v.cy;
				const falloff = Math.exp(-(dx * dx + dy * dy) / (v.r * v.r));
				const theta = curve * v.spin * 1.8 * falloff;
				if (theta === 0) continue;
				const cos = Math.cos(theta);
				const sin = Math.sin(theta);
				px = v.cx + dx * cos - dy * sin;
				py = v.cy + dx * sin + dy * cos;
			}
			return [px, py];
		};

		const steps = Math.max(40, Math.min(96, Math.round(width / 16)));
		const edgePoints = (y: number, reverse: boolean): Point[] => {
			const points: Point[] = [];
			for (let i = 0; i <= steps; i++) {
				const t = reverse ? 1 - i / steps : i / steps;
				points.push(warp(x0 + (x1 - x0) * t, y));
			}
			return points;
		};

		let out = el('rect', { width, height, fill: background });
		for (let band = 0; band < bands; band++) {
			// Poligon pita (tepi atas maju, tepi bawah mundur) dipotong eksak di
			// tepi kanvas oleh polygonEl; bagian margin di luar tidak ikut tergambar.
			const points = [...edgePoints(edges[band], false), ...edgePoints(edges[band + 1], true)];
			out += polygonEl(points, width, height, {
				fill: colors[(band + colorOffset) % COLORS]
			});
		}
		return out;
	}
};

export default marbling;
