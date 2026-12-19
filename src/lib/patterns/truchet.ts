import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const STYLE: ChoiceParamDef = { type: 'choice', options: ['arcs', 'diagonals'], default: 'arcs' };
const COUNT: NumberParamDef = { type: 'number', min: 4, max: 30, step: 1, default: 10 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 1 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Line width at thickness 0, as a share of the tile: fine lines. */
const LINE_MIN = 0.04;
/** Line width at thickness 1, on the same scale: just below 0.41 (√2 - 1), where the two arcs of a tile would touch. */
const LINE_MAX = 0.38;
/** Thinnest line in pixels: finer ones fade to a pale blur on small screens. Tiles are at least 3.3 px (count 30 on a 100 px side), so it stays below LINE_MAX. */
const LINE_PX = 1;
/** Most tiles on one canvas, which bounds render time and file size: only Custom strips past about 4:1 at the top counts reach it (DEV-04). */
const MAX_TILES = 6000;
/** Lowest noise frequency of the color zones of diagonals, per shorter side: one broad flow. */
const FREQ_MIN = 0.35;
/** Highest noise frequency, on the same scale: a few patches, still several tiles wide at count 4. */
const FREQ_MAX = 1.1;
/** Strongest straight ramp under the noise of the zones, per shorter side: bands that run across. */
const RAMP_MAX = 1.2;
/**
 * Regular arrangements the seed picks from, shown at variation 0: which tiles are turned. All
 * alike, leaning either way (diagonal waves or stripes), a checkerboard (rings or diamonds), and
 * alternating rows or columns (zigzags).
 */
const BASES: ((i: number, j: number) => boolean)[] = [
	() => false,
	() => true,
	(i, j) => ((i + j) & 1) === 1,
	(_, j) => (j & 1) === 1,
	(i) => (i & 1) === 1
];

/**
 * One line of the maze. Arcs: `points` are the side midpoints the line passes and `centers` the
 * tile corner each quarter arc turns around, one fewer than the points; a closed loop repeats its
 * first point at the end. Diagonals: one tile diagonal from `points[0]` to `points[1]`.
 * `band` indexes the pattern colors.
 */
export interface Line {
	band: number;
	points: Point[];
	centers: Point[];
	closed: boolean;
}

/** Geometry of the maze: tile size, half the line width and every line. */
export interface Layout {
	diagonals: boolean;
	tileX: number;
	tileY: number;
	half: number;
	lines: Line[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the maze. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const diagonals = params.style === 'diagonals';
	const flip = Number(params.variation) / 2;

	// Seed: exactly 6 draws, in this order, for both styles, before anything the params touch.
	const base = BASES[Math.floor(rng() * BASES.length)];
	const tileSeed = (rng() * 2 ** 32) >>> 0;
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();

	// Tiles follow the shorter side, so wider screens show more tiles, not bigger ones (DEV-05),
	// up to MAX_TILES. Whole tiles fill the canvas exactly, a few percent off square at most at
	// the usual counts, so every arc ends on an edge at right angles and needs no cutting.
	const unit = Math.min(width, height);
	const target = Math.max(unit / Number(params.count), Math.sqrt((width * height) / MAX_TILES));
	const cols = Math.max(1, Math.round(width / target));
	const rows = Math.max(1, Math.round(height / target));
	const tileX = width / cols;
	const tileY = height / rows;
	const lineWidth = lerp(LINE_MIN, LINE_MAX, Number(params.thickness)) * Math.min(tileX, tileY);
	const half = Math.max(LINE_PX, lineWidth) / 2;
	const x = (i: number) => i * tileX;
	const y = (j: number) => j * tileY;

	// A tile is turned when the base says so, unless its own draw flips it: at variation 1 half of
	// the tiles flip, which is a fully random maze. The draw comes from the tile's position, so
	// raising variation only adds flips, and a bigger canvas keeps the tiles it shares.
	const turned = (i: number, j: number) => {
		const hash = (tileSeed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca77)) >>> 0;
		return base(i, j) !== mulberry32(hash)() < flip;
	};

	if (diagonals) {
		// Diagonals join into networks that can span the canvas, so a color per network would let
		// one color take over. Instead a smooth field splits the tiles into zones of equal size,
		// one per color, and every diagonal takes the color of its zone.
		const lines: Line[] = [];
		const values: number[] = [];
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) {
				const points: Point[] = turned(i, j)
					? [
							[x(i + 1), y(j)],
							[x(i), y(j + 1)]
						]
					: [
							[x(i), y(j)],
							[x(i + 1), y(j + 1)]
						];
				const u = (x(i) + tileX / 2) / unit;
				const v = (y(j) + tileY / 2) / unit;
				values.push(noise(u * freq, v * freq) + ramp * (u * Math.cos(angle) + v * Math.sin(angle)));
				lines.push({ band: 0, points, centers: [], closed: false });
			}
		}
		const order = values.map((_, k) => k).sort((a, b) => values[a] - values[b] || a - b);
		order.forEach((k, rank) => (lines[k].band = Math.floor((rank * COLORS) / order.length)));
		return { diagonals, tileX, tileY, half, lines };
	}

	// Arcs: two quarter arcs per tile (Smith tiles) join side midpoints, rounding the top left and
	// bottom right corners or, turned, the top right and bottom left ones. Nodes are the midpoints
	// of the horizontal sides, then of the vertical ones.
	const top = (i: number, j: number) => j * cols + i;
	const left = (i: number, j: number) => (rows + 1) * cols + j * (cols + 1) + i;
	const nodes: Point[] = [];
	for (let j = 0; j <= rows; j++) {
		for (let i = 0; i < cols; i++) nodes.push([x(i) + tileX / 2, y(j)]);
	}
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i <= cols; i++) nodes.push([x(i), y(j) + tileY / 2]);
	}
	const arcs: { a: number; b: number; center: Point }[] = [];
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			if (turned(i, j)) {
				arcs.push({ a: top(i, j), b: left(i + 1, j), center: [x(i + 1), y(j)] });
				arcs.push({ a: left(i, j), b: top(i, j + 1), center: [x(i), y(j + 1)] });
			} else {
				arcs.push({ a: top(i, j), b: left(i, j), center: [x(i), y(j)] });
				arcs.push({ a: left(i + 1, j), b: top(i, j + 1), center: [x(i + 1), y(j + 1)] });
			}
		}
	}

	// Every midpoint joins at most two arcs, so the arcs form simple lines: open ones from edge to
	// edge, traced first, then closed loops. Each line keeps the index of its lowest arc.
	const at = new Int32Array(2 * nodes.length).fill(-1);
	arcs.forEach(({ a, b }, e) => {
		for (const node of [a, b]) at[at[2 * node] < 0 ? 2 * node : 2 * node + 1] = e;
	});
	const used = new Uint8Array(arcs.length);
	const traced: { line: Line; low: number }[] = [];
	const trace = (start: number, first: number) => {
		const points: Point[] = [nodes[start]];
		const centers: Point[] = [];
		let node = start;
		let e = first;
		let low = first;
		while (e >= 0 && !used[e]) {
			used[e] = 1;
			low = Math.min(low, e);
			node = arcs[e].a === node ? arcs[e].b : arcs[e].a;
			centers.push(arcs[e].center);
			points.push(nodes[node]);
			e = at[2 * node] === e ? at[2 * node + 1] : at[2 * node];
		}
		traced.push({ line: { band: 0, points, centers, closed: e >= 0 }, low });
	};
	nodes.forEach((_, node) => {
		const e = at[2 * node];
		if (at[2 * node + 1] < 0 && e >= 0 && !used[e]) trace(node, e);
	});
	arcs.forEach(({ a }, e) => {
		if (!used[e]) trace(a, e);
	});

	// Each line gets one color: a draw from its lowest arc puts the lines in random order, and the
	// colors split that order into five runs of equal total length, so a long line never leaves one
	// color dominant. Lines that a step of variation leaves alone keep their draw, and most keep
	// their color: a global balance (longest line first) would recolor most of the maze instead.
	const key = (low: number) => mulberry32((tileSeed ^ Math.imul(low + 1, 0xc2b2ae35)) >>> 0)();
	const ranked = traced
		.map(({ line, low }) => ({ line, key: key(low) }))
		.sort((p, q) => p.key - q.key);
	let done = 0;
	let band = -1;
	ranked.forEach(({ line }, r) => {
		const size = line.centers.length;
		const run = Math.floor(((done + size / 2) / arcs.length) * COLORS);
		// A long line can span a whole run; never skip a color, and keep a line for each one left.
		band = Math.min(band + 1, Math.max(run, COLORS - (ranked.length - r)));
		line.band = band;
		done += size;
	});
	return { diagonals, tileX, tileY, half, lines: traced.map(({ line }) => line) };
}

