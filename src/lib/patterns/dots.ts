import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.45 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Halftone dot grid; dot size breathes along a seeded diagonal wave. */
const dots: PatternModule = {
	id: 'dots',
	name: 'Dots',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const size = Number(params.size);
		const drift = Number(params.drift);
		// Seed: wave phase, colour offset, and which way rows stagger.
		const phase = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const stagger = rng() < 0.5 ? 0.5 : -0.5;
		const step = width / cols;
		const rows = Math.ceil(height / step) + 1;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = -1; col <= cols; col++) {
				const x = (col + 0.5 + (row % 2 ? stagger * drift : 0)) * step;
				const y = (row + 0.5) * step;
				const wave = 0.5 + 0.5 * Math.sin(phase + (col + row) * 0.55);
				const r = Math.max(0.5, (step / 2) * size * lerp(1 - drift * 0.75, 1, wave));
				const color = colors[(col + row * 2 + colorOffset + COLORS * 10) % COLORS];
				out += el('circle', { cx: x, cy: y, r, fill: color });
			}
		}
		return out;
	}
};

export default dots;
