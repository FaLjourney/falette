import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 5 };
const SCALE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const IRREGULARITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const STYLE: ChoiceParamDef = {
	type: 'choice',
	options: ['woodland', 'digital'],
	default: 'woodland'
};

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Noise period at scale 0 and 1, as a share of the shorter side: many small patches to a few big ones. */
const PERIOD_MIN = 0.15;
const PERIOD_MAX = 0.6;
/** Most periods on the canvas: long strips start the scale range here, which bounds file size. */
const MAX_PERIODS = 30;
/** Stretch of the patches along their axis: woodland camouflage runs in long, leaning blotches. */
const STRETCH = 1.7;
/** Largest lean of that axis from horizontal the seed can pick, in degrees, either way. */
const LEAN = 35;
/** Noise layers of each field: 2 at irregularity 0 would read as soft pebbles, so 3 always. */
const OCTAVES = 3;
/** Strength of each finer octave at irregularity 0 and 1: smooth lobes to ragged, torn edges. */
const GAIN_MIN = 0.35;
const GAIN_MAX = 0.6;
/** Domain warp at irregularity 0 and 1, in periods: it bends the patches into hooked, flowing lobes. */
const WARP_MIN = 0.15;
const WARP_MAX = 0.9;
/** Period of the warp field, in periods of the patches. */
const WARP_PERIOD = 1.6;
/** Offset between the noise planes of neighbouring layers, so each color has its own patches. */
const LAYER_SHIFT = 57.3;
/** Range of the seed's offset into the noise plane, in periods. */
const ORIGIN = 1000;
/** Grid cells per period for the woodland outlines: fine enough that, after smoothing, no corner shows. */
const CELLS = 26;
/** Most grid cells on any canvas, which bounds render time. */
const MAX_CELLS = 30000;
/** Square pixels per period in the digital style. */
const PIXELS = 22;
/** Most pixels on any canvas, which bounds file size on 4K screens at scale 0. */
const MAX_PIXELS = 24000;
/** How far each woodland layer reaches under the layers above it, in pixels, short of their edge: it
 * fills the gap under them, but never shares their outline, where both edges would anti-alias and
 * leave a hairline of the lower color. Above the smoothing error of the outlines (about 0.5 px). */
const TUCK = 1.5;
/** Largest distance in pixels a dropped outline point may lie off the simplified outline. */
const SIMPLIFY = 0.3;
/** Smallest patch or hole kept, as a share of the period squared: specks read as noise. */
const SPECK = 0.002;

/** One color layer: `band` indexes the pattern colors; `loops` are closed outlines, holes included (even-odd fill). */
export interface Layer {
	band: number;
	loops: Point[][];
}

/** Geometry of the camouflage: layers bottom first, over the background. */
export interface Layout {
	layers: Layer[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Closed level lines of `values` at 0 on a grid of `nx` by `ny` cells (marching squares). The grid
 * border must lie below 0, so every line closes. Saddles are split by the cell's mean value.
 */
function trace(
	values: Float64Array,
	nx: number,
	ny: number,
	at: (i: number, j: number) => Point
): Point[][] {
	const row = nx + 1;
	const horizontal = nx * (ny + 1);
	const total = horizontal + row * ny;
	const linkA = new Int32Array(total).fill(-1);
	const linkB = new Int32Array(total).fill(-1);
	const touched: number[] = [];
	const link = (e: number, f: number) => {
		if (linkA[e] < 0) {
			linkA[e] = f;
			touched.push(e);
		} else linkB[e] = f;
	};
	const join = (e: number, f: number) => {
		link(e, f);
		link(f, e);
	};
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const a = values[j * row + i];
			const b = values[j * row + i + 1];
			const c = values[(j + 1) * row + i + 1];
			const d = values[(j + 1) * row + i];
			const index = (a >= 0 ? 8 : 0) | (b >= 0 ? 4 : 0) | (c >= 0 ? 2 : 0) | (d >= 0 ? 1 : 0);
			if (index === 0 || index === 15) continue;
			const top = j * nx + i;
			const bottom = (j + 1) * nx + i;
			const left = horizontal + j * row + i;
			const right = left + 1;
			const high = a + b + c + d >= 0;
			if (index === 1 || index === 14) join(left, bottom);
			else if (index === 2 || index === 13) join(bottom, right);
			else if (index === 3 || index === 12) join(left, right);
			else if (index === 4 || index === 11) join(top, right);
			else if (index === 6 || index === 9) join(top, bottom);
			else if (index === 7 || index === 8) join(top, left);
			else if (index === 5 ? high : !high) {
				join(top, left);
				join(right, bottom);
			} else {
				join(top, right);
				join(left, bottom);
			}
		}
	}
	const point = (e: number): Point => {
		const isH = e < horizontal;
		const j = isH ? Math.floor(e / nx) : Math.floor((e - horizontal) / row);
		const i = isH ? e - j * nx : e - horizontal - j * row;
		const k = isH ? j * row + i + 1 : (j + 1) * row + i;
		const f0 = values[j * row + i];
		const t = f0 / (f0 - values[k]);
		const [x0, y0] = at(i, j);
		const [x1, y1] = isH ? at(i + 1, j) : at(i, j + 1);
		return [lerp(x0, x1, t), lerp(y0, y1, t)];
	};
	const seen = new Uint8Array(total);
	const loops: Point[][] = [];
	for (const start of touched) {
		if (seen[start]) continue;
		const points: Point[] = [];
		let previous = -1;
		let current = start;
		do {
			seen[current] = 1;
			points.push(point(current));
			const next = linkA[current] === previous ? linkB[current] : linkA[current];
			previous = current;
			current = next;
		} while (current >= 0 && current !== start);
		loops.push(points);
	}
	return loops;
}

