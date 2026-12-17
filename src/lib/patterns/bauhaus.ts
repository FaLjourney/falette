import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 8, step: 1, default: 4 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.85 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.25 };

const COLORS = 5;

/** Grid of circles, half and quarter circles, and bold squares (catalog #27). */
const bauhaus: PatternModule = {
	id: 'bauhaus',
	name: 'Bauhaus',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const size = Number(params.size);
		const empty = Number(params.drift) * 0.4;
		const step = width / cols;
		const rows = Math.ceil(height / step);
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: shape, turn, colour, and the occasional empty cell.
				if (rng() < empty) continue;
				const shape = Math.floor(rng() * 5);
				const turn = Math.floor(rng() * 4) * 90;
				const color = colors[Math.floor(rng() * COLORS)];
				const x = col * step;
				const y = row * step;
				const cx = x + step / 2;
				const cy = y + step / 2;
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
					out += el('path', {
						d: `M${num(x + (step - r * 2) / 2)} ${num(y + (step - r * 2) / 2)} L${num(x + (step + r * 2) / 2)} ${num(y + (step - r * 2) / 2)} A${num(r * 2)} ${num(r * 2)} 0 0 1 ${num(x + (step - r * 2) / 2)} ${num(y + (step + r * 2) / 2)} Z`,
						fill: color,
						transform
					});
				else if (shape === 3)
					out += el('rect', { x: cx - r, y: cy - r, width: r * 2, height: r * 2, fill: color });
				else
					out += el('rect', {
						x: cx - r,
						y: cy - r / 2,
						width: r * 2,
						height: r,
						fill: color,
						transform
					});
			}
		}
		return out;
	}
};

export default bauhaus;
