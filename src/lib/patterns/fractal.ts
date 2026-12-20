import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = {
	type: 'choice',
	options: ['triangle', 'carpet'],
	default: 'triangle'
};
const COUNT: NumberParamDef = { type: 'number', min: 1, max: 6, step: 1, default: 2 };
const DEPTH: NumberParamDef = { type: 'number', min: 1, max: 6, step: 1, default: 4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Smallest hole drawn, as a share of the shorter side: finer ones blur into noise and only cost bytes, so recursion stops there. */
const HOLE_MIN = 0.003;
/** ...and never below this many pixels, for small screens and thin strips. */
const HOLE_PX = 2;
/** Most tiles on one canvas, which bounds render time and file size on Custom strips (DEV-04). */
const MAX_TILES = 400;
/** Lowest noise frequency of the color zones, per shorter side: one broad sweep. */
const FREQ_MIN = 0.4;
/** Highest noise frequency, on the same scale: a few patches. */
const FREQ_MAX = 1.2;
/** Strongest straight ramp under the noise of the zones, per shorter side: bands that run across. */
const RAMP_MAX = 1.5;

/**
 * One filled shape: a whole tile (`hole` false) or a hole cut out of it, both already cut to the
 * canvas. `level` is 0 for a tile and the recursion level for a hole (1 the largest); `band`
 * indexes the pattern colors. Holes never overlap each other, only the tile they sit in.
 */
export interface Shape {
	points: Point[];
	level: number;
	band: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/**
 * Geometry of the fractal: the tiles of a lattice, each a Sierpinski triangle or carpet. Tiles fit
 * the shorter side exactly, `count` of them, so wider screens show more tiles, not bigger ones
 * (DEV-05). It depends only on the canvas size, the params and the seed, never on colors, so light
 * and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Shape[] {
	const carpet = params.type === 'carpet';
	const depth = Number(params.depth);

	// Seed: exactly 7 draws, in this order, before anything the params touch.
	const flip = rng() < 0.5;
	const phase = rng();
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();
	const offset = Math.floor(rng() * COLORS);

	// Local frame: u across the shorter side, v along the longer one, mirrored by the seed.
	const portrait = width <= height;
	const across = portrait ? width : height;
	const along = portrait ? height : width;
	const unit = across;
	const toXY = ([u, v]: Point): Point => {
		const w = flip ? along - v : v;
		return portrait ? [u, w] : [w, u];
	};
	const hole = Math.max(HOLE_PX, HOLE_MIN * unit);
	const side = Math.max(across / Number(params.count), Math.sqrt((width * height) / MAX_TILES));

	// Tiles in the local frame; a Sierpinski triangle only on the upward triangles of the lattice,
	// so the downward ones read as the holes of the next level up.
	const tiles: Point[][] = [];
	if (carpet) {
		const start = -phase * side;
		for (let v = start; v < along; v += side) {
			for (let u = 0; u < across - 1e-6; u += side) {
				tiles.push([
					[u, v],
					[u + side, v],
					[u + side, v + side],
					[u, v + side]
				]);
			}
		}
	} else {
		const rowH = (side * Math.sqrt(3)) / 2;
		const start = -phase * 2 * rowH;
		for (let r = 0, v = start; v < along; r++, v += rowH) {
			const shift = r % 2 === 1 ? side / 2 : 0;
			for (let u = shift - side; u < across; u += side) {
				if (u + side <= 0) continue;
				tiles.push([
					[u + side / 2, v],
					[u + side, v + rowH],
					[u, v + rowH]
				]);
			}
		}
	}

	// Each tile takes a color shift from a smooth field, split into COLORS zones of equal size, so
	// neighbouring tiles mostly share their colors and no color takes over.
	const values = tiles.map((tile) => {
		const [cx, cy] = toXY([
			tile.reduce((s, p) => s + p[0], 0) / tile.length,
			tile.reduce((s, p) => s + p[1], 0) / tile.length
		]);
		const x = cx / unit;
		const y = cy / unit;
		return noise(x * freq, y * freq) + ramp * (x * Math.cos(angle) + y * Math.sin(angle));
	});
	const shifts = new Array<number>(tiles.length);
	values
		.map((_, k) => k)
		.sort((a, b) => values[a] - values[b] || a - b)
		.forEach((k, rank) => (shifts[k] = offset + Math.floor((rank * COLORS) / tiles.length)));

	const shapes: Shape[] = [];
	const add = (points: Point[], level: number, shift: number) => {
		const clipped = clipPolygon(points.map(toXY), width, height);
		if (clipped.length >= 3)
			shapes.push({ points: clipped, level, band: (shift + level) % COLORS });
	};
	const outside = (points: Point[]) => {
		const us = points.map((p) => p[0]);
		const vs = points.map((p) => p[1]);
		return (
			Math.max(...us) <= 0 ||
			Math.min(...us) >= across ||
			Math.max(...vs) <= 0 ||
			Math.min(...vs) >= along
		);
	};

	// Recursion: the middle part of each piece becomes a hole, the rest splits again, until the
	// depth or the smallest hole is reached. Pieces off the canvas are dropped early.
	const triangle = (t: Point[], level: number, shift: number) => {
		if (level > depth || side / 2 ** level < hole || outside(t)) return;
		const [a, b, c] = t;
		const ab = mid(a, b);
		const bc = mid(b, c);
		const ca = mid(c, a);
		add([ab, bc, ca], level, shift);
		triangle([a, ab, ca], level + 1, shift);
		triangle([ab, b, bc], level + 1, shift);
		triangle([ca, bc, c], level + 1, shift);
	};
	const square = ([u, v]: Point, s: number, level: number, shift: number) => {
		const third = s / 3;
		if (
			level > depth ||
			third < hole ||
			outside([
				[u, v],
				[u + s, v + s]
			])
		)
			return;
		const [u1, u2, v1, v2] = [u + third, u + 2 * third, v + third, v + 2 * third];
		add(
			[
				[u1, v1],
				[u2, v1],
				[u2, v2],
				[u1, v2]
			],
			level,
			shift
		);
		for (let j = 0; j < 3; j++) {
			for (let i = 0; i < 3; i++) {
				if (i !== 1 || j !== 1) square([u + i * third, v + j * third], third, level + 1, shift);
			}
		}
	};

	tiles.forEach((tile, k) => {
		if (outside(tile)) return;
		add(tile, 0, shifts[k]);
		if (carpet) square(tile[0], side, 1, shifts[k]);
		else triangle(tile, 1, shifts[k]);
	});
	return shapes;
}

/** A shape as path data: axis-aligned rectangles in the short `h`/`v` form, others as polygons. */
function shapePath(points: Point[]): string {
	if (points.length === 4) {
		const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
		if (y0 === y1 && x1 === x2 && y2 === y3 && x3 === x0) {
			return `M${num(x0)} ${num(y0)}H${num(x1)}V${num(y2)}H${num(x0)}Z`;
		}
	}
	return polygonPath(points);
}

/**
 * Shapes that repeat themselves at ever smaller scales: a lattice of Sierpinski triangles or
 * carpets, each hole level in the next color (catalog #20).
 */
const fractal: PatternModule = {
	id: 'fractal',
	name: 'Fractal',
	category: 'math',
	params: { type: TYPE, count: COUNT, depth: DEPTH },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		// Two layers of one path per color: tiles, then the holes painted over them.
		const tiles = colors.map(() => '');
		const holes = colors.map(() => '');
		for (const { points, level, band } of layout(width, height, params, rng)) {
			if (level === 0) tiles[band] += shapePath(points);
			else holes[band] += shapePath(points);
		}
		let out = el('rect', { width, height, fill: background });
		for (const layer of [tiles, holes]) {
			layer.forEach((d, band) => {
				if (d !== '') out += el('path', { d, fill: colors[band] });
			});
		}
		return out;
	}
};

export default fractal;
