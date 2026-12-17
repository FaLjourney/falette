import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const ANGLE: NumberParamDef = { type: 'number', min: 15, max: 75, step: 1, default: 35 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.7 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Parallel diagonal bands crossing the whole canvas, seeded direction and taper. */
const diagonals: PatternModule = {
	id: 'diagonals',
	name: 'Diagonals',
	category: 'lines-flow',
	params: { layers: LAYERS, angle: ANGLE, thickness: THICKNESS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const thickness = Number(params.thickness);
		// Seed: lean direction, band taper, and sideways shift of the stack.
		const lean = rng() < 0.5 ? 1 : -1;
		const taper = 2 * rng() - 1;
		const shift = lerp(-0.25, 0.25, rng());
		const theta = (Number(params.angle) * Math.PI) / 180;
		// Direction along the bands and the normal across them.
		const dx = Math.cos(theta);
		const dy = lean * Math.sin(theta);
		const nx = -dy;
		const ny = dx;
		const diag = Math.hypot(width, height);
		const span = width * Math.abs(nx) + height * Math.abs(ny);
		const weights = Array.from({ length: n }, (_, i) =>
			Math.max(0.35, 1 + taper * 0.6 * (1 - (2 * i) / Math.max(1, n - 1)))
		);
		const total = weights.reduce((sum, w) => sum + w, 0);
		let out = el('rect', { width, height, fill: background });
		let edge = -span / 2 + shift * (span / n);
		for (let i = 0; i < n; i++) {
			const band = (span * weights[i]) / total;
			const half = (band * thickness) / 2;
			const mid = edge + band / 2;
			const cx = width / 2 + nx * mid;
			const cy = height / 2 + ny * mid;
			const points = [
				[cx - dx * diag - nx * half, cy - dy * diag - ny * half],
				[cx + dx * diag - nx * half, cy + dy * diag - ny * half],
				[cx + dx * diag + nx * half, cy + dy * diag + ny * half],
				[cx - dx * diag + nx * half, cy - dy * diag + ny * half]
			]
				.map(([x, y]) => `${num(x)},${num(y)}`)
				.join(' ');
			out += el('polygon', { points, fill: colors[i] });
			edge += band;
		}
		return out;
	}
};

export default diagonals;
