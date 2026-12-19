import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 2, max: 12, step: 1, default: 5 };
const FILL: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.8 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Share of cells holding a shape at density 0: sparse, still clearly a grid of shapes. */
const DENSITY_MIN = 0.4;
/** Share of 2x2 blocks merged into one big cell at variation 1: a quarter stay small, so there is always a mix of sizes. */
const MERGE_MAX = 0.75;
/** Lightest and heaviest weight of each shape kind the seed can pick: one seed leans to quarters, another to circles. */
const KIND_MIN = 0.3;
const KIND_MAX = 1.7;
/** Share of shapes on a colored cell painted in the background color: light cut-outs between the colored shapes. */
const BG_SHAPE = 0.3;
/** Side of the square shape as a share of its cell: a bold square framed by the cell. */
const SQUARE = 0.5;
/** Largest distance in pixels between a cut shape's polygon and its true curve. */
const TOLERANCE = 0.05;
/** Most cells on one canvas, which bounds render time and file size: only Custom strips near 24:1 at count 12 come close (DEV-04). */
const MAX_CELLS = 4000;

/** Shape kinds; `turn` picks the side of a half circle (top, right, bottom, left) or the corner of a quarter (clockwise from the top left). */
export type Kind = 'circle' | 'half' | 'quarter' | 'square';
const KINDS: readonly Kind[] = ['circle', 'half', 'quarter', 'square'];

/** The shape in a cell. `band` indexes the pattern colors; -1 is the background. */
export interface Shape {
	kind: Kind;
	turn: number;
	band: number;
}

/**
 * One square cell, or a merged 2x2 block, in whole pixels. Cells at the canvas edges reach past it
 * and are cut when drawn. `band` is the cell's color, -1 for the background; `shape` is null when
 * the cell is empty. The shape never has the cell's color.
 */
export interface Cell {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	band: number;
	shape: Shape | null;
}

/**
 * One axis of the grid: cell k spans lines k and k + 1, `from` and `to` are the first and last
 * cell on the canvas. Lines sit on whole pixels, so neighbouring cells meet without a hairline seam.
 */
interface Axis {
	line: (k: number) => number;
	from: number;
	to: number;
}

/**
 * Grid lines along one side of `length` pixels, centred: either a line or a cell centre sits on
 * the middle, whichever leaves more of the outermost cells on the canvas (at least half of them),
 * so the edges never show thin slivers. A side that holds a whole number of cells fits exactly.
 */
function axis(length: number, size: number): Axis {
	const centre = length / 2;
	const eps = 1e-9;
	const first = (o: number) => Math.floor(-centre / size - o + eps);
	const visible = (o: number) => centre / size + first(o) + 1 + o;
	const o = visible(-0.5) > visible(0) + eps ? -0.5 : 0;
	return {
		line: (k) => Math.round(centre + (k + o) * size),
		from: first(o),
		to: Math.ceil((length - centre) / size - o - eps) - 1
	};
}

/** Independent stream of one grid position, so cells keep their look when the grid grows. */
const stream = (seed: number, i: number, j: number) =>
	mulberry32((seed ^ Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca77)) >>> 0);

/** Order of `values` from lowest to highest; ties keep their order. */
const ranking = (values: readonly number[]) =>
	values.map((_, k) => k).sort((a, b) => values[a] - values[b] || a - b);

