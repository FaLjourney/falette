import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 4, step: 1, default: 3 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;
/** Candidate genomes scored per seed; the best-shaped one is rendered. */
const CANDIDATES = 6;
const CANDIDATE_POINTS = 7000;
/** Alpha quantisation step and colour steps along the palette. */
const ALPHA_STEP = 0.045;
const COLOR_STEPS = 12;

interface Transform {
	a: number;
	b: number;
	c: number;
	d: number;
	e: number;
	f: number;
	/** 0 sinusoidal, 1 spherical, 2 swirl, 3 horseshoe, 4 handkerchief. */
	variation: number;
	/** Position along the palette, 0..COLORS-1. */
	colorPos: number;
	/** Cumulative selection weight in (0, 1]. */
	cumulative: number;
}

interface Points {
	px: Float64Array;
	py: Float64Array;
	pc: Float64Array;
	stored: number;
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
	if (variation === 2) {
		const s = Math.sin(r2);
		const c = Math.cos(r2);
		return [x * s - y * c, x * c + y * s];
	}
	const r = Math.sqrt(r2);
	if (variation === 3) {
		// Horseshoe: radius preserved, angle doubled into arcs.
		const k = 1 / (r + 0.05);
		return [(x - y) * (x + y) * k, 2 * x * y * k];
	}
	// Handkerchief: radius preserved, angle sheared by the radius.
	const theta = Math.atan2(y, x);
	return [r * Math.sin(theta + r), r * Math.cos(theta - r)];
}

function shuffled<T>(rng: () => number, items: readonly T[]): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * One random genome. Rotation * anisotropic scale * rotation keeps the
 * largest singular value at most 0.68, so the affine part always contracts.
 * Variations are dealt without repeats first, and colour positions span the
 * whole palette (ends included) whatever the layer count, so no palette
 * colour is structurally unreachable.
 */
function makeTransforms(rng: () => number, layers: number): Transform[] {
	const variations = shuffled(rng, [0, 1, 2, 3, 4]);
	const colorBase =
		layers === 2 ? [0.15, 3.85] : layers === 3 ? [0.15, 2, 3.85] : [0.1, 1.37, 2.63, 3.9];
	const colorPositions = shuffled(rng, colorBase);
	const transforms: Transform[] = [];
	let totalWeight = 0;
	for (let i = 0; i < layers; i++) {
		const theta = rng() * Math.PI * 2;
		const phi = rng() * Math.PI * 2;
		const sx = 0.4 + rng() * 0.24;
		const sy = Math.min(0.68, sx * (0.72 + rng() * 0.56));
		const ct = Math.cos(theta);
		const st = Math.sin(theta);
		const cp = Math.cos(phi);
		const sp = Math.sin(phi);
		const transAngle = rng() * Math.PI * 2;
		const transRadius = 0.2 + rng() * 0.38;
		totalWeight += 0.7 + rng() * 0.6;
		transforms.push({
			a: ct * sx * cp - st * sy * sp,
			b: -ct * sx * sp - st * sy * cp,
			c: st * sx * cp + ct * sy * sp,
			d: -st * sx * sp + ct * sy * cp,
			e: Math.cos(transAngle) * transRadius,
			f: Math.sin(transAngle) * transRadius,
			variation: variations[i % variations.length],
			colorPos: Math.max(0, Math.min(COLORS - 1, colorPositions[i] + (rng() - 0.5) * 0.3)),
			cumulative: totalWeight
		});
	}
	for (const t of transforms) t.cumulative /= totalWeight;
	return transforms;
}

/**
 * Chaos game. Colour is a state blended halfway toward each chosen
 * transform's palette position (the classic flame colouring), so a point's
 * colour depends on its recent path and the whole palette gradient appears,
 * not just the transforms' own positions.
 */
function runPoints(
	transforms: Transform[],
	curve: number,
	rng: () => number,
	count: number
): Points {
	const px = new Float64Array(count);
	const py = new Float64Array(count);
	const pc = new Float64Array(count);
	let stored = 0;
	let x = rng() * 2 - 1;
	let y = rng() * 2 - 1;
	let color = rng() * (COLORS - 1);
	for (let iter = 0; iter < count + 30 && stored < count; iter++) {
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
		color = (color + t.colorPos) / 2;
		if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 3 || Math.abs(y) > 3) {
			x = rng() * 2 - 1;
			y = rng() * 2 - 1;
			continue;
		}
		if (iter < 30) continue;
		px[stored] = x;
		py[stored] = y;
		pc[stored] = color;
		stored++;
	}
	return { px, py, pc, stored };
}