const pt = ([x, y]: Point) => `${num(x)} ${num(y)}`;

/**
 * One arc line as a band of width 2·half, in one closed path: the left side forward, then the
 * right side back; a closed loop is two rings in opposite directions, so its middle stays open.
 * Each quarter arc keeps its centre and grows or shrinks by half, so the sides are exact arcs and
 * meet smoothly at the midpoints, where all arcs are perpendicular to the tile sides. An open
 * line starts and ends on a canvas edge, its ends lying on the edge itself.
 */
function arcBand({ points, centers, closed }: Line, rx: number, ry: number, half: number): string {
	const steps = centers.length;
	// Sweep 1 turns clockwise on screen, and then the left side of travel is the outer one.
	const sweeps = centers.map(([cx, cy], k) => {
		const [ax, ay] = points[k];
		const [bx, by] = points[k + 1];
		return (ax - cx) * (by - cy) - (ay - cy) * (bx - cx) > 0 ? 1 : 0;
	});
	const left = (k: number) => (sweeps[k] ? half : -half);
	// A midpoint lies straight beside or above its centre, so the offset moves it along that axis.
	const side = (k: number, p: Point, delta: number): Point => {
		const [cx, cy] = centers[k];
		return Math.abs(p[0] - cx) > Math.abs(p[1] - cy)
			? [p[0] + Math.sign(p[0] - cx) * delta, p[1]]
			: [p[0], p[1] + Math.sign(p[1] - cy) * delta];
	};
	const arc = (delta: number, sweep: number, to: Point) =>
		`A${num(rx + delta)} ${num(ry + delta)} 0 0 ${sweep} ${pt(to)}`;

	let d = `M${pt(side(0, points[0], left(0)))}`;
	for (let k = 0; k < steps; k++) {
		d += arc(left(k), sweeps[k], side(k, points[k + 1], left(k)));
	}
	const end = side(steps - 1, points[steps], -left(steps - 1));
	d += closed ? `ZM${pt(end)}` : `L${pt(end)}`;
	for (let k = steps - 1; k >= 0; k--) {
		d += arc(-left(k), 1 - sweeps[k], side(k, points[k], -left(k)));
	}
	return `${d}Z`;
}