/**
 * Geometry and colors of the cells. It depends only on the canvas size, the params and the seed,
 * never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Cell[] {
	const density = DENSITY_MIN + (1 - DENSITY_MIN) * Number(params.density);

	// Seed: exactly 6 draws, in this order, before anything the params touch.
	const cellSeed = (rng() * 2 ** 32) >>> 0;
	const blockSeed = (rng() * 2 ** 32) >>> 0;
	const weights = KINDS.map(() => KIND_MIN + (KIND_MAX - KIND_MIN) * rng());
	const total = weights.reduce((sum, w) => sum + w, 0);

	// Cells follow the shorter side, so wider screens show more cells, not bigger ones (DEV-05),
	// up to MAX_CELLS.
	const unit = Math.min(width, height);
	const size = Math.max(unit / Number(params.count), Math.sqrt((width * height) / MAX_CELLS));
	const xs = axis(width, size);
	const ys = axis(height, size);

	// Blocks of 2x2 cells on the canvas, merged in the order of their own first draw, so raising
	// variation only merges more of them.
	const blocks: { bi: number; bj: number; next: () => number }[] = [];
	for (let bj = Math.floor(ys.from / 2); bj <= Math.floor(ys.to / 2); bj++) {
		for (let bi = Math.floor(xs.from / 2); bi <= Math.floor(xs.to / 2); bi++) {
			blocks.push({ bi, bj, next: stream(blockSeed, bi, bj) });
		}
	}
	const merged = Math.round(Number(params.variation) * MERGE_MAX * blocks.length);
	const big = new Set(ranking(blocks.map(({ next }) => next())).slice(0, merged));

	// Every cell, big or small, with its own stream.
	const cells: Cell[] = [];
	const streams: (() => number)[] = [];
	const add = (i: number, j: number, span: number, next: () => number) => {
		const [x0, x1, y0, y1] = [xs.line(i), xs.line(i + span), ys.line(j), ys.line(j + span)];
		cells.push({ x0, y0, x1, y1, band: -1, shape: null });
		streams.push(next);
	};
	blocks.forEach(({ bi, bj, next }, k) => {
		if (big.has(k)) return add(2 * bi, 2 * bj, 2, next);
		for (let j = 2 * bj; j < 2 * bj + 2; j++) {
			for (let i = 2 * bi; i < 2 * bi + 2; i++) {
				if (i >= xs.from && i <= xs.to && j >= ys.from && j <= ys.to) {
					add(i, j, 1, stream(cellSeed, i, j));
				}
			}
		}
	});

	// Each cell's six draws: color rank, color, shape rank, kind, turn and shape color. Fill and
	// density take exact shares of the cells in the order of their rank draws, so even a grid of a
	// few cells gets its share, and raising either slider only adds to the cells it already picked.
	const draws = streams.map((next) => Array.from({ length: 6 }, next));
	const share = (draw: number, part: number) =>
		ranking(draws.map((d) => d[draw])).slice(0, Math.round(part * cells.length));
	for (const k of share(0, Number(params.fill))) cells[k].band = Math.floor(draws[k][1] * COLORS);
	for (const k of share(2, density)) {
		const [, , , kindDraw, turnDraw, d] = draws[k];
		const band = cells[k].band;
		let pick = kindDraw * total;
		let kind = 0;
		while (kind < KINDS.length - 1 && pick >= weights[kind]) pick -= weights[kind++];
		// A shape on the background takes a palette color. On a colored cell it takes the background
		// (a cut-out) or a color two or three palette steps away: ENG-11 gradations sit next to
		// their source colors, so the next step can be a near twin of the cell.
		const away = 2 + Math.floor(((d - BG_SHAPE) / (1 - BG_SHAPE)) * (COLORS - 3));
		cells[k].shape = {
			kind: KINDS[kind],
			turn: Math.floor(turnDraw * 4),
			band: band < 0 ? Math.floor(d * COLORS) : d < BG_SHAPE ? -1 : (band + away) % COLORS
		};
	}
	return cells;
}

/** Points along an elliptical arc from `start` over `span` radians, within TOLERANCE of the curve. */
function arcPoints(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	start: number,
	span: number
): Point[] {
	const step = 2 * Math.acos(1 - Math.min(1, TOLERANCE / Math.max(rx, ry)));
	const n = Math.max(2, Math.ceil(span / step));
	return Array.from({ length: n + 1 }, (_, k): Point => {
		const a = start + (span * k) / n;
		return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
	});
}

/** A rectangle cut to the canvas as path data, '' when nothing of it is on the canvas. */
function rectPath(
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	width: number,
	height: number
): string {
	const left = Math.max(0, x0);
	const top = Math.max(0, y0);
	const w = Math.min(width, x1) - left;
	const h = Math.min(height, y1) - top;
	return w > 0 && h > 0 ? `M${num(left)} ${num(top)}h${num(w)}v${num(h)}h${num(-w)}Z` : '';
}

