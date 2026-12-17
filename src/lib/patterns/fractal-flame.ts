import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 4, step: 1, default: 3 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;
const ITERATIONS = 80000;
const BURN_IN = 20;
const MAX_GRID = 160;
const MAX_RUNS = 11500;

interface Transform {
	a: number;
	b: number;
	c: number;
	d: number;
	e: number;
	f: number;
	/** 0 sinusoidal, 1 spherical, 2 swirl. */
	variation: number;
	/** Position along the palette, 0..COLORS-1, blended by density. */
	colorPos: number;
	/** Cumulative selection weight in (0, 1]. */
	cumulative: number;
}

/**
 * Nonlinear variation of an affine-mapped point. Every branch stays bounded:
 * sinusoidal lands in [-1, 1], swirl preserves the radius, and spherical uses
 * 1 / (r^2 + 0.3) instead of the classic 1 / r^2 so points near the origin
 * cannot blow up to infinity.
 */
function vary(variation: number, x: number, y: number): [number, number] {
	if (variation === 0) return [Math.sin(x), Math.sin(y)];
	const r2 = x * x + y * y;
	if (variation === 1) {
		const k = 1 / (r2 + 0.3);
		return [x * k, y * k];
	}
	const s = Math.sin(r2);
	const c = Math.cos(r2);
	return [x * s - y * c, x * c + y * s];
}