interface Fit {
	rx: Float64Array;
	ry: Float64Array;
	centreX: number;
	centreY: number;
	scaleX: number;
	scaleY: number;
}

/**
 * Rotates the point cloud so its principal axis follows the canvas' long
 * axis (plus a seeded jitter), then fits the central 99.6% of points into a
 * safe box (76% x 84% of the grid), stretching part-way toward each axis'
 * own fit. The flame therefore keeps a margin on every side instead of
 * being clipped by, or filling, the frame.
 */
function fitPoints(points: Points, cols: number, rows: number, jitter: number): Fit {
	const { px, py, stored } = points;
	const step = Math.max(1, Math.floor(stored / 4000));
	let meanX = 0;
	let meanY = 0;
	let samples = 0;
	for (let i = 0; i < stored; i += step) {
		meanX += px[i];
		meanY += py[i];
		samples++;
	}
	meanX /= samples;
	meanY /= samples;
	let sxx = 0;
	let syy = 0;
	let sxy = 0;
	for (let i = 0; i < stored; i += step) {
		const dx = px[i] - meanX;
		const dy = py[i] - meanY;
		sxx += dx * dx;
		syy += dy * dy;
		sxy += dx * dy;
	}
	const major = 0.5 * Math.atan2(2 * sxy, sxx - syy);
	let delta = (rows >= cols ? Math.PI / 2 : 0) - major + jitter;
	while (delta > Math.PI / 2) delta -= Math.PI;
	while (delta < -Math.PI / 2) delta += Math.PI;
	const cos = Math.cos(delta);
	const sin = Math.sin(delta);
	const rx = new Float64Array(stored);
	const ry = new Float64Array(stored);
	for (let i = 0; i < stored; i++) {
		const dx = px[i] - meanX;
		const dy = py[i] - meanY;
		rx[i] = dx * cos - dy * sin;
		ry[i] = dx * sin + dy * cos;
	}
	const sortedX = rx.slice().sort();
	const sortedY = ry.slice().sort();
	const lo = Math.floor(stored * 0.002);
	const hi = Math.min(stored - 1, Math.ceil(stored * 0.998));
	const centreX = (sortedX[lo] + sortedX[hi]) / 2;
	const centreY = (sortedY[lo] + sortedY[hi]) / 2;
	const halfX = Math.max(0.05, (sortedX[hi] - sortedX[lo]) / 2);
	const halfY = Math.max(0.05, (sortedY[hi] - sortedY[lo]) / 2);
	const fitX = (cols * 0.38) / halfX;
	const fitY = (rows * 0.42) / halfY;
	const uniform = Math.min(fitX, fitY);
	const scaleX = Math.pow(fitX, 0.8) * Math.pow(uniform, 0.2);
	const scaleY = Math.pow(fitY, 0.8) * Math.pow(uniform, 0.2);
	return { rx, ry, centreX, centreY, scaleX, scaleY };
}

/** Bilinear splat into density and colour-sum grids. */
function splat(
	points: Points,
	fit: Fit,
	cols: number,
	rows: number
): { density: Float64Array; colorSum: Float64Array } {
	const density = new Float64Array(cols * rows);
	const colorSum = new Float64Array(cols * rows);
	for (let i = 0; i < points.stored; i++) {
		const gx = cols / 2 + (fit.rx[i] - fit.centreX) * fit.scaleX;
		const gy = rows / 2 + (fit.ry[i] - fit.centreY) * fit.scaleY;
		const x0 = Math.floor(gx);
		const y0 = Math.floor(gy);
		const fx = gx - x0;
		const fy = gy - y0;
		for (let dy = 0; dy <= 1; dy++) {
			const yy = y0 + dy;
			if (yy < 0 || yy >= rows) continue;
			for (let dx = 0; dx <= 1; dx++) {
				const xx = x0 + dx;
				if (xx < 0 || xx >= cols) continue;
				const w = (dx === 1 ? fx : 1 - fx) * (dy === 1 ? fy : 1 - fy);
				const idx = yy * cols + xx;
				density[idx] += w;
				colorSum[idx] += points.pc[i] * w;
			}
		}
	}
	return { density, colorSum };
}