/**
 * The shape of a cell as path data. Inside the canvas it is exact: elliptical arcs or a square.
 * In a cell that reaches past an edge, curves are flattened within TOLERANCE and cut to the canvas,
 * so nothing is drawn outside the viewBox and editors show what browsers show (ENG-01).
 * The curves use the cell's own width and height as radii (they differ by a pixel at most), so
 * straight sides end exactly on its whole-pixel corners and circles touch all four sides.
 */
function shapePath({ x0, y0, x1, y1, shape }: Cell, width: number, height: number): string {
	if (shape === null) return '';
	const w = x1 - x0;
	const h = y1 - y0;
	if (shape.kind === 'square') {
		const [mx, my] = [(w * (1 - SQUARE)) / 2, (h * (1 - SQUARE)) / 2];
		return rectPath(x0 + mx, y0 + my, x1 - mx, y1 - my, width, height);
	}

	// Centre, radii and arc of the curved kinds; angles grow clockwise on screen, from the right.
	const start = (shape.turn * Math.PI) / 2;
	let [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
	let [rx, ry] = [w / 2, h / 2];
	let quarters = 4;
	if (shape.kind === 'half') {
		// Flat side on one cell side, bulging to the cell centre.
		[cx, cy] = [
			[cx, y0],
			[x1, cy],
			[cx, y1],
			[x0, cy]
		][shape.turn] as Point;
		quarters = 2;
	} else if (shape.kind === 'quarter') {
		// Centred on one corner, reaching the two corners next to it.
		[cx, cy] = [
			[x0, y0],
			[x1, y0],
			[x1, y1],
			[x0, y1]
		][shape.turn] as Point;
		[rx, ry] = [w, h];
		quarters = 1;
	}

	if (x0 < 0 || y0 < 0 || x1 > width || y1 > height) {
		const points = arcPoints(cx, cy, rx, ry, start, (quarters * Math.PI) / 2);
		if (shape.kind === 'quarter') points.unshift([cx, cy]);
		const clipped = clipPolygon(points, width, height);
		return clipped.length < 3 ? '' : polygonPath(clipped);
	}
	// One arc per quarter turn, so no renderer has to guess a centre from the endpoints of a
	// half-ellipse.
	const at = (a: number) => `${num(cx + rx * Math.cos(a))} ${num(cy + ry * Math.sin(a))}`;
	let d = shape.kind === 'quarter' ? `M${num(cx)} ${num(cy)}L${at(start)}` : `M${at(start)}`;
	const arc = `A${num(rx)} ${num(ry)} 0 0 1`;
	for (let q = 1; q <= quarters; q++) d += `${arc} ${at(start + (q * Math.PI) / 2)}`;
	return `${d}Z`;
}

/**
 * A grid of bold squares, each holding a circle, half circle, quarter circle or smaller square
 * in a contrasting color, with some 2x2 blocks merged into big cells (catalog #27).
 */
const bauhaus: PatternModule = {
	id: 'bauhaus',
	name: 'Bauhaus',
	category: 'geometry',
	params: { count: COUNT, fill: FILL, density: DENSITY, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		// One path per color, so touching parts of one color show no hairline seam where they meet,
		// even when the wallpaper is scaled. Nothing in these paths overlaps: a shape on an empty cell
		// joins the path of its color, and a background shape is a hole in its cell (evenodd), so no
		// cell edge shows through beside it. Only a colored shape on a colored cell is painted on top:
		// cutting it out instead would leave a seam along its curve.
		const cellPaths = colors.map(() => '');
		const shapePaths = colors.map(() => '');
		for (const cell of layout(width, height, params, rng)) {
			const { x0, y0, x1, y1, band, shape } = cell;
			if (band >= 0) cellPaths[band] += rectPath(x0, y0, x1, y1, width, height);
			if (shape === null) continue;
			const d = shapePath(cell, width, height);
			if (band < 0) cellPaths[shape.band] += d;
			else if (shape.band < 0) cellPaths[band] += d;
			else shapePaths[shape.band] += d;
		}
		let out = el('rect', { width, height, fill: background });
		cellPaths.forEach((d, band) => {
			if (d !== '') out += el('path', { d, fill: colors[band], 'fill-rule': 'evenodd' });
		});
		shapePaths.forEach((d, band) => {
			if (d !== '') out += el('path', { d, fill: colors[band] });
		});
		return out;
	}
};

export default bauhaus;
