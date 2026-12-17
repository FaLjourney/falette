import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 0.5, step: 0.05, default: 0.12 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/** Field split at random into rectangles, some filled with palette colour (catalog #74). */
const mondrian: PatternModule = {
	id: 'mondrian',
	name: 'Mondrian',
	category: 'geometry',
	params: { density: DENSITY, thickness: THICKNESS, drift: DRIFT },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const depth = Number(params.density);
		const fillShare = 0.25 + Number(params.drift) * 0.65;
		// Seed: every split position and which rectangles take colour.
		let rects: Rect[] = [{ x: 0, y: 0, w: width, h: height }];
		for (let level = 0; level < depth; level++) {
			const next: Rect[] = [];
			for (const rect of rects) {
				const vertical = rect.w > rect.h ? true : rect.h > rect.w ? false : rng() < 0.5;
				const t = 0.28 + rng() * 0.44;
				if (vertical) {
					next.push(
						{ ...rect, w: rect.w * t },
						{ x: rect.x + rect.w * t, y: rect.y, w: rect.w * (1 - t), h: rect.h }
					);
				} else {
					next.push(
						{ ...rect, h: rect.h * t },
						{ x: rect.x, y: rect.y + rect.h * t, w: rect.w, h: rect.h * (1 - t) }
					);
				}
			}
			rects = next;
		}
		const gap = Math.min(width, height) * Number(params.thickness) * 0.08;
		let out = el('rect', { width, height, fill: background });
		for (const rect of rects) {
			if (rng() > fillShare) continue;
			out += el('rect', {
				x: rect.x + gap / 2,
				y: rect.y + gap / 2,
				width: Math.max(1, rect.w - gap),
				height: Math.max(1, rect.h - gap),
				fill: colors[Math.floor(rng() * COLORS)]
			});
		}
		return out;
	}
};

export default mondrian;