/** Separable blur with edge clamping; the glow's soft falloff. */
function blur(src: Float64Array, cols: number, rows: number, kernel: readonly number[]) {
	const radius = (kernel.length - 1) / 2;
	const kernelSum = kernel.reduce((sum, k) => sum + k, 0);
	const tmp = new Float64Array(src.length);
	const out = new Float64Array(src.length);
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < cols; x++) {
			let sum = 0;
			for (let k = -radius; k <= radius; k++) {
				const xx = Math.min(cols - 1, Math.max(0, x + k));
				sum += src[y * cols + xx] * kernel[k + radius];
			}
			tmp[y * cols + x] = sum / kernelSum;
		}
	}
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < cols; x++) {
			let sum = 0;
			for (let k = -radius; k <= radius; k++) {
				const yy = Math.min(rows - 1, Math.max(0, y + k));
				sum += tmp[yy * cols + x] * kernel[k + radius];
			}
			out[y * cols + x] = sum / kernelSum;
		}
	}
	return out;
}

/**
 * Shape quality of a candidate genome on a coarse grid: occupancy near a
 * third of the frame (neither scattered fragments nor a filled blob) and
 * mass not concentrated in a few hot cells. Scoring a handful of genomes
 * per seed is what makes coverage consistent from seed to seed.
 */
function scoreCandidate(
	transforms: Transform[],
	curve: number,
	rng: () => number,
	cols: number,
	rows: number,
	jitter: number,
	occupancyTarget: number
): number {
	const points = runPoints(transforms, curve, rng, CANDIDATE_POINTS);
	if (points.stored === 0) return Infinity;
	const fit = fitPoints(points, cols, rows, jitter);
	const { density } = splat(points, fit, cols, rows);
	let hit = 0;
	let total = 0;
	const positive: number[] = [];
	for (const d of density) {
		total += d;
		if (d > 0.15) hit++;
		if (d > 0) positive.push(d);
	}
	positive.sort((a, b) => b - a);
	const topCount = Math.max(1, Math.floor(cols * rows * 0.03));
	let top = 0;
	for (let i = 0; i < Math.min(topCount, positive.length); i++) top += positive[i];
	const occupancy = hit / (cols * rows);
	const concentration = top / (total || 1);
	return Math.abs(occupancy - occupancyTarget) + Math.max(0, concentration - 0.55) * 0.8;
}

