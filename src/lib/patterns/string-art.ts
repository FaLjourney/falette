import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 24, max: 120, step: 4, default: 64 };
const CURVE: NumberParamDef = { type: 'number', min: 1.5, max: 3.5, step: 0.1, default: 2 };
const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 4, step: 1, default: 3 };

const COLORS = 5;

/** Straight chords between edge points whose envelope traces a curve. */
const stringArt: PatternModule = {
	id: 'string-art',
	name: 'String Art',
	category: 'lines-flow',
	params: { density: DENSITY, curve: CURVE, layers: LAYERS },
	// Garis lebih sedikit di thumbnail supaya lengkung envelope tetap terbaca.
	thumbParams: { density: 40, curve: 2, layers: 3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const curve = Number(params.curve);
		const layers = Number(params.layers);
		// Seed: cusp position, spin direction, centre, reach, and colour start.
		const start = rng() * Math.PI * 2;
		const spin = rng() < 0.5 ? 1 : -1;
		const cx = width * (0.47 + rng() * 0.06);
		const cy = height * (0.47 + rng() * 0.06);
		const rx = width * (0.42 + rng() * 0.04);
		const ry = height * (0.42 + rng() * 0.04);
		const colorOffset = Math.floor(rng() * COLORS);
		const strokeWidth = Math.max(0.6, Math.min(width, height) * 0.0022 * Math.sqrt(64 / density));
		let out = el('rect', { width, height, fill: background });
		for (let layer = 0; layer < layers; layer++) {
			// Lapisan dalam menyusut dan berputar sedikit, seperti benang
			// kedua yang dipasang di dalam bingkai yang sama.
			const scale = 1 - layer * 0.22;
			const turn = start + spin * layer * 0.18;
			const color = colors[(layer + colorOffset) % COLORS];
			for (let i = 0; i < density; i++) {
				const angle = turn + spin * (i / density) * Math.PI * 2;
				const target = turn + spin * curve * ((i / density) * Math.PI * 2);
				const x1 = cx + Math.cos(angle) * rx * scale;
				const y1 = cy + Math.sin(angle) * ry * scale;
				const x2 = cx + Math.cos(target) * rx * scale;
				const y2 = cy + Math.sin(target) * ry * scale;
				out += el('path', {
					d: `M${num(x1)} ${num(y1)} L${num(x2)} ${num(y2)}`,
					fill: 'none',
					stroke: color,
					'stroke-width': strokeWidth
				});
			}
		}
		return out;
	}
};

export default stringArt;
