import { hashSeed } from '../engine/prng';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.65 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.7 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Several colour points melting into each other in every direction (catalog #3). */
const meshGradient: PatternModule = {
	id: 'mesh-gradient',
	name: 'Mesh Gradient',
	category: 'gradient',
	params: { density: DENSITY, spread: SPREAD, softness: SOFTNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const points = Number(params.density);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.max(width, height);
		let defs = '';
		let body = el('rect', { width, height, fill: background });
		for (let i = 0; i < points; i++) {
			// Seed: where each colour point sits and how large it blooms.
			const cx = lerp(-0.1, 1.1, rng()) * width;
			const cy = lerp(-0.1, 1.1, rng()) * height;
			const r = unit * spread * lerp(0.35, 0.7, rng());
			const color = colors[i % COLORS];
			const id = `m${hashSeed(`${cx},${cy},${r},${color}`).toString(36)}`;
			const stops =
				el('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': 0.95 }) +
				el('stop', {
					offset: `${Math.round(lerp(35, 75, softness))}%`,
					'stop-color': color,
					'stop-opacity': 0.45
				}) +
				el('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0 });
			defs += el('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx, cy, r }, stops);
			body += el('rect', { width, height, fill: `url(#${id})` });
		}
		return el('defs', {}, defs) + body;
	}
};

export default meshGradient;
