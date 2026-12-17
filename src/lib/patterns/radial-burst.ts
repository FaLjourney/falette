import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 6, max: 36, step: 1, default: 18 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Rays bursting from one centre, bent into a spiral by the curve (catalog #11). */
const radialBurst: PatternModule = {
	id: 'radial-burst',
	name: 'Radial Burst',
	category: 'lines-flow',
	params: { layers: LAYERS, curve: CURVE, focus: FOCUS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rays = Number(params.layers);
		const bend = Number(params.curve) * 0.9;
		// Seed: centre height, starting angle, and spin direction.
		const cy = height * lerp(0.32, 0.62, rng());
		const start = rng() * Math.PI * 2;
		const spin = rng() < 0.5 ? 1 : -1;
		const cx = width * Number(params.focus);
		const radius = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * 1.05;
		const point = (angle: number, r: number) =>
			[cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < rays; i++) {
			const a0 = start + (i / rays) * Math.PI * 2;
			const a1 = start + ((i + 0.62) / rays) * Math.PI * 2;
			const mid = (a0 + a1) / 2 + spin * bend;
			const [x0, y0] = point(a0, radius);
			const [xm, ym] = point(mid, radius * 0.55);
			const [x1, y1] = point(a1 + spin * bend * 1.6, radius);
			const d =
				`M${num(cx)} ${num(cy)} L${num(x0)} ${num(y0)} ` +
				`Q${num(xm)} ${num(ym)} ${num(x1)} ${num(y1)} Z`;
			out += el('path', { d, fill: colors[i % COLORS] });
		}
		return out;
	}
};

export default radialBurst;
