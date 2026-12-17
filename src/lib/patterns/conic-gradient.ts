import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 360, step: 1, default: 45 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const SLICES = 144;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Colour turning around one centre point, like a colour wheel (catalog #79). */
const conicGradient: PatternModule = {
	id: 'conic-gradient',
	name: 'Conic Gradient',
	category: 'gradient',
	params: { angle: ANGLE, spread: SPREAD, focus: FOCUS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const spread = Number(params.spread);
		// Seed: centre height and how unevenly the colours share the turn.
		const cy = height * lerp(0.34, 0.62, rng());
		const bunch = Math.exp(lerp(-0.7, 0.7, rng()));
		const cx = width * Number(params.focus);
		const radius = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) * 1.02;
		const start = ((Number(params.angle) - 90) * Math.PI) / 180;
		const labs = colors.map((color) => hexToOklab(color.slice(1)));
		const colorAt = (t: number) => {
			// Spread bends the turn so one colour can dominate; wrap for a seamless wheel.
			const bent = t ** lerp(1, bunch, spread);
			const scaled = bent * COLORS;
			const i = Math.floor(scaled) % COLORS;
			const j = (i + 1) % COLORS;
			return `#${oklabToHex(gamutMap(mixOklch(labs[i], labs[j], scaled - Math.floor(scaled))))}`;
		};
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < SLICES; i++) {
			const a0 = start + (i / SLICES) * Math.PI * 2;
			const a1 = start + ((i + 1.15) / SLICES) * Math.PI * 2;
			const d =
				`M${num(cx)} ${num(cy)} ` +
				`L${num(cx + Math.cos(a0) * radius)} ${num(cy + Math.sin(a0) * radius)} ` +
				`A${num(radius)} ${num(radius)} 0 0 1 ${num(cx + Math.cos(a1) * radius)} ${num(cy + Math.sin(a1) * radius)} Z`;
			out += el('path', { d, fill: colorAt((i + 0.5) / SLICES) });
		}
		return out;
	}
};

export default conicGradient;
