import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.5, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Puff {
	dx: number;
	dy: number;
	rx: number;
	ry: number;
}

interface Cloud {
	x: number;
	y: number;
	w: number;
	depth: number;
	color: string;
	puffs: Puff[];
}

/** Soft layered cloud shapes drifting over a plain sky, softened by opacity alone. */
const clouds: PatternModule = {
	id: 'clouds',
	name: 'Clouds',
	category: 'sky-weather',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Awan lebih besar dan sedikit di thumbnail supaya siluetnya terbaca.
	thumbParams: { density: 4, size: 1.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const count = Math.round(Number(params.density));
		const size = Number(params.size);
		const softness = Number(params.softness);
		const short = Math.min(width, height);
		const colorOffset = Math.floor(rng() * COLORS);

		// Seed: posisi, kedalaman, dan susunan gumpalan tiap awan.
		const list: Cloud[] = [];
		for (let i = 0; i < count; i++) {
			const depth = rng();
			// Stratified vertically so clouds spread over the sky instead of clumping.
			const y = ((i + 0.15 + rng() * 0.7) / count) * height;
			const x = lerp(-0.08, 1.08, rng()) * width;
			const w = short * size * lerp(0.42, 0.85, depth) * lerp(0.85, 1.15, rng());
			const puffs: Puff[] = [{ dx: 0, dy: 0.04, rx: 0.5, ry: 0.15 }];
			const bumps = 4 + Math.floor(rng() * 3);
			for (let b = 0; b < bumps; b++) {
				const t = bumps === 1 ? 0.5 : b / (bumps - 1);
				const arc = Math.sin(t * Math.PI);
				puffs.push({
					dx: lerp(-0.34, 0.34, t) + (rng() - 0.5) * 0.06,
					dy: -0.05 - arc * 0.13 + (rng() - 0.5) * 0.04,
					rx: lerp(0.16, 0.26, arc) * lerp(0.85, 1.15, rng()),
					ry: lerp(0.11, 0.18, arc) * lerp(0.85, 1.15, rng())
				});
			}
			list.push({ x, y, w, depth, color: colors[(i + colorOffset) % COLORS], puffs });
		}
		// Far clouds first: smaller, fainter, behind the near ones.
		list.sort((a, b) => a.depth - b.depth);

		let out = el('rect', { width, height, fill: background });
		for (const cloud of list) {
			const baseOpacity = lerp(0.45, 0.92, cloud.depth) * lerp(1, 0.82, softness);
			// Softness is faked with translucent halos scaled up behind the body;
			// at 0 the halos vanish and the silhouette stays crisp.
			for (let layer = 3; layer >= 0; layer--) {
				const grow = 1 + softness * 0.16 * layer;
				const opacity = layer === 0 ? baseOpacity : (baseOpacity * softness * 0.34) / layer;
				if (opacity <= 0.003) continue;
				for (const puff of cloud.puffs) {
					out += el('ellipse', {
						cx: cloud.x + puff.dx * cloud.w * grow,
						cy: cloud.y + puff.dy * cloud.w * grow,
						rx: puff.rx * cloud.w * grow,
						ry: puff.ry * cloud.w * grow,
						fill: cloud.color,
						opacity
					});
				}
			}
		}
		return out;
	}
};

export default clouds;
