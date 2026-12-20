import { clipPolygon, polygonPath, ribbon, type Point } from '../engine/geometry';
import { createNoise2D, fbm2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 7 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 90, step: 5, default: 20 };
const WATER: ChoiceParamDef = { type: 'choice', options: ['river', 'none'], default: 'river' };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: three districts, parks and water, main roads. */
const COLORS = 5;
/** District colors: the first three pattern colors. */
const DISTRICTS = 3;
/** Pattern color of parks (faded) and water. */
const GREEN = 3;
/** Pattern color of the main roads. */
const ROAD = 4;
/** Blocks between two main roads, along each axis: a power of two, so regular grids split evenly. */
const CELLS = 4;
/** Longest block side the seed can pick, as a multiple of the short one: from square to 1:1.8. */
const ASPECT_MAX = 1.8;
/** A piece stops splitting below this many blocks along both axes: 1.5 keeps whole blocks at variation 0. */
const STOP = 1.5;
/** Spread of that limit at variation 1, ±: big and small blocks mix. */
const STOP_SPREAD = 0.5;
/** Spread of the split position at variation 1, ±, as a share of the piece: never closer than 20% to a side. */
const SPLIT_SPREAD = 0.3;
/** Shift of each main road at variation 1, ±, as a share of the main road spacing. */
const SHIFT = 0.2;
/** Half width of a main road, as a share of the block size. */
const MAIN_HALF = 0.13;
/** Half width of a street (the first two splits inside a main road cell), same scale. */
const STREET_HALF = 0.065;
/** Half width of a lane (deeper splits), same scale. */
const LANE_HALF = 0.04;
/** Half width of the colored center of a main road, as a share of its half width. */
const CENTER = 0.5;
/** Narrowest road half width in pixels: finer gaps blur away on small screens. */
const HALF_PX = 0.75;
/** Corner radius of a block, as a share of the block size: rounded map corners. */
const ROUND = 0.07;
/** Largest gap in pixels between a rounded corner and its true arc: small corners take fewer points, which keeps long strips small. */
const CORNER_TOLERANCE = 0.2;
/** Most straight pieces per rounded corner. */
const CORNER_STEPS = 8;
/** Share of blocks that are parks. */
const PARKS = 0.09;
/** Opacity of parks, so they read lighter than water of the same color. */
const PARK_OPACITY = 0.55;
/** Lowest and highest noise frequency of the districts, per shorter side: one to a few zones. */
const DISTRICT_MIN = 0.6;
const DISTRICT_MAX = 1.6;
/** Chance that a seed has a diagonal avenue cutting across the grid. */
const AVENUE_CHANCE = 0.65;
/** River half width, as a share of the shorter side, and its embankment road, same scale. */
const RIVER_HALF = 0.055;
const BANK = 0.018;
/** Meander amplitude of the river, as a share of the shorter side, and its noise frequency. */
const MEANDER = 0.35;
const MEANDER_FREQ = 0.9;
/** River samples per shorter side: short pieces keep the bends smooth. */
const RIVER_STEPS = 160;
/** Most blocks on a canvas, which bounds render time and file size on long strips (DEV-04). */
const MAX_BLOCKS = 4000;

/** A city block: a rounded rectangle in canvas pixels, and what it holds. */
export interface Block {
	points: Point[];
	/** District color index, or -1 for a park. */
	band: number;
}

/** A straight road band across the canvas: its outline before clipping. */
export interface Band {
	casing: Point[];
	center: Point[];
}

