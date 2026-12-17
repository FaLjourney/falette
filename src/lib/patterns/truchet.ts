import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['curve', 'diagonal'], default: 'curve' };
const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.05,
	max: 0.6,
	step: 0.05,
	default: 0.22
};

const COLORS = 5;

/** Small arc or diagonal tiles turned at random into a maze-like weave (catalog #9). */
const truchet: PatternModule = {
	id: 'truchet',
	name: 'Truchet',
	category: 'tiles-textiles',
	params: { type: TYPE, density: DENSITY, thickness: THICKNESS },
	// Ubin besar di thumbnail supaya lengkungnya terbaca, bukan coretan rapat.
	thumbParams: { density: 3, thickness: 0.16 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const thickness = Number(params.thickness);
		const step = width / cols;
		const rows = Math.ceil(height / step);
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: the turn of every tile.
				const flip = rng() < 0.5;
				const x = col * step;
				const y = row * step;
				const color = colors[(col + row + colorOffset) % COLORS];
				const w = Math.max(1, step * thickness);
				if (params.type === 'diagonal') {
					const d = flip
						? `M${num(x)} ${num(y + step)} L${num(x + step)} ${num(y)}`
						: `M${num(x)} ${num(y)} L${num(x + step)} ${num(y + step)}`;
					out += el('path', {
						d,
						fill: 'none',
						stroke: color,
						'stroke-width': w,
						'stroke-linecap': 'square'
					});
				} else {
					const r = step / 2;
					const arcs = flip
						? [
								`M${num(x + r)} ${num(y)} A${num(r)} ${num(r)} 0 0 1 ${num(x)} ${num(y + r)}`,
								`M${num(x + step)} ${num(y + r)} A${num(r)} ${num(r)} 0 0 1 ${num(x + r)} ${num(y + step)}`
							]
						: [
								`M${num(x + r)} ${num(y)} A${num(r)} ${num(r)} 0 0 0 ${num(x + step)} ${num(y + r)}`,
								`M${num(x)} ${num(y + r)} A${num(r)} ${num(r)} 0 0 0 ${num(x + r)} ${num(y + step)}`
							];
					for (const d of arcs)
						out += el('path', { d, fill: 'none', stroke: color, 'stroke-width': w });
				}
			}
		}
		return out;
	}
};

export default truchet;
