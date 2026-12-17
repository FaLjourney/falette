import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Smooth closed outline whose radius is pushed in and out by layered sine
 * "noise", so the edge bleeds unevenly like wet pigment on paper.
 */
function washPath(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	amp: number,
	phases: readonly number[]
): string {
	const anchors = 24;
	const pts = Array.from({ length: anchors }, (_, k) => {
		const angle = (k / anchors) * Math.PI * 2;
		const noise =
			(0.6 * Math.sin(3 * angle + phases[0]) +
				0.4 * Math.sin(5 * angle + phases[1]) +
				0.25 * Math.sin(8 * angle + phases[2])) /
			1.25;
		const r = 1 + amp * noise;
		return [cx + Math.cos(angle) * rx * r, cy + Math.sin(angle) * ry * r] as const;
	});
	// Smooth closed curve through the midpoints, anchors as control points.
	const mid = (a: readonly number[], b: readonly number[]) =>
		[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
	let d = `M${num(mid(pts[anchors - 1], pts[0])[0])} ${num(mid(pts[anchors - 1], pts[0])[1])}`;
	for (let k = 0; k < anchors; k++) {
		const m = mid(pts[k], pts[(k + 1) % anchors]);
		d += ` Q${num(pts[k][0])} ${num(pts[k][1])} ${num(m[0])} ${num(m[1])}`;
	}
	return `${d} Z`;
}

/** Translucent washes with bleeding noisy edges, stacked like watercolor. */
const watercolor: PatternModule = {
	id: 'watercolor',
	name: 'Watercolor',
	category: 'organic',
	params: { layers: LAYERS, size: SIZE, spread: SPREAD },
	// Wash lebih besar dan sedikit di thumbnail supaya transparansinya terbaca.
	thumbParams: { layers: 5, size: 0.8, spread: 0.6 },
	colorCount: (params) => Math.min(5, Number(params.layers)),
	generate({ width, height, params, rng, background, colors }) {
		const n = Number(params.layers);
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		const amp = lerp(0.04, 0.38, spread);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < n; i++) {
			// Seed: wash centre, radius, squash, edge-noise phases, pool offset,
			// and the splatter droplets around the rim.
			const cx = lerp(0.12, 0.88, rng()) * width;
			const cy = lerp(0.12, 0.88, rng()) * height;
			const rx = unit * size * lerp(0.3, 0.52, rng());
			const ry = rx * lerp(0.65, 1, rng());
			const phases = [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2];
			const poolX = cx + (2 * rng() - 1) * rx * 0.3;
			const poolY = cy + (2 * rng() - 1) * ry * 0.3;
			const droplets = Array.from({ length: 5 }, () => {
				const angle = rng() * Math.PI * 2;
				const dist = lerp(1.02, 1.35, rng());
				return {
					x: cx + Math.cos(angle) * rx * dist,
					y: cy + Math.sin(angle) * ry * dist,
					r: unit * lerp(0.004, 0.013, rng())
				};
			});
			const color = colors[i % colors.length];
			// Faint bleed halo, main wash, then a denser inner layer; the slight
			// phase shift per layer keeps the edges from nesting perfectly.
			const stack = [
				{ scale: 1 + 0.18 * spread, opacity: 0.1, shift: 0.7 },
				{ scale: 1, opacity: 0.16, shift: 0 },
				{ scale: 0.76, opacity: 0.22, shift: -0.5 }
			];
			for (const layer of stack) {
				out += el('path', {
					d: washPath(
						cx,
						cy,
						rx * layer.scale,
						ry * layer.scale,
						amp,
						phases.map((p) => p + layer.shift)
					),
					fill: color,
					'fill-opacity': layer.opacity
				});
			}
			// Pigment pooling: a darker rim where the wash dried, plus an
			// off-centre pool where the colour gathered.
			out += el('path', {
				d: washPath(cx, cy, rx, ry, amp, phases),
				fill: 'none',
				stroke: color,
				'stroke-opacity': 0.35,
				'stroke-width': Math.max(1, unit * 0.004)
			});
			out += el('path', {
				d: washPath(poolX, poolY, rx * 0.45, ry * 0.45, amp, phases),
				fill: color,
				'fill-opacity': 0.18
			});
			for (const drop of droplets) {
				out += el('circle', {
					cx: drop.x,
					cy: drop.y,
					r: drop.r * (0.6 + spread),
					fill: color,
					'fill-opacity': 0.3
				});
			}
		}
		return out;
	}
};

export default watercolor;
