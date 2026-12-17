import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.88 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

/** Hexagonal cells locked together like a honeycomb (catalog #21). */
const hexagon: PatternModule = {
	id: 'hexagon',
	name: 'Hexagon',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const size = Number(params.size);
		const drift = Number(params.drift);
		const stepX = width / cols;
		const r = stepX / Math.sqrt(3);
		const stepY = r * 1.5;
		const rows = Math.ceil(height / stepY) + 1;
		// Seed: colour offset and how many cells stay empty.
		const colorOffset = Math.floor(rng() * COLORS);
		const empty = drift * 0.45;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = -1; col <= cols; col++) {
				const cx = (col + 0.5 + (row % 2 ? 0.5 : 0)) * stepX;
				const cy = row * stepY;
				if (rng() < empty) continue;
				const rr = r * size;
				const points = Array.from({ length: 6 }, (_, k) => {
					const angle = (Math.PI / 180) * (60 * k - 30);
					return `${num(cx + Math.cos(angle) * rr)},${num(cy + Math.sin(angle) * rr)}`;
				}).join(' ');
				out += el('polygon', {
					points,
					fill: colors[(col + row * 2 + colorOffset + COLORS * 10) % COLORS]
				});
			}
		}
		return out;
	}
};

export default hexagon;
