import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 8, step: 1, default: 4 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.75 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

/** Simple shapes in two contrasting colours on a loose grid (catalog #18). */
const duotoneShapes: PatternModule = {
	id: 'duotone-shapes',
	name: 'Duotone Shapes',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	colorCount: () => 2,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const size = Number(params.size);
		const drift = Number(params.drift);
		const step = width / cols;
		const rows = Math.ceil(height / step);
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: shape, turn, colour, and a small wander off the grid.
				const shape = Math.floor(rng() * 5);
				const turn = Math.floor(rng() * 4) * 90;
				const color = colors[rng() < 0.5 ? 0 : 1];
				const cx = (col + 0.5) * step + (2 * rng() - 1) * drift * step * 0.22;
				const cy = (row + 0.5) * step + (2 * rng() - 1) * drift * step * 0.22;
				const r = (step / 2) * size;
				const transform = `rotate(${turn} ${num(cx)} ${num(cy)})`;
				if (shape === 0) out += el('circle', { cx, cy, r, fill: color });
				else if (shape === 1)
					out += el('path', {
						d: `M${num(cx - r)} ${num(cy)} A${num(r)} ${num(r)} 0 0 1 ${num(cx + r)} ${num(cy)} Z`,
						fill: color,
						transform
					});
				else if (shape === 2)
					out += el('rect', {
						x: cx - r,
						y: cy - r,
						width: r * 2,
						height: r * 2,
						fill: color,
						transform
					});
				else if (shape === 3)
					out += el('polygon', {
						points: `${num(cx)},${num(cy - r)} ${num(cx + r)},${num(cy + r)} ${num(cx - r)},${num(cy + r)}`,
						fill: color,
						transform
					});
				else
					out += el('path', {
						d: `M${num(cx)} ${num(cy)} L${num(cx + r)} ${num(cy)} A${num(r)} ${num(r)} 0 0 1 ${num(cx)} ${num(cy + r)} Z`,
						fill: color,
						transform
					});
			}
		}
		return out;
	}
};

export default duotoneShapes;
