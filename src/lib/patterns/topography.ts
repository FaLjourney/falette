import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 10 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 5, step: 0.5, default: 2 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.05,
	max: 0.6,
	step: 0.05,
	default: 0.18
};

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Contour lines of a seeded height field, like an elevation map (catalog #14). */
const topography: PatternModule = {
	id: 'topography',
	name: 'Topography',
	category: 'landscape',
	params: { layers: LAYERS, frequency: FREQUENCY, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const levels = Number(params.layers);
		const frequency = Number(params.frequency);
		// Value-noise lattice from the seed, sampled with smooth interpolation.
		const cells = Math.max(3, Math.round(frequency * 3));
		const lattice = Array.from({ length: (cells + 2) * (cells + 2) }, () => rng());
		const at = (x: number, y: number) => lattice[y * (cells + 2) + x];
		const field = (u: number, v: number) => {
			const gx = u * cells;
			const gy = v * cells;
			const x0 = Math.floor(gx);
			const y0 = Math.floor(gy);
			const fx = smooth(gx - x0);
			const fy = smooth(gy - y0);
			return lerp(
				lerp(at(x0, y0), at(x0 + 1, y0), fx),
				lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx),
				fy
			);
		};
		const cols = 56;
		const rows = Math.max(20, Math.round((cols * height) / width));
		const values: number[][] = [];
		for (let row = 0; row <= rows; row++) {
			values.push(Array.from({ length: cols + 1 }, (_, col) => field(col / cols, row / rows)));
		}
		let out = el('rect', { width, height, fill: background });
		const strokeWidth = Math.max(
			0.75,
			Math.min(width, height) * 0.02 * Number(params.thickness) * 3
		);
		// Marching squares: one segment set per contour level.
		for (let level = 1; level <= levels; level++) {
			const threshold = level / (levels + 1);
			let d = '';
			for (let row = 0; row < rows; row++) {
				for (let col = 0; col < cols; col++) {
					const corners = [
						values[row][col],
						values[row][col + 1],
						values[row + 1][col + 1],
						values[row + 1][col]
					];
					const x = (col / cols) * width;
					const y = (row / rows) * height;
					const sx = width / cols;
					const sy = height / rows;
					// Crossing points on the four edges, interpolated.
					const edge = (a: number, b: number, ax: number, ay: number, bx: number, by: number) => {
						const t = (threshold - a) / (b - a);
						return [ax + (bx - ax) * t, ay + (by - ay) * t] as const;
					};
					const pts: (readonly [number, number] | null)[] = [
						corners[0] < threshold !== corners[1] < threshold
							? edge(corners[0], corners[1], x, y, x + sx, y)
							: null,
						corners[1] < threshold !== corners[2] < threshold
							? edge(corners[1], corners[2], x + sx, y, x + sx, y + sy)
							: null,
						corners[3] < threshold !== corners[2] < threshold
							? edge(corners[3], corners[2], x, y + sy, x + sx, y + sy)
							: null,
						corners[0] < threshold !== corners[3] < threshold
							? edge(corners[0], corners[3], x, y, x, y + sy)
							: null
					];
					const hits = pts.filter((p) => p !== null);
					if (hits.length === 2)
						d += `M${num(hits[0][0])} ${num(hits[0][1])} L${num(hits[1][0])} ${num(hits[1][1])} `;
					else if (hits.length === 4) {
						d += `M${num(hits[0][0])} ${num(hits[0][1])} L${num(hits[3][0])} ${num(hits[3][1])} `;
						d += `M${num(hits[1][0])} ${num(hits[1][1])} L${num(hits[2][0])} ${num(hits[2][1])} `;
					}
				}
			}
			if (d)
				out += el('path', {
					d,
					fill: 'none',
					stroke: colors[(level - 1) % COLORS],
					'stroke-width': strokeWidth
				});
		}
		return out;
	}
};

export default topography;
