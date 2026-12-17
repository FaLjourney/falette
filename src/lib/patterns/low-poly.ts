import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;

/** Field split into jittered triangles, each tinted from the palette (catalog #8). */
const lowPoly: PatternModule = {
	id: 'low-poly',
	name: 'Low Poly',
	category: 'geometry',
	params: { density: DENSITY, drift: DRIFT, spread: SPREAD },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const drift = Number(params.drift);
		const spread = Number(params.spread);
		const stepX = width / cols;
		const rows = Math.max(2, Math.round(height / stepX));
		const stepY = height / rows;
		// Seed: jitter of every interior vertex and the colour field phase.
		const phase = rng() * Math.PI * 2;
		const grid: [number, number][][] = [];
		for (let row = 0; row <= rows; row++) {
			grid.push(
				Array.from({ length: cols + 1 }, (_, col) => {
					const edge = col === 0 || col === cols || row === 0 || row === rows;
					const jx = edge ? 0 : (2 * rng() - 1) * drift * stepX * 0.45;
					const jy = edge ? 0 : (2 * rng() - 1) * drift * stepY * 0.45;
					return [col * stepX + jx, row * stepY + jy] as [number, number];
				})
			);
		}
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const [a, b, c, d] = [
					grid[row][col],
					grid[row][col + 1],
					grid[row + 1][col + 1],
					grid[row + 1][col]
				];
				const tris =
					(row + col) % 2
						? [
								[a, b, d],
								[b, c, d]
							]
						: [
								[a, b, c],
								[a, c, d]
							];
				for (const tri of tris) {
					const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 / width;
					const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 / height;
					const field = 0.5 + 0.5 * Math.sin(phase + (cx + cy) * (2 + spread * 5));
					const idx = Math.min(COLORS - 1, Math.floor(field * COLORS));
					out += el('polygon', {
						points: tri.map(([x, y]) => `${num(x)},${num(y)}`).join(' '),
						fill: colors[idx]
					});
				}
			}
		}
		return out;
	}
};

export default lowPoly;
