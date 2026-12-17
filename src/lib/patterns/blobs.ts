import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 8, step: 1, default: 4 };
const SIZE: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Organic bezier blobs whose anchor points the seed pushes around (catalog #4). */
const blobs: PatternModule = {
	id: 'blobs',
	name: 'Blobs',
	category: 'organic',
	params: { layers: LAYERS, size: SIZE, softness: SOFTNESS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const size = Number(params.size);
		const wobble = lerp(0.08, 0.45, Number(params.softness));
		const unit = Math.min(width, height);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			// Seed: blob centre, base radius, and the push on every anchor point.
			const cx = lerp(0.15, 0.85, rng()) * width;
			const cy = lerp(0.15, 0.85, rng()) * height;
			const base = unit * size * lerp(0.3, 0.62, rng());
			const anchors = 7;
			const pts = Array.from({ length: anchors }, (_, k) => {
				const angle = (k / anchors) * Math.PI * 2;
				const r = base * (1 + wobble * (2 * rng() - 1));
				return [
					cx + Math.cos(angle) * r,
					cy + Math.sin(angle) * r * (height / Math.max(width, height) + 0.35)
				] as const;
			});
			// Smooth closed curve through the midpoints, anchors as control points.
			const mid = (a: readonly number[], b: readonly number[]) =>
				[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
			let d = `M${num(mid(pts[anchors - 1], pts[0])[0])} ${num(mid(pts[anchors - 1], pts[0])[1])}`;
			for (let k = 0; k < anchors; k++) {
				const m = mid(pts[k], pts[(k + 1) % anchors]);
				d += ` Q${num(pts[k][0])} ${num(pts[k][1])} ${num(m[0])} ${num(m[1])}`;
			}
			out += el('path', { d: `${d} Z`, fill: colors[i], opacity: 0.92 });
		}
		return out;
	}
};

export default blobs;