/** Soft glowing curves from a chaos-game IFS with nonlinear variations. */
const fractalFlame: PatternModule = {
	id: 'fractal-flame',
	name: 'Fractal Flame',
	category: 'math',
	params: { layers: LAYERS, curve: CURVE, softness: SOFTNESS },
	// The grid already shrinks with the canvas; a softer halo reads better small.
	thumbParams: { softness: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const curve = Number(params.curve);
		const softness = Number(params.softness);

		// Grid follows the canvas size: a 240x300 thumbnail gets ~37x46 cells
		// instead of the full wallpaper grid, and huge exports stay capped.
		const longCells = Math.max(40, Math.min(200, Math.round(Math.max(width, height) / 6.5)));
		const cols =
			width >= height ? longCells : Math.max(24, Math.round((longCells * width) / height));
		const rows =
			height > width ? longCells : Math.max(24, Math.round((longCells * height) / width));
		const jitter = (rng() - 0.5) * 0.55;

		// Pick the best-shaped of a few seeded genomes (see scoreCandidate).
		const scoreLong = 44;
		const scoreCols =
			width >= height ? scoreLong : Math.max(18, Math.round((scoreLong * width) / height));
		const scoreRows =
			height > width ? scoreLong : Math.max(18, Math.round((scoreLong * height) / width));
		let transforms = makeTransforms(rng, layers);
		const occupancyTarget = layers === 2 ? 0.26 : layers === 4 ? 0.35 : 0.31;
		let bestScore = scoreCandidate(
			transforms,
			curve,
			rng,
			scoreCols,
			scoreRows,
			jitter,
			occupancyTarget
		);
		for (let k = 1; k < CANDIDATES; k++) {
			const candidate = makeTransforms(rng, layers);
			const score = scoreCandidate(
				candidate,
				curve,
				rng,
				scoreCols,
				scoreRows,
				jitter,
				occupancyTarget
			);
			if (score < bestScore) {
				bestScore = score;
				transforms = candidate;
			}
		}

		const iterations = Math.max(12000, Math.min(110000, cols * rows * 6));
		const points = runPoints(transforms, curve, rng, iterations);
		if (points.stored === 0) return el('rect', { width, height, fill: background });
		const fit = fitPoints(points, cols, rows, jitter);
		const splatted = splat(points, fit, cols, rows);

		// Blur density and colour together so their ratio (mean colour per
		// cell) stays a smooth field. Blur width in cells scales with the
		// grid, so a thumbnail is not
		// blurred by a wallpaper-sized kernel.
		const blurPasses = Math.max(1, Math.min(3, Math.round((softness * longCells) / 70)));
		let density = splatted.density;
		let colorSum = splatted.colorSum;
		for (let pass = 0; pass < blurPasses; pass++) {
			density = blur(density, cols, rows, [1, 2, 1]);
			colorSum = blur(colorSum, cols, rows, [1, 2, 1]);
		}

		// Exponential tone mapping against a robust reference (99.5th
		// percentile of the lit cells): bright cores, translucent wisps,
		// and one hot cell cannot flatten the rest.
		const positive = Float64Array.from(density.filter((d) => d > 0)).sort();
		if (positive.length === 0) return el('rect', { width, height, fill: background });
		const reference = positive[Math.min(positive.length - 1, Math.floor(positive.length * 0.995))];
		// Wide faint halo around the core density: the glow falloff.
		let halo = density;
		const haloPasses = Math.max(1, Math.round(longCells / 65));
		for (let pass = 0; pass < haloPasses; pass++) halo = blur(halo, cols, rows, [1, 2, 1]);
		const haloPositive = Float64Array.from(halo.filter((d) => d > 0)).sort();
		const haloReference =
			haloPositive[Math.min(haloPositive.length - 1, Math.floor(haloPositive.length * 0.995))] || 1;
		const cells = cols * rows;
		const logT = new Float64Array(cells).fill(-Infinity);
		const mask = new Float64Array(cells);
		const smoothstep = (edge: number, x: number) => {
			const u = Math.min(1, Math.max(0, x / edge));
			return u * u * (3 - 2 * u);
		};
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				const idx = y * cols + x;
				if (density[idx] > 0 || halo[idx] > 0) {
					const core = 1 - Math.exp((-2.2 * density[idx]) / reference);
					const glow = 0.55 * (1 - Math.exp((-2.2 * halo[idx]) / haloReference));
					logT[idx] = Math.log(Math.max(core, glow));
				}
				// Edge fade: tails dissolve before the frame instead of being
				// cut by it, whatever the seed does.
				mask[idx] =
					smoothstep(0.1, Math.min(x / (cols - 1), 1 - x / (cols - 1))) *
					smoothstep(0.07, Math.min(y / (rows - 1), 1 - y / (rows - 1)));
			}
		}

		// Normalise coverage: solve the alpha exponent so the mean alpha
		// (alpha-weighted coverage) hits a softness-dependent target for
		// every seed, lifting faint seeds and taming dense ones.
		const targetCoverage = 0.09 + 0.08 * softness;
		const meanAlpha = (gamma: number) => {
			let sum = 0;
			for (let i = 0; i < cells; i++) {
				if (logT[i] > -Infinity) sum += 0.95 * Math.exp(gamma * logT[i]) * mask[i];
			}
			return sum / cells;
		};
		let gammaLo = 0.12;
		let gammaHi = 5;
		for (let i = 0; i < 18; i++) {
			const gamma = (gammaLo + gammaHi) / 2;
			if (meanAlpha(gamma) > targetCoverage) gammaLo = gamma;
			else gammaHi = gamma;
		}
		const gamma = (gammaLo + gammaHi) / 2;
		const alpha = new Float64Array(cells);
		for (let i = 0; i < cells; i++) {
			if (logT[i] > -Infinity) alpha[i] = 0.95 * Math.exp(gamma * logT[i]) * mask[i];
		}

		// Colour: mean palette position per cell, partially histogram-
		// equalised (alpha-weighted quantiles) so all five palette colours
		// carry a fair share of the glow, then interpolated continuously
		// between palette colours in OKLCH instead of rounded to the nearest.
		// Colour field blurred further than density, so hue transitions
		// melt across the glow instead of patching into segments.
		let colorDensity = density;
		let colorBlurSum = colorSum;
		const colorBlurPasses = Math.max(1, Math.round(longCells / 100));
		for (let pass = 0; pass < colorBlurPasses; pass++) {
			colorDensity = blur(colorDensity, cols, rows, [1, 2, 1]);
			colorBlurSum = blur(colorBlurSum, cols, rows, [1, 2, 1]);
		}
		const colorPos = new Float64Array(cells);
		const lit: Array<[number, number]> = [];
		for (let i = 0; i < cells; i++) {
			if (colorDensity[i] > 0) colorPos[i] = colorBlurSum[i] / colorDensity[i];
			if (alpha[i] >= ALPHA_STEP / 2) lit.push([colorPos[i], alpha[i]]);
		}
		lit.sort((a, b) => a[0] - b[0]);
		const litWeight = lit.reduce((sum, pair) => sum + pair[1], 0) || 1;
		const knots: number[] = [];
		let accumulated = 0;
		let knotIndex = 0;
		for (const [value, weight] of lit) {
			accumulated += weight;
			while (knotIndex <= 16 && accumulated >= (litWeight * knotIndex) / 16) {
				knots.push(value);
				knotIndex++;
			}
		}
		while (knots.length < 17) knots.push(COLORS - 1);
		const equalise = (value: number) => {
			if (value <= knots[0]) return 0;
			if (value >= knots[16]) return COLORS - 1;
			for (let k = 1; k <= 16; k++) {
				if (value <= knots[k]) {
					const span = knots[k] - knots[k - 1] || 1e-9;
					return ((k - 1 + (value - knots[k - 1]) / span) / 16) * (COLORS - 1);
				}
			}
			return COLORS - 1;
		};
		const labs = colors.map((color) => hexToOklab(color.slice(1)));
		const paletteRamp: string[] = [];
		for (let step = 0; step <= COLOR_STEPS; step++) {
			const pos = (step / COLOR_STEPS) * (COLORS - 1);
			const index = Math.min(COLORS - 2, Math.floor(pos));
			paletteRamp.push(
				`#${oklabToHex(gamutMap(mixOklch(labs[index], labs[index + 1], pos - index)))}`
			);
		}

		// Quantise alpha and colour, merge horizontal runs and identical
		// runs stacked vertically, then emit one path per (alpha, colour)
		// bucket in grid coordinates under a single scale transform. A thin
		// same-colour stroke covers antialiasing hairlines between cells.
		interface Rect {
			x: number;
			y: number;
			w: number;
			h: number;
			bucket: number;
		}
		const buckets = new Int32Array(cells).fill(-1);
		for (let i = 0; i < cells; i++) {
			const alphaLevel = Math.round(alpha[i] / ALPHA_STEP);
			if (alphaLevel < 1) continue;
			const mapped = Math.max(
				0,
				Math.min(COLORS - 1, 2 + (0.3 * colorPos[i] + 0.7 * equalise(colorPos[i]) - 2) * 1.12)
			);
			buckets[i] = alphaLevel * 32 + Math.round((mapped / (COLORS - 1)) * COLOR_STEPS);
		}
		const rects: Rect[] = [];
		const open = new Map<string, Rect>();
		for (let y = 0; y < rows; y++) {
			const seen = new Set<string>();
			let x = 0;
			while (x < cols) {
				const bucket = buckets[y * cols + x];
				if (bucket < 0) {
					x++;
					continue;
				}
				let end = x + 1;
				while (end < cols && buckets[y * cols + end] === bucket) end++;
				const key = `${x}|${end - x}|${bucket}`;
				seen.add(key);
				const existing = open.get(key);
				if (existing) {
					existing.h++;
				} else {
					const rect: Rect = { x, y, w: end - x, h: 1, bucket };
					open.set(key, rect);
					rects.push(rect);
				}
				x = end;
			}
			for (const key of open.keys()) {
				if (!seen.has(key)) open.delete(key);
			}
		}

		const byBucket = new Map<number, string[]>();
		for (const rect of rects) {
			const subpath = `M${rect.x} ${rect.y}h${rect.w}v${rect.h}h-${rect.w}Z`;
			const list = byBucket.get(rect.bucket);
			if (list) list.push(subpath);
			else byBucket.set(rect.bucket, [subpath]);
		}
		const byAlpha = new Map<number, string[]>();
		for (const bucket of [...byBucket.keys()].sort((a, b) => a - b)) {
			const alphaLevel = Math.floor(bucket / 32);
			const fill = paletteRamp[bucket % 32];
			const path = el('path', { d: byBucket.get(bucket)!.join(''), fill, stroke: fill });
			const list = byAlpha.get(alphaLevel);
			if (list) list.push(path);
			else byAlpha.set(alphaLevel, [path]);
		}
		let groups = '';
		for (const alphaLevel of [...byAlpha.keys()].sort((a, b) => a - b)) {
			const opacity = alphaLevel * ALPHA_STEP;
			groups += el(
				'g',
				{ 'fill-opacity': opacity, 'stroke-opacity': opacity },
				byAlpha.get(alphaLevel)!.join('')
			);
		}
		const body = el(
			'g',
			{
				transform: `scale(${num(width / cols)} ${num(height / rows)})`,
				'stroke-width': 0.09
			},
			groups
		);
		return el('rect', { width, height, fill: background }) + body;
	}
};

export default fractalFlame;