/** Geometry of the map: blocks, main roads (the avenue included) and the river outline. */
export interface Layout {
	blocks: Block[];
	roads: Band[];
	river: { bank: Point[]; water: Point[] } | null;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Stream for one index of a family, from the family seed: positions never reshuffle. */
const hashed = (seed: number, i: number, j = 0) =>
	mulberry32((seed ^ Math.imul(i + 7919, 0x9e3779b1) ^ Math.imul(j + 104729, 0x85ebca77)) >>> 0);

/** A rectangle with rounded corners, corners listed clockwise in frame coordinates. */
function roundedRect(x0: number, y0: number, x1: number, y1: number, r: number): Point[] {
	const out: Point[] = [];
	const piece = 2 * Math.acos(1 - Math.min(1, CORNER_TOLERANCE / Math.max(r, 1e-9)));
	const steps = Math.max(1, Math.min(CORNER_STEPS, Math.ceil(Math.PI / 2 / piece)));
	const corners: [number, number, number][] = [
		[x1 - r, y0 + r, -Math.PI / 2],
		[x1 - r, y1 - r, 0],
		[x0 + r, y1 - r, Math.PI / 2],
		[x0 + r, y0 + r, Math.PI]
	];
	for (const [cx, cy, start] of corners) {
		for (let s = 0; s <= steps; s++) {
			const a = start + (s / steps) * (Math.PI / 2);
			out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
		}
	}
	return out;
}

/**
 * Geometry of the map. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01). The street grid lives in a frame turned by
 * `angle` around the canvas center: main roads split it into cells, and each cell splits in two
 * again and again into blocks, like a k-d tree.
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const variation = Number(params.variation);
	const theta = (Number(params.angle) * Math.PI) / 180;

	// Seed: exactly 13 draws, in this order, before anything the params touch.
	const aspect = lerp(1, ASPECT_MAX, rng());
	const longAxis = rng() < 0.5 ? 0 : 1;
	const phaseP = rng();
	const phaseQ = rng();
	const shiftSeed = (rng() * 2 ** 32) >>> 0;
	const cellSeed = (rng() * 2 ** 32) >>> 0;
	const districts = createNoise2D((rng() * 2 ** 32) >>> 0);
	const districtFreq = lerp(DISTRICT_MIN, DISTRICT_MAX, rng());
	const riverNoise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const riverAt = lerp(0.3, 0.7, rng());
	const avenue = rng() < AVENUE_CHANCE;
	const avenueTurn = lerp(30, 60, rng()) * (Math.PI / 180);
	const avenueAt = lerp(-0.25, 0.25, rng());

	const unit = Math.min(width, height);
	const cx = width / 2;
	const cy = height / 2;
	const reach = Math.hypot(width, height) / 2;
	// Blocks follow the shorter side, so wider screens show more blocks, not bigger ones (DEV-05).
	const b = Math.max(unit / Number(params.count), Math.sqrt((width * height) / MAX_BLOCKS));
	const bp = longAxis === 0 ? b * aspect : b;
	const bq = longAxis === 0 ? b : b * aspect;
	const half = (share: number) => Math.max(HALF_PX, share * b);
	const mainHalf = half(MAIN_HALF);
	const cos = Math.cos(theta);
	const sin = Math.sin(theta);
	const toCanvas = ([p, q]: Point): Point => [cx + p * cos - q * sin, cy + p * sin + q * cos];

	// Main road positions along one axis, each shifted by its own draw, so a bigger canvas or a
	// new variation keeps the roads it shares.
	const mains = (spacing: number, phase: number, axis: number): number[] => {
		const first = Math.floor(-reach / spacing - phase) - 1;
		const last = Math.ceil(reach / spacing - phase) + 1;
		const out: number[] = [];
		for (let k = first; k <= last; k++) {
			const shift = variation * SHIFT * (2 * hashed(shiftSeed, k, axis)() - 1);
			out.push((k + phase + shift) * spacing);
		}
		return out;
	};
	const ps = mains(CELLS * bp, phaseP, 0);
	const qs = mains(CELLS * bq, phaseQ, 1);

	// One cell split again and again: across its longer side (counted in blocks) at the middle,
	// or near it with variation, until both sides are under STOP blocks. Every piece takes the
	// same three draws, so variation only moves splits and never reshuffles the stream.
	const blocks: Block[] = [];
	const leaf = (x0: number, y0: number, x1: number, y1: number, h: number[], park: boolean) => {
		const ix0 = x0 + h[3];
		const ix1 = x1 - h[1];
		const iy0 = y0 + h[0];
		const iy1 = y1 - h[2];
		if (ix1 - ix0 < 1 || iy1 - iy0 < 1) return;
		const r = Math.min(ROUND * b, (ix1 - ix0) / 2, (iy1 - iy0) / 2);
		const points = roundedRect(ix0, iy0, ix1, iy1, r).map(toCanvas);
		let xMin = Infinity;
		let xMax = -Infinity;
		let yMin = Infinity;
		let yMax = -Infinity;
		for (const [x, y] of points) {
			xMin = Math.min(xMin, x);
			xMax = Math.max(xMax, x);
			yMin = Math.min(yMin, y);
			yMax = Math.max(yMax, y);
		}
		if (xMax <= 0 || xMin >= width || yMax <= 0 || yMin >= height) return;
		blocks.push({ points, band: park ? -1 : 0 });
	};
	// `h` holds the road half widths on the top, right, bottom and left sides of the piece.
	const split = (
		x0: number,
		y0: number,
		x1: number,
		y1: number,
		h: number[],
		depth: number,
		next: () => number
	) => {
		const stopDraw = next();
		const splitDraw = next();
		const parkDraw = next();
		const along = (x1 - x0) / bp;
		const across = (y1 - y0) / bq;
		const stop = STOP * (1 + variation * STOP_SPREAD * (2 * stopDraw - 1));
		if (Math.max(along, across) < stop || depth > 12) {
			leaf(x0, y0, x1, y1, h, parkDraw < PARKS);
			return;
		}
		const t = 0.5 + variation * SPLIT_SPREAD * (2 * splitDraw - 1);
		const road = half(depth < 2 ? STREET_HALF : LANE_HALF);
		if (along >= across) {
			const m = lerp(x0, x1, t);
			split(x0, y0, m, y1, [h[0], road, h[2], h[3]], depth + 1, next);
			split(m, y0, x1, y1, [h[0], h[1], h[2], road], depth + 1, next);
		} else {
			const m = lerp(y0, y1, t);
			split(x0, y0, x1, m, [h[0], h[1], road, h[3]], depth + 1, next);
			split(x0, m, x1, y1, [road, h[1], h[2], h[3]], depth + 1, next);
		}
	};
	for (let i = 0; i + 1 < ps.length; i++) {
		for (let j = 0; j + 1 < qs.length; j++) {
			// Skip cells whose bounding box misses the canvas: long strips would split many in vain.
			const corners = [ps[i], ps[i + 1]].flatMap((p) =>
				[qs[j], qs[j + 1]].map((q) => toCanvas([p, q]))
			);
			const xs = corners.map(([x]) => x);
			const ys = corners.map(([, y]) => y);
			if (Math.max(...xs) <= 0 || Math.min(...xs) >= width) continue;
			if (Math.max(...ys) <= 0 || Math.min(...ys) >= height) continue;
			const h = [mainHalf, mainHalf, mainHalf, mainHalf];
			split(
				ps[i],
				qs[j],
				ps[i + 1],
				qs[j + 1],
				h,
				0,
				hashed(cellSeed, i - ps.length, j - qs.length)
			);
		}
	}

	// Districts: a smooth field ranks the blocks into equal shares, one per district color.
	const values = blocks.map(({ points }) => {
		const [x, y] = points[0];
		return districts((x / unit) * districtFreq, (y / unit) * districtFreq);
	});
	const homes = blocks.map((_, k) => k).filter((k) => blocks[k].band >= 0);
	homes.sort((a, c) => values[a] - values[c] || a - c);
	homes.forEach((k, rank) => (blocks[k].band = Math.floor((rank * DISTRICTS) / homes.length)));

	// Main roads: straight bands across the frame, longer than the canvas diagonal.
	const band = (from: Point, dir: Point, w: number): Point[] => {
		const [fx, fy] = from;
		const [dx, dy] = dir;
		const L = 2 * reach + 4 * w;
		return [
			[fx - dx * L - dy * w, fy - dy * L + dx * w],
			[fx + dx * L - dy * w, fy + dy * L + dx * w],
			[fx + dx * L + dy * w, fy + dy * L - dx * w],
			[fx - dx * L + dy * w, fy - dy * L - dx * w]
		];
	};
	const roads: Band[] = [];
	const road = (from: Point, dir: Point) =>
		roads.push({ casing: band(from, dir, mainHalf), center: band(from, dir, mainHalf * CENTER) });
	for (const p of ps) if (Math.abs(p) < reach + mainHalf) road(toCanvas([p, 0]), [-sin, cos]);
	for (const q of qs) if (Math.abs(q) < reach + mainHalf) road(toCanvas([0, q]), [cos, sin]);
	if (avenue) {
		const a = theta + avenueTurn;
		road(
			[cx - Math.sin(a) * avenueAt * unit, cy + Math.cos(a) * avenueAt * unit],
			[Math.cos(a), Math.sin(a)]
		);
	}

	// River: across the shorter side, meandering with noise, sampled finely enough for smooth bends.
	let river: Layout['river'] = null;
	if (params.water === 'river') {
		const across = width <= height;
		const length = across ? width : height;
		const at = riverAt * (across ? height : width);
		const steps = Math.ceil((RIVER_STEPS * (length + 2 * unit)) / unit);
		const line: Point[] = [];
		for (let s = 0; s <= steps; s++) {
			const u = -unit + (s / steps) * (length + 2 * unit);
			const off = MEANDER * unit * fbm2D(riverNoise, (u / unit) * MEANDER_FREQ, 0.5, 3);
			line.push(across ? [u, at + off] : [at + off, u]);
		}
		river = {
			bank: ribbon(line, 2 * (RIVER_HALF + BANK) * unit),
			water: ribbon(line, 2 * RIVER_HALF * unit)
		};
	}
	return { blocks, roads, river };
}

/**
 * A city street map seen from above: rounded blocks colored by district, parks, main roads with a
 * colored center line, a diagonal avenue on most seeds and an optional river with bridges. The
 * streets are the background showing between the blocks (catalog #96).
 */
const streetMap: PatternModule = {
	id: 'street-map',
	name: 'Street map',
	category: 'landscape',
	params: { count: COUNT, variation: VARIATION, angle: ANGLE, water: WATER },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { blocks, roads, river } = layout(width, height, params, rng);
		const cut = (points: Point[]) => {
			const clipped = clipPolygon(points, width, height);
			return clipped.length < 3 ? '' : polygonPath(clipped);
		};
		const paths = Array.from({ length: DISTRICTS + 1 }, () => '');
		for (const { points, band } of blocks) paths[band < 0 ? DISTRICTS : band] += cut(points);
		let out = el('rect', { width, height, fill: background });
		paths.forEach((d, k) => {
			if (d === '') return;
			out +=
				k === DISTRICTS
					? el('path', { d, fill: colors[GREEN], 'fill-opacity': PARK_OPACITY })
					: el('path', { d, fill: colors[k] });
		});
		if (river) {
			const bank = cut(river.bank);
			const water = cut(river.water);
			if (bank !== '') out += el('path', { d: bank, fill: background });
			if (water !== '') out += el('path', { d: water, fill: colors[GREEN] });
		}
		// Casings in the background color carry the main roads over the river as bridges.
		const casing = roads.map((r) => cut(r.casing)).join('');
		const center = roads.map((r) => cut(r.center)).join('');
		if (casing !== '') out += el('path', { d: casing, fill: background });
		if (center !== '') out += el('path', { d: center, fill: colors[ROAD] });
		return out;
	}
};

export default streetMap;