/** One round of Chaikin corner cutting on a closed loop: it rounds off the grid's corners. */
function chaikin(points: readonly Point[]): Point[] {
	const out: Point[] = [];
	for (let i = 0; i < points.length; i++) {
		const [ax, ay] = points[i];
		const [bx, by] = points[(i + 1) % points.length];
		out.push(
			[0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by],
			[0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]
		);
	}
	return out;
}

/** The polyline without the points that lie within SIMPLIFY of it (Douglas-Peucker); both ends stay. */
function simplify(points: readonly Point[]): Point[] {
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack: [number, number][] = [[0, points.length - 1]];
	while (stack.length > 0) {
		const [i, j] = stack.pop()!;
		const [ax, ay] = points[i];
		const dx = points[j][0] - ax;
		const dy = points[j][1] - ay;
		const length = Math.hypot(dx, dy);
		let far = -1;
		let farthest = SIMPLIFY;
		for (let k = i + 1; k < j; k++) {
			const [px, py] = points[k];
			const d =
				length > 0
					? Math.abs((px - ax) * dy - (py - ay) * dx) / length
					: Math.hypot(px - ax, py - ay);
			if (d > farthest) [far, farthest] = [k, d];
		}
		if (far >= 0) {
			keep[far] = 1;
			stack.push([i, far], [far, j]);
		}
	}
	return points.filter((_, k) => keep[k] === 1);
}

/** Absolute area of a closed polygon (shoelace). */
function area(points: readonly Point[]): number {
	let sum = 0;
	for (let i = 0; i < points.length; i++) {
		const [x0, y0] = points[i];
		const [x1, y1] = points[(i + 1) % points.length];
		sum += x0 * y1 - x1 * y0;
	}
	return Math.abs(sum) / 2;
}

/** Value at which `share` of `values` lies above. */
function quantile(values: Float64Array, share: number): number {
	const sorted = Float64Array.from(values).sort();
	return sorted[Math.min(sorted.length - 1, Math.floor((1 - share) * sorted.length))];
}

