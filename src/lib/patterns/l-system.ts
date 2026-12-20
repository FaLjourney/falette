import { hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { circleEl, polygonEl, ribbon, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = {
	type: 'choice',
	options: ['mixed', 'tree', 'fern', 'weed'],
	default: 'mixed'
};
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const DEPTH: NumberParamDef = { type: 'number', min: 1, max: 5, step: 1, default: 4 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: one per row of plants (back to front), then two blossom colors. */
const COLORS = 5;
/** Rows of plants, back to front. */
const ROWS = 3;
/** Most plants in one row, which bounds render time and file size on wide strips (DEV-04). */
const MAX_PLANTS = 16;
/** Tallest plant as a share of the longer side: half the height on portrait and square screens, which keeps the top half free for the lock-screen clock. */
const CAP = 0.5;
/** ...and at most this share of the height, reached on screens 1.4:1 and wider. */
const CAP_HEIGHT = 0.72;
/** Height range of each row as shares of the cap, back to front: the back row is short and far. */
const ROW_LOW = [0.45, 0.55, 0.6];
const ROW_HIGH = [0.7, 0.85, 1];
/** Distance between plants of the front row at density 0 and 1, as a share of the shorter side. */
const SPACING_MAX = 1.1;
const SPACING_MIN = 0.35;
/** Spacing of each row relative to the front one: far rows hold more, smaller plants. */
const ROW_SPACING = [0.55, 0.75, 1];
/** Fade of each row towards the background, back to front: distance haze from color mixing. */
const ROW_FADE = [0.5, 0.25, 0];
/** Widest a plant may grow, as a multiple of its height: wide trees are shrunk to fit. */
const MAX_ASPECT = 1.3;
/** Branch angle at spread 0 and 1, as a multiple of the grammar's own angle. */
const SPREAD_LOW = 0.6;
const SPREAD_HIGH = 1.4;
/** Random change of every turn, as a share of the angle: no two branches are alike. */
const TURN_JITTER = 0.25;
/** Strongest pull of a branch towards its grammar's tropism direction, per unit of length. */
const TROPISM_MAX = 0.06;
/** Strongest lean of a whole plant from vertical, in radians. */
const LEAN_MAX = 0.18;
/** Stem width at the base as a share of the plant's height, and its thinning per branch order. */
const STEM = 0.014;
const TAPER = 0.62;
/** Thinnest stem in pixels, so fine twigs stay visible. */
const STEM_PX = 0.7;
/** Share of the branch tips that carry a blossom, and its radius as a share of the plant height. */
const BLOSSOM_SHARE = 0.12;
/** Most blossoms on one plant: deep, bushy plants keep a sprinkle instead of a crust. */
const BLOSSOM_MAX = 30;
const BLOSSOM = 0.011;
/** Smallest blossom radius in pixels. */
const BLOSSOM_PX = 1.2;
/** Shortest internode in pixels: rewriting stops a generation early below it, which bounds the size of small renders. */
const NODE_PX = 3;
/** Longest rewritten string: a safety net on top of the per-grammar depths. */
const MAX_SYMBOLS = 40000;

type Kind = 'tree' | 'fern' | 'weed';
const KINDS: Kind[] = ['tree', 'fern', 'weed'];

/**
 * A stochastic bracketed L-system (Lindenmayer, "The Algorithmic Beauty of Plants"): `F` grows a
 * unit, `+`/`-` turn right/left, `[`/`]` push/pop a branch; other letters only rewrite. `angle` is
 * in degrees. `depths` maps the depth param (1..5) to generations. `toward` is the tropism direction
 * (0 up, PI down) and `grow` how much internodes lengthen per generation (F -> FF doubles).
 */
interface Grammar {
	axiom: string;
	rules: Record<string, string[]>;
	angle: number;
	depths: number[];
	toward: number;
	grow: number;
}

const GRAMMARS: Record<Kind, Grammar> = {
	tree: {
		axiom: 'X',
		rules: { X: ['F[+X][-X]FX', 'F[-X]F[+X]X', 'F[+X]F[-X]X'], F: ['FF'] },
		angle: 24,
		depths: [3, 4, 5, 6, 7],
		toward: 0,
		grow: 2
	},
	fern: {
		axiom: 'X',
		// Pinnae grow every second generation and pinnules every third, so they taper to the tip.
		rules: { X: ['F[+P][-P]X'], P: ['F[+Q][-Q]R'], R: ['P'], Q: ['FS'], S: ['T'], T: ['Q'] },
		angle: 50,
		depths: [10, 14, 18, 22, 26],
		toward: Math.PI,
		grow: 1
	},
	weed: {
		axiom: 'X',
		rules: { X: ['F+[[X]-X]-F[-FX]+X', 'F-[[X]+X]+F[+FX]-X'], F: ['FF'] },
		angle: 22.5,
		depths: [2, 3, 4, 5, 6],
		toward: 0,
		grow: 2
	}
};

/** One stem line of a plant in canvas pixels, `order` 0 for the main axis, +1 per branching. */
export interface Stem {
	points: Point[];
	order: number;
	width: number;
}

/** A blossom at a branch tip; `tone` 0 or 1 picks one of the two blossom colors. */
export interface Blossom {
	x: number;
	y: number;
	r: number;
	tone: number;
}

/** One plant, already placed and scaled; `row` 0 is the back row. */
export interface Plant {
	row: number;
	stems: Stem[];
	blossoms: Blossom[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Rewrites the axiom `generations` times, picking among a symbol's rules with `next`. */
function rewrite(grammar: Grammar, generations: number, next: () => number): string {
	let s = grammar.axiom;
	for (let g = 0; g < generations; g++) {
		let out = '';
		for (const c of s) {
			const options = grammar.rules[c];
			out += options ? options[Math.floor(next() * options.length)] : c;
		}
		if (out.length > MAX_SYMBOLS) break;
		s = out;
	}
	return s;
}

interface Turtle {
	x: number;
	y: number;
	a: number;
	line: Point[];
	order: number;
}

/**
 * Walks the string in turtle units (y down, angle 0 up). Straight runs of `F` become one segment;
 * at the end of each run the heading bends towards `toward` by `pull` per unit of run length, so
 * stems arc at their nodes. Returns the stem lines and the branch tips.
 */
function walk(
	s: string,
	angle: number,
	toward: number,
	pull: number,
	lean: number,
	next: () => number
): { lines: { points: Point[]; order: number }[]; tips: { p: Point; order: number }[] } {
	const lines: { points: Point[]; order: number }[] = [];
	const tips: { p: Point; order: number }[] = [];
	let t: Turtle = { x: 0, y: 0, a: lean, line: [[0, 0]], order: 0 };
	const stack: Turtle[] = [];
	let run = 0;
	const flush = () => {
		if (run === 0) return;
		t.x += Math.sin(t.a) * run;
		t.y -= Math.cos(t.a) * run;
		t.line.push([t.x, t.y]);
		t.a += Math.max(-0.5, Math.min(0.5, pull * run)) * Math.sin(toward - t.a);
		run = 0;
	};
	const end = () => {
		if (t.line.length > 1) {
			lines.push({ points: t.line, order: t.order });
			tips.push({ p: [t.x, t.y], order: t.order });
		}
	};
	for (const c of s) {
		if (c === 'F') {
			run++;
			continue;
		}
		flush();
		if (c === '+' || c === '-') {
			t.a += (c === '+' ? 1 : -1) * angle * (1 + TURN_JITTER * (2 * next() - 1));
		} else if (c === '[') {
			stack.push(t);
			t = { x: t.x, y: t.y, a: t.a, line: [[t.x, t.y]], order: t.order + 1 };
		} else if (c === ']') {
			end();
			const back = stack.pop();
			if (back) t = back;
		}
	}
	flush();
	end();
	return { lines, tips };
}

/**
 * Geometry of all plants, back row first. It depends only on the canvas size, the params and the
 * seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Plant[] {
	const type = String(params.type);
	const density = Number(params.density);
	const depth = Number(params.depth);
	const spread = lerp(SPREAD_LOW, SPREAD_HIGH, Number(params.spread));
	const unit = Math.min(width, height);

	// Seed: exactly 3 + ROWS * MAX_PLANTS draws, in this order, before anything the params touch:
	// a horizontal offset per row, then one stream per plant slot.
	const offsets = Array.from({ length: ROWS }, () => rng());
	const streams = Array.from({ length: ROWS * MAX_PLANTS }, () => (rng() * 2 ** 32) >>> 0);

	const cap = Math.min(CAP_HEIGHT * height, CAP * Math.max(width, height));
	const plants: Plant[] = [];
	for (let row = 0; row < ROWS; row++) {
		const spacing = lerp(SPACING_MAX, SPACING_MIN, density) * unit * ROW_SPACING[row];
		// Slots sit `step` apart from just left of the canvas, so every density step moves them.
		const step = Math.max(spacing, width / (MAX_PLANTS - 1));
		const n = Math.min(MAX_PLANTS, Math.ceil(width / step) + 1);
		for (let i = 0; i < n; i++) {
			const next = mulberry32(streams[row * MAX_PLANTS + i]);
			// Per plant: a fixed number of draws first, then sub-streams for rewriting and turning.
			const x = (i - 0.5 + offsets[row] + 0.6 * (next() - 0.5)) * step;
			const h = cap * lerp(ROW_LOW[row], ROW_HIGH[row], next());
			const kindDraw = next();
			const lean = LEAN_MAX * (2 * next() - 1);
			const pull = TROPISM_MAX * next();
			const tone = next() < 0.5 ? 0 : 1;
			const ruleSeed = (next() * 2 ** 32) >>> 0;
			const turnSeed = (next() * 2 ** 32) >>> 0;
			const tipSeed = (next() * 2 ** 32) >>> 0;
			const kind: Kind =
				type === 'mixed' ? KINDS[Math.floor(kindDraw * KINDS.length)] : (type as Kind);
			plants.push({
				row,
				...plant(kind, x, h, height, depth, spread, lean, pull, tone, [ruleSeed, turnSeed, tipSeed])
			});
		}
	}
	return plants;
}

/** One plant with its base at (x, bottom edge), scaled to be `h` pixels tall. */
function plant(
	kind: Kind,
	x: number,
	h: number,
	height: number,
	depth: number,
	spread: number,
	lean: number,
	pull: number,
	tone: number,
	[ruleSeed, turnSeed, tipSeed]: number[]
): Omit<Plant, 'row'> {
	const g = GRAMMARS[kind];
	let generations = g.depths[depth - 1];
	// Internodes shrink about `grow`-fold per generation relative to the plant: stop early on small renders.
	const nodes = (n: number) => (g.grow > 1 ? g.grow ** n : n);
	while (generations > 1 && h / nodes(generations) < NODE_PX) generations--;
	const s = rewrite(g, generations, mulberry32(ruleSeed));
	const { lines, tips } = walk(
		s,
		(g.angle * spread * Math.PI) / 180,
		g.toward,
		pull,
		lean,
		mulberry32(turnSeed)
	);
	let top = 0;
	let side = 0;
	for (const line of lines) {
		for (const [px, py] of line.points) {
			top = Math.min(top, py);
			side = Math.max(side, Math.abs(px));
		}
	}
	const k = Math.min(h / Math.max(-top, 1e-9), (MAX_ASPECT * h) / 2 / Math.max(side, 1e-9));
	const size = -top * k;
	const base = Math.max(STEM * size, STEM_PX);
	const map = ([px, py]: Point): Point => [x + px * k, height + py * k];
	const stems: Stem[] = lines.map(({ points, order }) => {
		const width = Math.max(base * TAPER ** order, STEM_PX);
		const mapped = points.map(map);
		// The main axis starts below the bottom edge, so it is cut flush there.
		if (order === 0) mapped[0] = [mapped[0][0], mapped[0][1] + width];
		return { points: mapped, order, width };
	});
	const next = mulberry32(tipSeed);
	const r = Math.max(BLOSSOM * size, BLOSSOM_PX);
	const blossoms: Blossom[] = [];
	const share = Math.min(BLOSSOM_SHARE, BLOSSOM_MAX / Math.max(tips.length, 1));
	for (const tip of tips) {
		const draw = next();
		const alt = next();
		if (tip.order > 0 && draw < share) {
			const [bx, by] = map(tip.p);
			blossoms.push({ x: bx, y: by, r, tone: alt < 0.75 ? tone : 1 - tone });
		}
	}
	return { stems, blossoms };
}

/** True when a stroke `w` wide along these points stays inside the canvas, round caps included. */
function inside(points: Point[], w: number, width: number, height: number): boolean {
	const m = w / 2 + 0.5;
	return points.every(([x, y]) => x >= m && x <= width - m && y >= m && y <= height - m);
}

/** Recursive plants grown from bracketed L-system rules (catalog #52). */
const lSystem: PatternModule = {
	id: 'l-system',
	name: 'L-system',
	category: 'organic',
	params: { type: TYPE, density: DENSITY, depth: DEPTH, spread: SPREAD },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const bg = hexToOklab(background.slice(1));
		const tint = (c: string, t: number) =>
			t === 0 ? c : '#' + oklabToHex(mixOklch(hexToOklab(c.slice(1)), bg, t));
		let out = el('rect', { width, height, fill: background });
		for (const { row, stems, blossoms } of layout(width, height, params, rng)) {
			const stemColor = tint(colors[row], ROW_FADE[row]);
			// One stroked path per width; stems that would reach an edge become cut outlines.
			const groups = new Map<number, string>();
			for (const { points, width: w } of stems) {
				if (inside(points, w, width, height)) {
					const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
					const d = `M${at(points[0])}L${points.slice(1).map(at).join(' ')}`;
					groups.set(w, (groups.get(w) ?? '') + d);
				} else {
					out += polygonEl(ribbon(points, w), width, height, { fill: stemColor });
				}
			}
			for (const [w, d] of groups) {
				out += el('path', {
					d,
					fill: 'none',
					stroke: stemColor,
					'stroke-width': w,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
			}
			for (const { x, y, r, tone } of blossoms) {
				out += circleEl(x, y, r, width, height, { fill: tint(colors[3 + tone], ROW_FADE[row]) });
			}
		}
		return out;
	}
};

export default lSystem;
