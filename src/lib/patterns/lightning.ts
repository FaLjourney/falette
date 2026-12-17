import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 1, max: 5, step: 1, default: 2 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.3, max: 2.5, step: 0.1, default: 1 };

const COLORS = 5;

interface Point {
	x: number;
	y: number;
}

/**
 * Midpoint displacement: repeatedly split each segment and push the new
 * midpoint sideways, perpendicular to the segment. The push is proportional
 * to the segment length, so big kinks come first and fine jitter last —
 * the classic fractal lightning silhouette.
 */
function displace(
	start: Point,
	end: Point,
	levels: number,
	roughness: number,
	rng: () => number
): Point[] {
	let points = [start, end];
	for (let level = 0; level < levels; level++) {
		const next: Point[] = [points[0]];
		for (let i = 1; i < points.length; i++) {
			const a = points[i - 1];
			const b = points[i];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const length = Math.hypot(dx, dy) || 1;
			const push = (rng() * 2 - 1) * length * roughness;
			next.push({
				x: (a.x + b.x) / 2 + (-dy / length) * push,
				y: (a.y + b.y) / 2 + (dx / length) * push
			});
			next.push(b);
		}
		points = next;
	}
	return points;
}

function pathOf(points: Point[]): string {
	return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`).join(' ');
}

/** Branched lightning bolts grown by midpoint displacement. */
const lightning: PatternModule = {
	id: 'lightning',
	name: 'Lightning',
	category: 'sky-weather',
	params: { density: DENSITY, spread: SPREAD, thickness: THICKNESS },
	// Petir lebih tebal dan lebih liar di thumbnail supaya cabangnya terbaca.
	thumbParams: { density: 2, spread: 0.65, thickness: 1.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const bolts = Math.round(Number(params.density));
		const spread = Number(params.spread);
		const thickness = Number(params.thickness);
		const roughness = 0.03 + spread * 0.15;
		const coreWidth = Math.max(1, Math.min(width, height) * 0.008 * thickness);
		// Seed: which palette slot the first bolt takes.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });

		for (let bolt = 0; bolt < bolts; bolt++) {
			// Seed: where this bolt strikes from and where it lands.
			const slot = width / bolts;
			const startX = slot * (bolt + 0.5) + (rng() * 2 - 1) * slot * 0.3;
			const endX = startX + (rng() * 2 - 1) * width * 0.09;
			const endY = height * (0.82 + rng() * 0.18);
			const main = displace(
				{ x: startX, y: -height * 0.02 },
				{ x: endX, y: endY },
				5,
				roughness,
				rng
			);
			const core = colors[(colorOffset + bolt) % COLORS];
			const glow = colors[(colorOffset + bolt + 2) % COLORS];

			// Soft halo under the bolt, no filter needed.
			out += el('path', {
				d: pathOf(main),
				fill: 'none',
				stroke: glow,
				'stroke-width': coreWidth * 3.2,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round',
				opacity: 0.16
			});

			// Branches fork off interior points, reaching further as spread grows.
			const branchCount = 5 + Math.floor(rng() * 3);
			for (let branch = 0; branch < branchCount; branch++) {
				const at = 4 + Math.floor(rng() * (main.length - 10));
				const from = main[at];
				const sign = rng() < 0.5 ? -1 : 1;
				const reach = height * (0.1 + spread * 0.26) * (0.55 + rng() * 0.75);
				const to = {
					x: from.x + sign * reach * (0.55 + rng() * 0.5),
					y: from.y + reach * (0.5 + rng() * 0.7)
				};
				const fork = displace(from, to, 4, roughness * 1.15, rng);
				out += el('path', {
					d: pathOf(fork),
					fill: 'none',
					stroke: colors[(colorOffset + bolt + 1 + branch) % COLORS],
					'stroke-width': coreWidth * 0.42,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round',
					opacity: 0.85
				});
				// One thinner sub-fork on longer branches.
				if (rng() < 0.6) {
					const subFrom = fork[4 + Math.floor(rng() * (fork.length - 8))];
					const subReach = reach * (0.3 + rng() * 0.3);
					const subTo = {
						x: subFrom.x + sign * subReach * (0.5 + rng() * 0.6),
						y: subFrom.y + subReach * (0.6 + rng() * 0.6)
					};
					out += el('path', {
						d: pathOf(displace(subFrom, subTo, 3, roughness * 1.15, rng)),
						fill: 'none',
						stroke: colors[(colorOffset + bolt + 3 + branch) % COLORS],
						'stroke-width': coreWidth * 0.22,
						'stroke-linecap': 'round',
						'stroke-linejoin': 'round',
						opacity: 0.7
					});
				}
			}

			out += el('path', {
				d: pathOf(main),
				fill: 'none',
				stroke: core,
				'stroke-width': coreWidth,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round'
			});
		}
		return out;
	}
};

export default lightning;