/**
 * Geometry of the camouflage. It depends only on the canvas size, the params and the seed, never
 * on colors, so light and dark variants match (MODE-01). Each layer is where its own noise field
 * lies above a threshold; the thresholds give every layer and the background an equal visible share.
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const n = Number(params.layers);
	const irregularity = Number(params.irregularity);
	const digital = params.style === 'digital';

	// Seed: exactly 4 draws, in this order, before anything the params touch.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const originX = ORIGIN * rng();
	const originY = ORIGIN * rng();
	const lean = (LEAN * (2 * rng() - 1) * Math.PI) / 180;

	// Patches follow the shorter side, so wider screens show more of them (DEV-05). Scale zooms
	// around the centre, so the seed keeps its pattern across scales.
	const unit = Math.min(width, height);
	const lowest = Math.max(PERIOD_MIN * unit, Math.sqrt((width * height) / MAX_PERIODS));
	const period = lerp(lowest, Math.max(PERIOD_MAX * unit, lowest), Number(params.scale));
	const gain = lerp(GAIN_MIN, GAIN_MAX, irregularity);
	const warp = lerp(WARP_MIN, WARP_MAX, irregularity);
	const cos = Math.cos(lean);
	const sin = Math.sin(lean);
	/** Field values of every layer at a point, bottom layer first. */
	const fields = (x: number, y: number): number[] => {
		const px = (x - width / 2) / period;
		const py = (y - height / 2) / period;
		let u = (px * cos + py * sin) / STRETCH + originX;
		let v = -px * sin + py * cos + originY;
		const wu = noise(u / WARP_PERIOD + 311.7, v / WARP_PERIOD);
		const wv = noise(u / WARP_PERIOD, v / WARP_PERIOD + 173.1);
		u += warp * wu;
		v += warp * wv;
		return Array.from({ length: n }, (_, k) =>
			fbm2D(noise, u + k * LAYER_SHIFT, v - k * LAYER_SHIFT, OCTAVES, gain)
		);
	};

	// Sample grid: pixels for the digital style; for woodland, nodes one cell past every edge, held
	// below every level there so all outlines close, and the cut at the edge is exact.
	// Digital pixels are whole canvas pixels wide, so their edges never anti-alias into seams.
	const cell = digital
		? Math.max(1, Math.round(Math.max(period / PIXELS, Math.sqrt((width * height) / MAX_PIXELS))))
		: Math.max(period / CELLS, Math.sqrt((width * height) / MAX_CELLS));
	const across = Math.max(1, Math.ceil(width / cell - 1e-9));
	const down = Math.max(1, Math.ceil(height / cell - 1e-9));
	const nx = digital ? across : across + 2;
	const ny = digital ? down : down + 2;
	const cols = digital ? nx : nx + 1;
	const rows = digital ? ny : ny + 1;
	const step = digital ? cell : width / across;
	const stepY = digital ? cell : height / down;
	const at = (i: number, j: number): Point =>
		digital
			? [Math.min(width, (i + 0.5) * cell), Math.min(height, (j + 0.5) * cell)]
			: [(i - 1) * step, (j - 1) * stepY];
	const inside = (i: number, j: number) => digital || (i > 0 && i < nx && j > 0 && j < ny);

	const raw = Array.from({ length: n }, () => new Float64Array(cols * rows));
	const samples = Array.from({ length: n }, () => [] as number[]);
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const values = fields(...at(i, j));
			for (let k = 0; k < n; k++) {
				raw[k][j * cols + i] = values[k];
				if (inside(i, j)) samples[k].push(values[k]);
			}
		}
	}
	// Layer k covers 1 / (k + 2) of the canvas: after the n - 1 - k layers above it, every layer and the
	// background show about equally, at every seed. Each layer also reaches under the layers above it,
	// TUCK pixels short of their edge (the field minus its slope times TUCK), so no edge of an upper
	// patch lies over a gap, and no two edges coincide. Pixels have no anti-aliased edges to hide.
	const levels = Array.from({ length: n }, (_, k) =>
		quantile(Float64Array.from(samples[k]), 1 / (k + 2))
	);
	const grids: Float64Array[] = [];
	for (let k = n - 1; k >= 0; k--) {
		const grid = raw[k].map((value) => value - levels[k]);
		const above = grids[0];
		if (above) {
			for (let j = 0; j < rows; j++) {
				for (let i = 0; i < cols; i++) {
					const m = j * cols + i;
					let tuck = 0;
					if (!digital) {
						const east = above[j * cols + Math.min(cols - 1, i + 1)];
						const west = above[j * cols + Math.max(0, i - 1)];
						const south = above[Math.min(rows - 1, j + 1) * cols + i];
						const north = above[Math.max(0, j - 1) * cols + i];
						const gx = (east - west) / (2 * step);
						const gy = (south - north) / (2 * stepY);
						tuck = TUCK * Math.hypot(gx, gy);
					}
					grid[m] = Math.max(grid[m], above[m] - tuck);
				}
			}
		}
		grids.unshift(grid);
	}

	const layers: Layer[] = [];
	if (digital) {
		for (let k = 0; k < n; k++) {
			// Runs of covered pixels per row, as rectangles cut at the canvas edges.
			const loops: Point[][] = [];
			for (let j = 0; j < ny; j++) {
				const y0 = j * cell;
				const y1 = Math.min(height, y0 + cell);
				let start = -1;
				for (let i = 0; i <= nx; i++) {
					const on = i < nx && grids[k][j * cols + i] >= 0;
					if (on && start < 0) start = i;
					if (!on && start >= 0) {
						const x0 = start * cell;
						const x1 = Math.min(width, i * cell);
						loops.push([
							[x0, y0],
							[x1, y0],
							[x1, y1],
							[x0, y1]
						]);
						start = -1;
					}
				}
			}
			layers.push({ band: k, loops });
		}
		return { layers };
	}
	const speck = SPECK * period * period;
	for (let k = 0; k < n; k++) {
		const grid = grids[k];
		for (let i = 0; i < cols; i++) {
			grid[i] = grid[(rows - 1) * cols + i] = -1;
		}
		for (let j = 0; j < rows; j++) grid[j * cols] = grid[j * cols + cols - 1] = -1;
		const loops: Point[][] = [];
		for (const loop of trace(grid, nx, ny, at)) {
			const smooth = chaikin(chaikin(loop));
			const kept = simplify([...smooth, smooth[0]]).slice(0, -1);
			if (kept.length >= 3 && area(kept) >= speck) loops.push(kept);
		}
		layers.push({ band: k, loops });
	}
	return { layers };
}

/**
 * Layered organic patches in several colors, like a camouflage print: woodland blotches traced
 * from warped noise, or the same patches as square pixels (catalog #82).
 */
const camouflage: PatternModule = {
	id: 'camouflage',
	name: 'Camouflage',
	category: 'organic',
	params: { layers: LAYERS, scale: SCALE, irregularity: IRREGULARITY, style: STYLE },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const { layers } = layout(width, height, params, rng);
		let out = el('rect', { width, height, fill: background });
		for (const { band, loops } of layers) {
			let d = '';
			for (const loop of loops) {
				const clipped = clipPolygon(loop, width, height);
				if (clipped.length >= 3) d += polygonPath(clipped);
			}
			if (d) out += el('path', { d, fill: colors[band], 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default camouflage;
