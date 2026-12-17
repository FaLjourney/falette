import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 10 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Layered pine silhouettes with mist drifting between them (catalog #94). */
const pineForest: PatternModule = {
	id: 'pine-forest',
	name: 'Pine Forest',
	category: 'landscape',
	params: { layers: LAYERS, density: DENSITY, softness: SOFTNESS },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const trees = Number(params.density);
		const mist = Number(params.softness) * 0.55;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			const depth = n === 1 ? 1 : i / (n - 1);
			const baseY = height * lerp(0.52, 1.04, depth);
			const treeH = height * lerp(0.1, 0.3, depth);
			const step = width / trees;
			// Seed: tree heights and offsets along this ridge.
			let d = `M0 ${num(height)} L0 ${num(baseY)}`;
			for (let t = 0; t < trees; t++) {
				const cx = (t + 0.5 + (2 * rng() - 1) * 0.3) * step;
				const h = treeH * lerp(0.65, 1.3, rng());
				const w = step * lerp(0.55, 0.95, rng());
				// One pine: three stacked triangles over a short trunk line.
				for (let tier = 0; tier < 3; tier++) {
					const ty = baseY - h * (tier / 3);
					const tw = w * (1 - tier * 0.24);
					d +=
						` L${num(cx - tw / 2)} ${num(ty)} L${num(cx)} ${num(ty - h / 2.4)} ` +
						`L${num(cx + tw / 2)} ${num(ty)}`;
				}
				d += ` L${num(cx + step / 2)} ${num(baseY)}`;
			}
			d += ` L${num(width)} ${num(baseY)} L${num(width)} ${num(height)} Z`;
			out += el('path', { d, fill: colors[i] });
			if (mist > 0.02 && i < n - 1)
				out += el('rect', {
					x: 0,
					y: baseY - treeH * 0.35,
					width,
					height: treeH * 0.5,
					fill: background,
					opacity: mist * (1 - depth * 0.6)
				});
		}
		return out;
	}
};

export default pineForest;
