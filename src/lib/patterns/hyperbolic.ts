import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 5, max: 9, step: 1, default: 7 };
const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 10, step: 1, default: 6 };
const CURVE: NumberParamDef = { type: 'number', min: 0.4, max: 2, step: 0.1, default: 1.2 };

const COLORS = 5;

/** Tiles shrinking toward the rim of a disc, Escher's Circle Limit style. */
const hyperbolic: PatternModule = {
	id: 'hyperbolic',
	name: 'Hyperbolic',
	category: 'math',
	params: { layers: LAYERS, density: DENSITY, curve: CURVE },
	// Cincin lebih sedikit di thumbnail supaya ubin tepinya tetap terbaca.
	thumbParams: { layers: 6, density: 5, curve: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const density = Number(params.density);
		const curve = Number(params.curve);
		const radius = Math.min(width, height) * 0.465;
		// Seed: where the disc sits along the long axis, its turn, and colour phase.
		const cx = width / 2 + (rng() * 2 - 1) * Math.max(0, width / 2 - radius) * 0.7;
		const cy = height / 2 + (rng() * 2 - 1) * Math.max(0, height / 2 - radius) * 0.7;
		const start = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		// Equal steps in hyperbolic depth map through tanh, so each ring is
		// thinner than the one inside it and they crowd against the rim.
		const bound = (i: number) => (radius * Math.tanh((curve * i) / layers)) / Math.tanh(curve);
		const point = (r: number, angle: number) =>
			`${num(cx + Math.cos(angle) * r)} ${num(cy + Math.sin(angle) * r)}`;
		const grout = Math.max(1, radius * 0.007);
		let out = el('rect', { width, height, fill: background });
		out += el('circle', {
			cx,
			cy,
			r: bound(1),
			fill: colors[colorOffset],
			stroke: background,
			'stroke-width': grout
		});
		for (let ring = 1; ring < layers; ring++) {
			const inner = bound(ring);
			const outer = bound(ring + 1);
			// Segments double every second ring, roughly keeping pace with the
			// shrinking ring thickness so tiles stay squarish toward the edge.
			const segments = density * 2 ** Math.floor(ring / 2);
			const step = (Math.PI * 2) / segments;
			const turn = start + (ring % 2) * (step / 2);
			for (let j = 0; j < segments; j++) {
				const a0 = turn + j * step;
				const a1 = a0 + step;
				const d =
					`M${point(outer, a0)} A${num(outer)} ${num(outer)} 0 0 1 ${point(outer, a1)}` +
					` L${point(inner, a1)} A${num(inner)} ${num(inner)} 0 0 0 ${point(inner, a0)} Z`;
				out += el('path', {
					d,
					fill: colors[(j + ring * 2 + colorOffset) % COLORS],
					stroke: background,
					'stroke-width': grout
				});
			}
		}
		return out;
	}
};

export default hyperbolic;
