import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 18, step: 1, default: 9 };
const ANGLE: NumberParamDef = { type: 'number', min: -1, max: 1, step: 0.05, default: 0.35 };
const SIZE: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.4 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Particle {
	x: number;
	y: number;
	depth: number;
	snow: boolean;
	variation: number;
	jitter: number;
}

/** Slanted rain streaks mixed with scattered snow grains, in soft depth layers. */
const rainSnow: PatternModule = {
	id: 'rain-snow',
	name: 'Rain Snow',
	category: 'sky-weather',
	params: { density: DENSITY, angle: ANGLE, size: SIZE },
	// Goresan lebih panjang dan jarang di thumbnail supaya kemiringannya terbaca.
	thumbParams: { density: 7, angle: 0.5, size: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const angle = Number(params.angle);
		const size = Number(params.size);
		const short = Math.min(width, height);
		// Keep the same visual density in portrait and landscape, capped so
		// extreme aspect ratios stay well under the element budget.
		const aspect = Math.min(2.2, Math.max(width, height) / short);
		const count = Math.round(density * density * 2 * aspect);
		// Seed: how snowy this fall is, the colour rotation, then every particle.
		const snowShare = lerp(0.2, 0.7, rng());
		const colorOffset = Math.floor(rng() * COLORS);
		const particles: Particle[] = [];
		for (let i = 0; i < count; i++) {
			particles.push({
				// Slightly past the edges so streaks cross the frame instead of
				// stopping short of it.
				x: lerp(-0.06, 1.06, rng()) * width,
				y: lerp(-0.06, 1.06, rng()) * height,
				depth: rng(),
				snow: rng() < snowShare,
				variation: lerp(0.65, 1.35, rng()),
				jitter: lerp(-0.08, 0.08, rng())
			});
		}
		// Far particles first, so nearer ones sit on top.
		particles.sort((a, b) => a.depth - b.depth);
		let out = el('rect', { width, height, fill: background });
		for (const p of particles) {
			// Warna mengikuti kedalaman, bukan bergilir per butir, supaya
			// lapisannya terbaca dan tidak terasa confetti.
			const band = Math.min(COLORS - 1, Math.floor(p.depth * COLORS));
			const color = colors[(band + colorOffset) % COLORS];
			const opacity = lerp(0.35, 0.95, p.depth);
			if (p.snow) {
				const r = Math.max(
					0.8,
					short * (0.0015 + size * 0.005) * lerp(0.55, 1.35, p.depth) * p.variation
				);
				out += el('circle', { cx: p.x, cy: p.y, r, fill: color, opacity });
			} else {
				const length = short * (0.02 + size * 0.09) * lerp(0.45, 1.35, p.depth) * p.variation;
				const slant = (angle + p.jitter) * 0.55;
				out += el('line', {
					x1: p.x,
					y1: p.y,
					x2: p.x + length * slant,
					y2: p.y + length,
					stroke: color,
					'stroke-width': Math.max(0.8, short * 0.0018 * lerp(0.6, 1.6, p.depth) * (0.6 + size)),
					'stroke-linecap': 'round',
					opacity
				});
			}
		}
		return out;
	}
};

export default rainSnow;
