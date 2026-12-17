import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Concentric rings around a seeded centre, innermost a solid dot. */
const circles: PatternModule = {
	id: 'circles',
	name: 'Circles',
	category: 'geometry',
	params: { layers: LAYERS, thickness: THICKNESS, focus: FOCUS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const thickness = Number(params.thickness);
		// Seed: size, centre height, and how ring spacing tapers inwards.
		const size = lerp(0.62, 0.92, rng());
		const cy = height * lerp(0.36, 0.58, rng());
		const taper = 2 * rng() - 1;
		const cx = width * Number(params.focus);
		const unit = Math.min(width, height);
		const maxR = (unit / 2) * size + Math.min(cx, width - cx) * 0.35;
		const weights = Array.from({ length: n }, (_, i) =>
			Math.max(0.35, 1 + taper * 0.55 * (1 - (2 * i) / Math.max(1, n - 1)))
		);
		const total = weights.reduce((sum, w) => sum + w, 0);
		let out = el('rect', { width, height, fill: background });
		let outer = maxR;
		for (let i = 0; i < n; i++) {
			const band = (maxR * weights[i]) / total;
			if (i === n - 1) {
				out += el('circle', { cx, cy, r: Math.max(1, outer), fill: colors[i] });
			} else {
				out += el('circle', {
					cx,
					cy,
					r: Math.max(1, outer - band / 2),
					fill: 'none',
					stroke: colors[i],
					'stroke-width': Math.max(1, band * thickness)
				});
			}
			outer -= band;
		}
		return out;
	}
};

export default circles;
