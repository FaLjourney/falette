import { circleEl } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1, step: 0.05, default: 0.85 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;

/** Equal circles on a hexagonal lattice, their overlaps forming geometric petals. */
const overlappingCircles: PatternModule = {
	id: 'overlapping-circles',
	name: 'Overlapping Circles',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lingkaran lebih besar di thumbnail supaya kelopak irisannya terbaca.
	thumbParams: { density: 3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const softness = Number(params.softness);
		// Seed: lattice phase and colour rotation.
		const phaseX = rng();
		const phaseY = rng();
		const colorOffset = Math.floor(rng() * COLORS);
		// Density counts circles across the shorter side, so portrait and
		// landscape keep the same circle scale.
		const step = Math.min(width, height) / density;
		const radius = step * size;
		const rowStep = step * (Math.sqrt(3) / 2);
		const cols = Math.ceil(width / step) + 3;
		const rows = Math.ceil(height / rowStep) + 3;
		const opacity = 0.9 - softness * 0.55;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			const cy = (row - 1 + phaseY) * rowStep;
			if (cy < -radius || cy > height + radius) continue;
			// Alternate rows shift half a step: every centre sits in the
			// hollow of its neighbours, so overlaps read as petals.
			const shift = row % 2 === 0 ? 0 : step / 2;
			for (let col = 0; col < cols; col++) {
				const cx = (col - 1 + phaseX) * step + shift;
				if (cx < -radius || cx > width + radius) continue;
				const color = colors[(col + row * 2 + colorOffset) % COLORS];
				out += circleEl(cx, cy, radius, width, height, {
					fill: color,
					'fill-opacity': opacity
				});
			}
		}
		return out;
	}
};

export default overlappingCircles;