/** Soft glowing curves from a chaos-game IFS with nonlinear variations. */
const fractalFlame: PatternModule = {
	id: 'fractal-flame',
	name: 'Fractal Flame',
	category: 'math',
	params: { layers: LAYERS, curve: CURVE, softness: SOFTNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const curve = Number(params.curve);
		const softness = Number(params.softness);

		// Seeded transforms: rotation * anisotropic scale * rotation keeps the
		// largest singular value at most 0.68, so the affine part always
		// contracts and the chaos game stays in a bounded region.
		const transforms: Transform[] = [];
		let totalWeight = 0;
		for (let i = 0; i < layers; i++) {
			const theta = rng() * Math.PI * 2;
			const phi = rng() * Math.PI * 2;
			const sx = 0.38 + rng() * 0.3;
			const sy = 0.38 + rng() * 0.3;
			const ct = Math.cos(theta);
			const st = Math.sin(theta);
			const cp = Math.cos(phi);
			const sp = Math.sin(phi);
			totalWeight += 0.6 + rng() * 0.8;
			transforms.push({
				a: ct * sx * cp - st * sy * sp,
				b: -ct * sx * sp - st * sy * cp,
				c: st * sx * cp + ct * sy * sp,
				d: -st * sx * sp + ct * sy * cp,
				e: (rng() * 2 - 1) * 0.55,
				f: (rng() * 2 - 1) * 0.55,
				// Offset per layer so small layer counts still mix variations.
				variation: (i + Math.floor(rng() * 3)) % 3,
				colorPos: layers === 1 ? 0 : (i * (COLORS - 1)) / (layers - 1),
				cumulative: totalWeight
			});
		}
		for (const t of transforms) t.cumulative /= totalWeight;

		// Density grid, at most ~160x160 cells whatever the export size.
		const cell = Math.max(width, height) / MAX_GRID;
		const cols = Math.max(1, Math.ceil(width / cell));
		const rows = Math.max(1, Math.ceil(height / cell));
		const density = new Float64Array(cols * rows);
		const colorSum = new Float64Array(cols * rows);

		// Points are stored first: attractor size and centre vary a lot per
		// seed, so the frame fit below uses the points' own percentile bounds
		// instead of a fixed flame-space window that leaves most seeds small
		// and off-centre.
		const px = new Float64Array(ITERATIONS);
		const py = new Float64Array(ITERATIONS);
		const pc = new Float64Array(ITERATIONS);
		let stored = 0;

		let x = rng() * 2 - 1;
		let y = rng() * 2 - 1;
		for (let iter = 0; iter < ITERATIONS + BURN_IN; iter++) {
			const pick = rng();
			let t = transforms[transforms.length - 1];
			for (const candidate of transforms) {
				if (pick <= candidate.cumulative) {
					t = candidate;
					break;
				}
			}
			const ax = t.a * x + t.b * y + t.e;
			const ay = t.c * x + t.d * y + t.f;
			const [vx, vy] = vary(t.variation, ax, ay);
			x = ax + (vx - ax) * curve;
			y = ay + (vy - ay) * curve;
			if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 3 || Math.abs(y) > 3) {
				x = rng() * 2 - 1;
				y = rng() * 2 - 1;
				continue;
			}
			if (iter < BURN_IN) continue;
			px[stored] = x;
			py[stored] = y;
			pc[stored] = t.colorPos;
			stored++;
		}

		// Fit the central 99% of points into the frame with a small margin,
		// stretching part-way toward each axis' own fit so wide/tall canvases
		// are filled without distorting the flame by the full aspect ratio.
		if (stored === 0) return el('rect', { width, height, fill: background });
		const sortedX = px.slice(0, stored).sort();
		const sortedY = py.slice(0, stored).sort();
		const lo = Math.floor(stored * 0.005);
		const hi = Math.min(stored - 1, Math.ceil(stored * 0.995));
		const centreX = (sortedX[lo] + sortedX[hi]) / 2;
		const centreY = (sortedY[lo] + sortedY[hi]) / 2;
		const halfX = Math.max(0.05, (sortedX[hi] - sortedX[lo]) / 2);
		const halfY = Math.max(0.05, (sortedY[hi] - sortedY[lo]) / 2);
		const fitX = (width * 0.46) / halfX;
		const fitY = (height * 0.46) / halfY;
		const uniform = Math.min(fitX, fitY);
		const scaleX = Math.pow(fitX, 0.65) * Math.pow(uniform, 0.35);
		const scaleY = Math.pow(fitY, 0.65) * Math.pow(uniform, 0.35);

		for (let i = 0; i < stored; i++) {
			const gx = Math.floor((width / 2 + (px[i] - centreX) * scaleX) / cell);
			const gy = Math.floor((height / 2 + (py[i] - centreY) * scaleY) / cell);
			// Small splat into neighbours so the glow has no hard cell edges.
			for (let dy = -1; dy <= 1; dy++) {
				const yy = gy + dy;
				if (yy < 0 || yy >= rows) continue;
				for (let dx = -1; dx <= 1; dx++) {
					const xx = gx + dx;
					if (xx < 0 || xx >= cols) continue;
					const w = dx === 0 && dy === 0 ? 1 : dx === 0 || dy === 0 ? 0.18 : 0.08;
					const idx = yy * cols + xx;
					density[idx] += w;
					colorSum[idx] += pc[i] * w;
				}
			}
		}

		// Render density as horizontal rect runs of equal colour and quantised
		// opacity. If a dense seed would exceed the element budget, aggregate
		// 2x2 cells (at most 80x80 runs) and render that instead.
		const gamma = 1.5 - softness;
		const render = (factor: number): string | null => {
			const c2 = Math.ceil(cols / factor);
			const r2 = Math.ceil(rows / factor);
			const aggDensity = new Float64Array(c2 * r2);
			const aggColor = new Float64Array(c2 * r2);
			let maxDensity = 0;
			for (let gy = 0; gy < rows; gy++) {
				for (let gx = 0; gx < cols; gx++) {
					const src = gy * cols + gx;
					if (density[src] === 0) continue;
					const dst = Math.floor(gy / factor) * c2 + Math.floor(gx / factor);
					aggDensity[dst] += density[src];
					aggColor[dst] += colorSum[src];
					if (aggDensity[dst] > maxDensity) maxDensity = aggDensity[dst];
				}
			}
			if (maxDensity === 0) return '';

			const logMax = Math.log1p(maxDensity);
			let out = '';
			let runs = 0;
			for (let gy = 0; gy < r2; gy++) {
				let runStart = -1;
				let runColor = -1;
				let runAlpha = 0;
				const flush = (end: number) => {
					if (runStart < 0) return;
					runs++;
					out += el('rect', {
						x: runStart * factor * cell,
						y: gy * factor * cell,
						width: (end - runStart) * factor * cell + 0.5,
						height: factor * cell + 0.5,
						fill: colors[runColor],
						'fill-opacity': runAlpha
					});
					runStart = -1;
				};
				for (let gx = 0; gx < c2; gx++) {
					const idx = gy * c2 + gx;
					const d = aggDensity[idx];
					const alpha = d === 0 ? 0 : Math.round(Math.pow(Math.log1p(d) / logMax, gamma) * 16) / 16;
					if (alpha < 0.04) {
						flush(gx);
						continue;
					}
					const colorIdx = Math.min(COLORS - 1, Math.max(0, Math.round(aggColor[idx] / d)));
					if (runStart >= 0 && colorIdx === runColor && alpha === runAlpha) continue;
					flush(gx);
					runStart = gx;
					runColor = colorIdx;
					runAlpha = alpha;
				}
				flush(c2);
				if (runs > MAX_RUNS) return null;
			}
			return out;
		};

		const body = render(1) ?? render(2) ?? '';
		return el('rect', { width, height, fill: background }) + body;
	}
};

export default fractalFlame;
