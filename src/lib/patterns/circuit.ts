import { clipPolygon, polygonPath, ribbon, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 8, max: 40, step: 1, default: 18 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Share of grid nodes covered by traces at density 0: a loose scatter that still reads as a board. */
const COVER_MIN = 0.35;
/** Share at density 1: just below what the walkers can reach (about 0.85), so every step adds traces. */
const COVER_MAX = 0.78;
/** Trace width at thickness 0, as a share of the grid pitch: hairlines. */
const LINE_MIN = 0.07;
/** Trace width at thickness 1: leaves a clear gap to a parallel diagonal trace, pitch/√2 away. */
const LINE_MAX = 0.36;
/** Thinnest trace in pixels: finer ones fade to a pale blur on small screens. */
const LINE_PX = 1;
/** Pad radius as a multiple of half the trace width: pads read as pads, not as thick ends. */
const PAD_SCALE = 2.1;
/** Smallest and largest pad radius per pitch: pads two nodes apart never touch. */
const PAD_MIN = 0.2;
const PAD_MAX = 0.4;
/** Radius of the drilled hole of a via, as a share of its pad. */
const HOLE = 0.45;
/** Share of trace ends drawn as vias (ring with a hole); the rest are solid pads. */
const VIAS = 0.6;
/** Most grid nodes on one canvas, which bounds render time and file size on long strips (DEV-04). */
const MAX_NODES = 9000;
/** Shortest and longest planned trace, in grid steps. */
const STEPS_MIN = 3;
const STEPS_MAX = 26;
/** Fewest steps a trace keeps: shorter stubs are dropped, they read as noise. */
const KEEP = 2;
/** Chance per step to bend by 45 degrees, lowest and highest the seed picks. */
const TURN_MIN = 0.08;
const TURN_MAX = 0.22;
/** Share of traces that start along the seed's main axis: gives the board a routing direction. */
const AXIS_SHARE = 0.65;
/** Lowest and highest noise frequency of the color zones, per shorter side: broad regions. */
const FREQ_MIN = 0.5;
const FREQ_MAX = 1.3;
/** Strongest straight ramp under the noise of the zones, per shorter side. */
const RAMP_MAX = 1.2;

/** The eight grid directions, counterclockwise from east in 45-degree steps (y points down). */
const DIRS: Point[] = [
	[1, 0],
	[1, 1],
	[0, 1],
	[-1, 1],
	[-1, 0],
	[-1, -1],
	[0, -1],
	[1, -1]
];

/**
 * One trace: its corners in canvas pixels (straight runs merged), whether each end has a pad
 * (an end that runs off the canvas has none) and if that pad is a via. `band` indexes the colors.
 */
export interface Trace {
	band: number;
	points: Point[];
	pads: { at: Point; via: boolean }[];
}

/** Geometry of the board: half the trace width, pad and hole radius and every trace. */
export interface Layout {
	half: number;
	pad: number;
	hole: number;
	traces: Trace[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the board. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	// Seed: exactly 7 draws, in this order, before anything the params touch.
	const traceSeed = (rng() * 2 ** 32) >>> 0;
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const axis = Math.floor(rng() * 4);
	const turn = lerp(TURN_MIN, TURN_MAX, rng());
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();

	// A square grid follows the shorter side, so wider screens show more of it (DEV-05), capped at
	// MAX_NODES. It is centred, so the outer nodes sit half a pitch to a pitch from the edges.
	const unit = Math.min(width, height);
	const pitch = Math.max(unit / Number(params.count), Math.sqrt((width * height) / MAX_NODES));
	const cols = Math.max(1, Math.floor(width / pitch));
	const rows = Math.max(1, Math.floor(height / pitch));
	const ox = (width - (cols - 1) * pitch) / 2;
	const oy = (height - (rows - 1) * pitch) / 2;
	const n = cols * rows;
	const half = Math.max(LINE_PX, lerp(LINE_MIN, LINE_MAX, Number(params.thickness)) * pitch) / 2;
	const pad = Math.min(PAD_MAX * pitch, Math.max(PAD_MIN * pitch, PAD_SCALE * half));
	const target = lerp(COVER_MIN, COVER_MAX, Number(params.density)) * n;

	// Nodes hold at most one trace; a diagonal step may not cross the other diagonal of its cell.
	const used = new Uint8Array(n);
	const diag = new Uint8Array(n);
	const diagCell = (i: number, j: number, dx: number, dy: number) =>
		Math.min(i, i + dx) + Math.min(j, j + dy) * cols;

	// Start nodes in an order fixed by the seed and grid: more density only adds traces at the end.
	const order = Array.from({ length: n }, (_, k) => k);
	const shuffle = mulberry32(traceSeed);
	for (let k = n - 1; k > 0; k--) {
		const r = Math.floor(shuffle() * (k + 1));
		[order[k], order[r]] = [order[r], order[k]];
	}

	const raw: { nodes: number[]; exit: Point | null; vias: boolean[]; length: number }[] = [];
	let covered = 0;
	for (const start of order) {
		if (covered >= target) break;
		if (used[start]) continue;
		const rand = mulberry32((traceSeed ^ Math.imul(start + 1, 0x9e3779b1)) >>> 0);
		const steps = Math.round(lerp(STEPS_MIN, STEPS_MAX, rand() * rand()));
		let dir = rand() < AXIS_SHARE ? axis + (rand() < 0.5 ? 0 : 4) : Math.floor(rand() * 8);
		const vias = [rand() < VIAS, rand() < VIAS];
		const nodes = [start];
		const diags: number[] = [];
		used[start] = 1;
		let exit: Point | null = null;
		let i = start % cols;
		let j = (start - i) / cols;
		while (nodes.length <= steps) {
			// Mostly straight on; a bend, or an obstacle ahead, tries one 45-degree side, then the other.
			const side = rand() < 0.5 ? 1 : 7;
			const tries = rand() < turn ? [side, 8 - side] : [0, side, 8 - side];
			let moved = false;
			for (const t of tries) {
				const d = (dir + t) % 8;
				const [dx, dy] = DIRS[d];
				const ni = i + dx;
				const nj = j + dy;
				if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) {
					// Off the grid: the trace runs out past the canvas edge and ends there, without a pad.
					if (nodes.length > KEEP) {
						exit = [ox + (i + 2 * dx) * pitch, oy + (j + 2 * dy) * pitch];
						moved = true;
						break;
					}
					continue;
				}
				const next = nj * cols + ni;
				if (used[next]) continue;
				if (dx !== 0 && dy !== 0) {
					const cell = diagCell(i, j, dx, dy);
					const mine = dx === dy ? 1 : 2;
					if (diag[cell] & (3 - mine)) continue;
					diag[cell] |= mine;
					diags.push(cell);
				}
				used[next] = 1;
				nodes.push(next);
				i = ni;
				j = nj;
				dir = d;
				moved = true;
				break;
			}
			if (!moved || exit) break;
		}
		if (nodes.length <= KEEP) {
			for (const node of nodes) used[node] = 0;
			for (const cell of diags) diag[cell] = 0;
			continue;
		}
		covered += nodes.length;
		raw.push({ nodes, exit, vias, length: nodes.length });
	}

	// Colors follow a smooth field over the board, ranked so the five colors cover equal lengths:
	// neighbouring traces mostly share a color, like the nets of one block of a circuit.
	const at = (node: number): Point => {
		const i = node % cols;
		return [ox + i * pitch, oy + ((node - i) / cols) * pitch];
	};
	const values = raw.map(({ nodes }) => {
		const [x, y] = at(nodes[nodes.length >> 1]);
		const u = x / unit;
		const v = y / unit;
		return noise(u * freq, v * freq) + ramp * (u * Math.cos(angle) + v * Math.sin(angle));
	});
	const ranked = raw.map((_, k) => k).sort((a, b) => values[a] - values[b] || a - b);
	const bands = new Array<number>(raw.length).fill(0);
	let done = 0;
	let band = 0;
	ranked.forEach((k, r) => {
		const share = Math.floor(((done + raw[k].length / 2) / Math.max(1, covered)) * COLORS);
		band = Math.min(COLORS - 1, Math.max(band, share, COLORS - (ranked.length - r)));
		bands[k] = band;
		done += raw[k].length;
	});

	const traces = raw.map(({ nodes, exit, vias }, k): Trace => {
		const all = nodes.map(at);
		if (exit) all.push(exit);
		// Keep the corners only: straight runs become one segment.
		const points = all.filter((p, m) => {
			if (m === 0 || m === all.length - 1) return true;
			const [ax, ay] = all[m - 1];
			const [bx, by] = all[m + 1];
			return Math.abs((p[0] - ax) * (by - p[1]) - (p[1] - ay) * (bx - p[0])) > 1e-6;
		});
		const pads = [{ at: all[0], via: vias[0] }];
		if (!exit) pads.push({ at: all[all.length - 1], via: vias[1] });
		return { band: bands[k], points, pads };
	});
	return { half, pad, hole: HOLE * pad, traces };
}

/** A full circle as two arcs, for one compound path. */
const ring = ([x, y]: Point, r: number) =>
	`M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`;

/**
 * Traces of a circuit board: straight runs that bend by 45 degrees, routed around each other
 * on a grid, with round pads and vias where they end (catalog #59).
 */
const circuit: PatternModule = {
	id: 'circuit',
	name: 'Circuit traces',
	category: 'retro-digital',
	params: { count: COUNT, density: DENSITY, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { half, pad, hole, traces } = layout(width, height, params, rng);
		// One path per color for the traces, cut to the canvas where they run off it, and one for
		// the pads; traces never overlap, so nonzero filling keeps every shape solid.
		const lines = colors.map(() => '');
		const pads = colors.map(() => '');
		let holes = '';
		for (const { band, points, pads: ends } of traces) {
			const outline = clipPolygon(ribbon(points, 2 * half), width, height);
			if (outline.length >= 3) lines[band] += polygonPath(outline);
			for (const { at, via } of ends) {
				pads[band] += ring(at, pad);
				if (via) holes += ring(at, hole);
			}
		}
		let out = el('rect', { width, height, fill: background });
		colors.forEach((fill, band) => {
			if (lines[band] !== '') out += el('path', { d: lines[band], fill });
			if (pads[band] !== '') out += el('path', { d: pads[band], fill });
		});
		if (holes !== '') out += el('path', { d: holes, fill: background });
		return out;
	}
};

export default circuit;