/**
 * One diagonal as a rectangle with square ends reaching half a width past the corners, cut to the
 * canvas: where lines meet at a corner they overlap, so they join without seams and at right
 * angles form a mitred corner. Every rectangle turns the same way, so overlaps in one path stay
 * filled.
 */
function diagonalBand([[x0, y0], [x1, y1]]: Point[], half: number, w: number, h: number): string {
	const length = Math.hypot(x1 - x0, y1 - y0);
	const dx = ((x1 - x0) / length) * half;
	const dy = ((y1 - y0) / length) * half;
	const outline = clipPolygon(
		[
			[x0 - dx - dy, y0 - dy + dx],
			[x1 + dx - dy, y1 + dy + dx],
			[x1 + dx + dy, y1 + dy - dx],
			[x0 - dx + dy, y0 - dy - dx]
		],
		w,
		h
	);
	return outline.length < 3 ? '' : polygonPath(outline);
}

/**
 * Small square tiles, each with two quarter arcs or a diagonal, turned at random so the lines
 * join across tiles into a maze (catalog #9). Every arc line has its own color; diagonals, which
 * join into large networks, are colored by zones.
 */
const truchet: PatternModule = {
	id: 'truchet',
	name: 'Truchet',
	category: 'tiles-textiles',
	params: { style: STYLE, count: COUNT, thickness: THICKNESS, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { diagonals, tileX, tileY, half, lines } = layout(width, height, params, rng);
		// One path per color: arc lines never touch, and diagonals that overlap merge.
		const paths = colors.map(() => '');
		for (const line of lines) {
			paths[line.band] += diagonals
				? diagonalBand(line.points, half, width, height)
				: arcBand(line, tileX / 2, tileY / 2, half);
		}
		let out = el('rect', { width, height, fill: background });
		paths.forEach((d, band) => {
			if (d !== '') out += el('path', { d, fill: colors[band] });
		});
		return out;
	}
};

export default truchet;
