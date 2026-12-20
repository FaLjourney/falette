import { deltaEOK, gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import { clipPolygon, polygonEl, polygonPath, ribbon, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const LAND: NumberParamDef = { type: 'number', min: 0.15, max: 0.6, step: 0.05, default: 0.35 };
const SCALE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const RIPPLES: NumberParamDef = { type: 'number', min: 0, max: 6, step: 1, default: 3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: four land heights plus the ink of the coast, ripples and mountains. */
const COLORS = 5;
/** Land heights; each band starts at this share of the land area, counted from the coast up, so higher land is ever rarer and every band shows. */
const BANDS = [0, 0.42, 0.7, 0.87];
/** Period of the coarsest noise layer at scale 0, as a share of the shorter side: a scatter of small isles. */
const PERIOD_MIN = 0.3;
/** ...and at scale 1: a few large islands. */
const PERIOD_MAX = 1.1;
/** Most periods on the canvas, so 24:1 strips keep a readable map and a bounded grid. */
const MAX_PERIODS = 30;
/** Noise layers: enough for ragged capes and bays without grid noise. */
const OCTAVES = 5;
/** Grid cells per period of the coarsest layer: about 2.5 per period of the finest. */
const CELLS = 40;
/** Most grid cells, which bounds render time on 4K and strips. */
const MAX_CELLS = 60000;
/** Coast line width as a share of the shorter side, and its least width in pixels. */
const COAST = 0.004;
const MIN_COAST = 1.4;
/** Ripple line width as a share of the coast line width. */
const RIPPLE_WIDTH = 0.45;
/** Distance between ripple lines, as a share of the shorter side, and its least value in pixels. */
const RIPPLE_GAP = 0.014;
const MIN_GAP = 3;
/** Opacity of the first ripple and of the last at most ripples: the sea calms away from the coast. */
const RIPPLE_NEAR = 0.75;
const RIPPLE_FAR = 0.2;
/** Width of the shallow-water tint around the coast, in ripple gaps past the last ripple. */
const SHALLOW = 1.5;
/** Opacity of the shallow-water tint. */
const SHALLOW_OPACITY = 0.1;
/** Spacing of mountain glyphs as a share of the shorter side, and the glyph width as a share of it. */
const PEAK_GAP = 0.05;
const PEAK_SIZE = 0.7;
/** Least distance from a glyph's centre to the coast, in glyph widths, so no peak hangs over the sea. */
const PEAK_INLAND = 0.6;
/** Opacity of the shaded east flank of a mountain. */
const PEAK_SHADE = 0.3;
/** Range of the seed's offset into the noise plane, in noise periods. */
const ORIGIN = 1000;
/** Largest distance in pixels a dropped point may lie off the simplified outline. */
const SIMPLIFY = 0.35;
/** Least OKLab lightness difference between the ink and the background, so lines always read. */
const CONTRAST = 0.3;
/** Value of the grid ring around everything: far below every level, so every contour closes. */
const LOW = -1e6;

/** A mountain glyph: foot centre and width in pixels. */
export interface Peak {
	x: number;
	y: number;
	size: number;
}

/** Geometry of the map. Loops are closed polygons, cut to the canvas only when drawn. */
export interface Layout {
	/** Outline of the shallow-water tint around the coast. */
	shallow: Point[][];
	/** Loops of each land band, coast first; each band is filled with the even-odd rule. */
	bands: Point[][][];
	/** Loops of each ripple line, nearest the coast first. */
	ripples: Point[][][];
	coastWidth: number;
	rippleWidth: number;
	peaks: Peak[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Closed contour loops of a grid at `level` (marching squares). The grid's outer ring is LOW, so
 * every line closes. Saddles are split by the cell's mean, so lines never cross.
 */
function contours(
	values: Float64Array,
	nx: number,
	ny: number,
	level: number,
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
			const index =
				(a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
			if (index === 0 || index === 15) continue;
			const top = j * nx + i;
			const bottom = (j + 1) * nx + i;
			const left = horizontal + j * row + i;
			const right = left + 1;
			const high = (a + b + c + d) / 4 >= level;
			if (index === 1 || index === 14) join(left, bottom);
			else if (index === 2 || index === 13) join(bottom, right);
			else if (index === 3 || index === 12) join(left, right);
			else if (index === 4 || index === 11) join(top, right);
			else if (index === 6 || index === 9) join(top, bottom);
			else if (index === 7 || index === 8) join(top, left);
			else if ((index === 5) === high) {
				join(top, left);
				join(right, bottom);
			} else {
				join(top, right);
				join(left, bottom);
			}
		}
	}
	const point = (e: number): Point => {
		let i: number;
		let j: number;
		let k: number;
		let across: boolean;
		if (e < horizontal) {
			j = Math.floor(e / nx);
			i = e - j * nx;
			k = j * row + i + 1;
			across = true;
		} else {
			j = Math.floor((e - horizontal) / row);
			i = e - horizontal - j * row;
			k = (j + 1) * row + i;
			across = false;
		}
		const v0 = values[j * row + i];
		const t = (level - v0) / (values[k] - v0);
		const [x0, y0] = at(i, j);
		const [x1, y1] = across ? at(i + 1, j) : at(i, j + 1);
		return [lerp(x0, x1, t), lerp(y0, y1, t)];
	};
	const seen = new Uint8Array(total);
	const out: Point[][] = [];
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
		} while (current !== start && current >= 0);
		if (points.length >= 3) out.push(smooth(points));
	}
	return out;
}

/** One Chaikin pass to round the grid's corners, then Douglas-Peucker to drop needless points. */
function smooth(loop: readonly Point[]): Point[] {
	const n = loop.length;
	const cut: Point[] = [];
	for (let i = 0; i < n; i++) {
		const [ax, ay] = loop[i];
		const [bx, by] = loop[(i + 1) % n];
		cut.push(
			[0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by],
			[0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]
		);
	}
	const points = [...cut, cut[0]];
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack: [number, number][] = [
		[0, Math.floor(points.length / 2)],
		[Math.floor(points.length / 2), points.length - 1]
	];
	keep[Math.floor(points.length / 2)] = 1;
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
	return points.filter((_, k) => keep[k] === 1).slice(0, -1);
}

/**
 * Geometry of the map: a noise height field cut at a sea level that leaves `land` of the canvas
 * dry, its heights split into bands, and ripple lines at even distances from the coast. It
 * depends only on the canvas size, the params and the seed, never on colors, so light and dark
 * variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const land = Number(params.land);
	const ripples = Number(params.ripples);

	// Seed: exactly 4 draws, in this order, before anything the params touch.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const originX = ORIGIN * rng();
	const originY = ORIGIN * rng();
	const peakSeed = (rng() * 2 ** 32) >>> 0;

	// Islands follow the shorter side, so wider screens show more of them (DEV-05). Scale zooms
	// around the canvas centre, so a seed keeps its coastline.
	const unit = Math.min(width, height);
	const lowest = Math.max(PERIOD_MIN * unit, Math.sqrt((width * height) / MAX_PERIODS));
	const period = lerp(lowest, Math.max(PERIOD_MAX * unit, lowest), Number(params.scale));
	const field = (x: number, y: number) =>
		fbm2D(noise, (x - width / 2) / period + originX, (y - height / 2) / period + originY, OCTAVES);

	const coastWidth = Math.max(MIN_COAST, COAST * unit);
	const rippleWidth = coastWidth * RIPPLE_WIDTH;
	const gap = Math.max(MIN_GAP, RIPPLE_GAP * unit);
	const reach = (ripples + SHALLOW) * gap;

	// The grid reaches `margin` cells past every edge, so coasts just off the canvas still send
	// ripples onto it, then one ring of LOW that closes every loop.
	const cell = Math.max(period / CELLS, Math.sqrt((width * height) / MAX_CELLS));
	const across = Math.max(1, Math.round(width / cell));
	const down = Math.max(1, Math.round(height / cell));
	const cx = width / across;
	const cy = height / down;
	const margin = Math.ceil(reach / Math.min(cx, cy)) + 1;
	const nx = across + 2 * margin + 2;
	const ny = down + 2 * margin + 2;
	const row = nx + 1;
	const at = (i: number, j: number): Point => [(i - margin - 1) * cx, (j - margin - 1) * cy];
	const size = row * (ny + 1);
	const values = new Float64Array(size).fill(LOW);
	const inside: number[] = [];
	for (let j = 1; j < ny; j++) {
		for (let i = 1; i < nx; i++) {
			const [x, y] = at(i, j);
			const v = field(x, y);
			values[j * row + i] = v;
			if (x >= 0 && x <= width && y >= 0 && y <= height) inside.push(v);
		}
	}
	// Sea level and band levels are quantiles of the heights on the canvas, so every seed shows
	// the same share of land and every band.
	inside.sort((a, b) => a - b);
	const quantile = (q: number) =>
		inside[Math.min(inside.length - 1, Math.floor(q * inside.length))];
	const levels = BANDS.map((b) => quantile(1 - land + land * b));
	const sea = levels[0];

	// Distance to the coast for every grid node: the exact crossings of the coast on grid edges
	// seed it, two sweeps pass on each node's nearest crossing (vector distance transform).
	const nearX = new Float64Array(size);
	const nearY = new Float64Array(size);
	const dist = new Float64Array(size).fill(Infinity);
	const offer = (k: number, px: number, py: number, x: number, y: number) => {
		const d = Math.hypot(px - x, py - y);
		if (d < dist[k]) {
			dist[k] = d;
			nearX[k] = px;
			nearY[k] = py;
		}
	};
	for (let j = 1; j < ny; j++) {
		for (let i = 1; i < nx; i++) {
			const k = j * row + i;
			const [x, y] = at(i, j);
			for (const [di, dj] of [
				[1, 0],
				[0, 1]
			] as const) {
				if (i + di >= nx || j + dj >= ny) continue;
				const m = k + di + dj * row;
				const v0 = values[k];
				const v1 = values[m];
				if (v0 >= sea === v1 >= sea) continue;
				const t = (sea - v0) / (v1 - v0);
				const px = x + di * cx * t;
				const py = y + dj * cy * t;
				offer(k, px, py, x, y);
				offer(m, px, py, x + di * cx, y + dj * cy);
			}
		}
	}
	const pass = (k: number, m: number, x: number, y: number) => {
		if (dist[m] < Infinity) offer(k, nearX[m], nearY[m], x, y);
	};
	for (let sweep = 0; sweep < 2; sweep++) {
		const s = sweep === 0 ? 1 : -1;
		for (let jj = 1; jj < ny; jj++) {
			const j = s > 0 ? jj : ny - jj;
			const y = (j - margin - 1) * cy;
			for (let ii = 1; ii < nx; ii++) {
				const i = s > 0 ? ii : nx - ii;
				const k = j * row + i;
				const x = (i - margin - 1) * cx;
				const up = k - s * row;
				pass(k, up - 1, x, y);
				pass(k, up, x, y);
				pass(k, up + 1, x, y);
				pass(k, k - s, x, y);
			}
			for (let ii = nx - 1; ii >= 1; ii--) {
				const i = s > 0 ? ii : nx - ii;
				pass(j * row + i, j * row + i + s, (i - margin - 1) * cx, y);
			}
		}
	}
	// Signed nearness to land: positive inland, negative at sea, LOW on the outer ring.
	const near = new Float64Array(size).fill(LOW);
	for (let j = 1; j < ny; j++) {
		for (let i = 1; i < nx; i++) {
			const k = j * row + i;
			const d = Math.min(dist[k], reach * 4);
			near[k] = values[k] >= sea ? d : -d;
		}
	}

	const bands = levels.map((level) => contours(values, nx, ny, level, at));
	const shallow = contours(near, nx, ny, -(ripples + SHALLOW) * gap, at);
	const rippleLoops: Point[][][] = [];
	for (let r = 1; r <= ripples; r++) rippleLoops.push(contours(near, nx, ny, -r * gap, at));

	// Mountains on a jittered grid anchored at the canvas centre, each cell with its own stream,
	// kept on the highest two bands and away from the coast.
	const sample = (grid: Float64Array, x: number, y: number) => {
		const fx = x / cx + margin + 1;
		const fy = y / cy + margin + 1;
		const i = Math.floor(fx);
		const j = Math.floor(fy);
		const u = fx - i;
		const v = fy - j;
		const k = j * row + i;
		return lerp(lerp(grid[k], grid[k + 1], u), lerp(grid[k + row], grid[k + row + 1], u), v);
	};
	const peakGap = PEAK_GAP * unit;
	const peaks: Peak[] = [];
	const half = (n: number) => Math.ceil(n / peakGap / 2);
	for (let b = -half(height); b <= half(height); b++) {
		for (let a = -half(width); a <= half(width); a++) {
			const next = mulberry32(
				(peakSeed ^ Math.imul(a + 4096, 73856093) ^ Math.imul(b + 4096, 19349663)) >>> 0
			);
			const x = width / 2 + (a + 0.6 * (next() - 0.5)) * peakGap;
			const y = height / 2 + (b + 0.6 * (next() - 0.5)) * peakGap;
			const scale = 0.75 + 0.5 * next();
			const size = PEAK_SIZE * peakGap * scale;
			if (x < size || x > width - size || y < size || y > height - size / 4) continue;
			if (sample(values, x, y) < levels[2] || sample(near, x, y) < PEAK_INLAND * size) continue;
			peaks.push({ x, y, size });
		}
	}
	return { shallow, bands, ripples: rippleLoops, coastWidth, rippleWidth, peaks };
}

/** Loops cut to the canvas as one even-odd path, so lakes stay open. '' when nothing shows. */
function fillPath(
	loops: readonly Point[][],
	width: number,
	height: number,
	attrs: Record<string, string | number>
): string {
	let d = '';
	for (const loop of loops) {
		const cut = clipPolygon(loop, width, height);
		if (cut.length >= 3) d += polygonPath(cut);
	}
	return d === '' ? '' : el('path', { d, 'fill-rule': 'evenodd', ...attrs });
}

/**
 * Loops as lines `lineWidth` wide: strokes where their full width stays on the canvas, and
 * outlines cut exactly at the edge for the runs near or past it, so nothing is drawn outside
 * the viewBox (ENG-01).
 */
function linePaths(
	loops: readonly Point[][],
	lineWidth: number,
	width: number,
	height: number,
	color: string,
	opacity: number
): string {
	const inset = lineWidth / 2 + 1;
	const safe = ([x, y]: Point) =>
		x >= inset && x <= width - inset && y >= inset && y <= height - inset;
	const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
	let d = '';
	let cut = '';
	for (const loop of loops) {
		const n = loop.length;
		const flags = loop.map(safe);
		const change = flags.findIndex((f, i) => f !== flags[(i + n - 1) % n]);
		if (change < 0) {
			if (flags[0]) d += `M${at(loop[0])}L${loop.slice(1).map(at).join(' ')}Z`;
			continue;
		}
		// Runs of points with the same flag, from the first change; each run overlaps its neighbours by one point.
		let s = 0;
		while (s < n) {
			const flag = flags[(change + s) % n];
			let e = s;
			while (e + 1 < n && flags[(change + e + 1) % n] === flag) e++;
			const run: Point[] = [];
			for (let k = s - 1; k <= e + 1; k++) run.push(loop[(change + k + n) % n]);
			if (flag) d += `M${at(run[1])}L${run.slice(2, -1).map(at).join(' ')}`;
			else
				cut += polygonEl(ribbon(run, lineWidth), width, height, {
					fill: color,
					'fill-opacity': opacity
				});
			s = e + 1;
		}
	}
	const stroke =
		d === ''
			? ''
			: el('path', {
					d,
					fill: 'none',
					stroke: color,
					'stroke-opacity': opacity,
					'stroke-width': lineWidth,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
	return stroke + cut;
}

/** The color moved away from the background in lightness only, when it lies within CONTRAST of it. */
function inkColor(color: string, ground: Oklab): string {
	const lab = hexToOklab(color.slice(1));
	if (Math.abs(lab.L - ground.L) >= CONTRAST) return color;
	const up = lab.L >= ground.L ? ground.L + CONTRAST <= 1 : ground.L - CONTRAST < 0;
	return `#${oklabToHex(gamutMap({ L: up ? ground.L + CONTRAST : ground.L - CONTRAST, a: lab.a, b: lab.b }))}`;
}

/**
 * Islands with ragged noise coastlines on an open sea, like a fantasy world map: land in height
 * bands, an inked coast with ripple lines around it, and mountain glyphs on the high ground. A
 * top-down map, so it fills the whole frame instead of rising from the bottom (catalog #95).
 */
const fantasyMap: PatternModule = {
	id: 'fantasy-map',
	name: 'Fantasy map',
	category: 'landscape',
	params: { land: LAND, scale: SCALE, ripples: RIPPLES },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const map = layout(width, height, params, rng);
		const ground = hexToOklab(background.slice(1));
		// The ink is the palette color most different from the background (OKLab distance), so the
		// coast reads on every palette; the other four fill the land from the coast up.
		let inkIndex = 0;
		colors.forEach((c, i) => {
			if (
				deltaEOK(hexToOklab(c.slice(1)), ground) >
				deltaEOK(hexToOklab(colors[inkIndex].slice(1)), ground)
			)
				inkIndex = i;
		});
		const ink = inkColor(colors[inkIndex], ground);
		const fills = colors.filter((_, i) => i !== inkIndex);

		let out = el('rect', { width, height, fill: background });
		out += fillPath(map.shallow, width, height, { fill: ink, 'fill-opacity': SHALLOW_OPACITY });
		map.ripples.forEach((loops, r) => {
			const opacity = lerp(RIPPLE_NEAR, RIPPLE_FAR, r / Math.max(1, RIPPLES.max - 1));
			out += linePaths(loops, map.rippleWidth, width, height, ink, Number(opacity.toFixed(2)));
		});
		map.bands.forEach((loops, b) => {
			out += fillPath(loops, width, height, { fill: fills[b] });
		});
		// Mountains: a shaded east flank, then the inked ridge line over it.
		let shade = '';
		let ridge = '';
		for (const { x, y, size } of map.peaks) {
			const h = size * 0.7;
			const top: Point = [x - size * 0.05, y - h];
			shade += polygonPath([top, [x + size / 2, y], [x + size * 0.08, y]]);
			ridge += polygonPath(
				ribbon([[x - size / 2, y], top, [x + size / 2, y]], map.rippleWidth * 1.4)
			);
		}
		if (shade !== '') out += el('path', { d: shade, fill: ink, 'fill-opacity': PEAK_SHADE });
		if (ridge !== '') out += el('path', { d: ridge, fill: ink });
		out += linePaths(map.bands[0], map.coastWidth, width, height, ink, 1);
		return out;
	}
};

export default fantasyMap;
