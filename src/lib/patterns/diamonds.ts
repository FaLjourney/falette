import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.7 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.5, max: 1.8, step: 0.05, default: 1.2 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Staggered diamond tiles; seeded colour offset and gentle size variation. */
const diamonds: PatternModule = {
	id: 'diamonds',
	name: 'Diamonds',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, stretch: STRETCH },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const size = Number(params.size);
		const stretch = Number(params.stretch);
		// Seed: colour offset, size variation strength, and row phase.
		const colorOffset = Math.floor(rng() * COLORS);
		const vary = lerp(0, 0.35, rng());
		const phase = rng() * Math.PI * 2;
		const stepX = width / cols;
		const stepY = stepX * stretch;
		const rows = Math.ceil(height / stepY) + 1;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = -1; col <= cols; col++) {
				const cx = (col + 0.5 + (row % 2 ? 0.5 : 0)) * stepX;
				const cy = (row + 0.5) * stepY;
				const grow = 1 + vary * Math.sin(phase + (col - row) * 0.7);
				const rx = (stepX / 2) * size * grow;
				const ry = (stepY / 2) * size * grow;
				const points = [
					[cx, cy - ry],
					[cx + rx, cy],
					[cx, cy + ry],
					[cx - rx, cy]
				]
					.map(([x, y]) => `${num(x)},${num(y)}`)
					.join(' ');
				const color = colors[(col + row + colorOffset + COLORS * 10) % COLORS];
				out += el('polygon', { points, fill: color });
			}
		}
		return out;
	}
};

export default diamonds;
