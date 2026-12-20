import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['rule', 'life'], default: 'rule' };
const COUNT: NumberParamDef = { type: 'number', min: 16, max: 120, step: 1, default: 40 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.2 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/**
 * Most cells along the longer side, which bounds render time and file size on long strips; any
 * screen up to about 3:1 shows every count in full (DEV-04).
 */
const MAX_LONG = 400;
/**
 * Elementary rules the seed picks from: each grows triangles, Sierpinski nests or chaos from a
 * few live cells. All keep dead space dead, so the background never flickers into stripes.
 */
const RULES = [18, 22, 26, 30, 54, 60, 62, 86, 90, 102, 106, 110, 122, 126, 146, 150, 182];
/** Share of live cells in the first row at density 1; more leaves most rules too busy to read. */
const RULE_FILL = 0.4;
/** Share of live cells in the Life soup at density 0 and 1: thinner soups die out. */
const LIFE_MIN = 0.15;
const LIFE_MAX = 0.55;
/** Fewest and most Life generations, by seed: past the first chaos, before most cells die out. */
const GEN_MIN = 12;
const GEN_MAX = 40;
/** Opacity of Life cells that died 1, 2, 3 generations ago: faint wakes show where life moved. */
const TRAIL = [0.4, 0.22, 0.1];
/** Largest gap between cells, as a share of the cell: at gap 1 the cells are half as wide. */
const GAP_MAX = 0.5;
/** Overlap in pixels of touching cells at gap 0, so neighbours of two colors meet without a seam. */
const BLEED = 0.3;
/** Lowest and highest noise frequency of the color zones, per shorter side. */
const FREQ_MIN = 0.4;
const FREQ_MAX = 1.2;
/** Strongest straight ramp under the noise of the zones, per shorter side: bands that run across. */
const RAMP_MAX = 1.2;

/**
 * One run of cells in a row, `length` cells from column `col`, colored by `band`. `age` is 0 for
 * live cells and k for Life cells that died k generations ago.
 */
export interface Run {
	age: number;
	row: number;
	col: number;
	length: number;
	band: number;
}

/** Geometry of the grid: its size, the cell size, the gap and every live run. */
export interface Layout {
	cols: number;
	rows: number;
	cellX: number;
	cellY: number;
	gap: number;
	runs: Run[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the automaton. It depends only on the canvas size, the params and the seed, never
 * on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const life = params.type === 'life';
	const density = Number(params.density);

	// Seed: exactly 7 draws, in this order, for both types, before anything the params touch.
	const rule = RULES[Math.floor(rng() * RULES.length)];
	const generations = GEN_MIN + Math.floor(rng() * (GEN_MAX - GEN_MIN + 1));
	const cellSeed = (rng() * 2 ** 32) >>> 0;
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();

	// Cells follow the shorter side, so wider screens show more cells, not bigger ones (DEV-05).
	// Whole cells fill the canvas exactly, a few percent off square at most.
	const unit = Math.min(width, height);
	const target = Math.max(unit / Number(params.count), Math.max(width, height) / MAX_LONG);
	const cols = Math.max(1, Math.round(width / target));
	const rows = Math.max(1, Math.round(height / target));
	const cellX = width / cols;
	const cellY = height / rows;

	// Each cell's start draw comes from its position, so raising density only adds live cells and
	// a bigger canvas keeps the cells it shares.
	const draw = (i: number, j: number) =>
		mulberry32((cellSeed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca77)) >>> 0)();
	// 0 for empty cells, 1 for live ones, 1 + k for Life cells that died k generations ago.
	const state = new Uint8Array(cols * rows);

	if (life) {
		// Game of Life (B3/S23) on a torus, from a random soup, after a seeded number of steps.
		const fill = lerp(LIFE_MIN, LIFE_MAX, density);
		let grid = new Uint8Array(cols * rows);
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < cols; i++) grid[j * cols + i] = draw(i, j) < fill ? 1 : 0;
		}
		let next = new Uint8Array(cols * rows);
		const last = new Int32Array(cols * rows).fill(-1 - TRAIL.length);
		for (let g = 0; g < generations; g++) {
			for (let j = 0; j < rows; j++) {
				const up = ((j + rows - 1) % rows) * cols;
				const mid = j * cols;
				const down = ((j + 1) % rows) * cols;
				for (let i = 0; i < cols; i++) {
					const l = (i + cols - 1) % cols;
					const r = (i + 1) % cols;
					const n =
						grid[up + l] +
						grid[up + i] +
						grid[up + r] +
						grid[mid + l] +
						grid[mid + r] +
						grid[down + l] +
						grid[down + i] +
						grid[down + r];
					next[mid + i] = n === 3 || (n === 2 && grid[mid + i]) ? 1 : 0;
					if (next[mid + i]) last[mid + i] = g;
				}
			}
			[grid, next] = [next, grid];
		}
		for (let k = 0; k < state.length; k++) {
			const ago = generations - 1 - last[k];
			state[k] = grid[k] ? 1 : ago <= TRAIL.length ? 1 + ago : 0;
		}
	} else {
		// Elementary automaton: the first row has a few live cells, every next row follows the rule
		// from the three cells above it, wrapping around the sides. Density 0 starts from the middle
		// cell alone, the classic single-seed triangle; each step adds cells in the seed's order.
		const alive = state;
		const seeds = Array.from({ length: cols }, (_, i) => i).filter((i) => i !== cols >> 1);
		const draws = seeds.map((i) => draw(i, 0));
		const order = seeds.map((_, k) => k).sort((a, b) => draws[a] - draws[b] || a - b);
		alive[cols >> 1] = 1;
		const extra = Math.min(seeds.length, Math.floor(RULE_FILL * density * cols));
		for (let k = 0; k < extra; k++) alive[seeds[order[k]]] = 1;
		for (let j = 1; j < rows; j++) {
			const prev = (j - 1) * cols;
			for (let i = 0; i < cols; i++) {
				const k =
					(alive[prev + ((i + cols - 1) % cols)] << 2) |
					(alive[prev + i] << 1) |
					alive[prev + ((i + 1) % cols)];
				alive[j * cols + i] = (rule >> k) & 1;
			}
			// Some rules die out, Rule 90 on a ring of 2^n cells for one: start over from the first
			// row, so the canvas never ends in a blank stretch.
			if (!alive.subarray(j * cols, (j + 1) * cols).includes(1))
				alive.copyWithin(j * cols, 0, cols);
		}
	}

	// Live cells merge into runs along each row. A smooth field splits the runs into zones of
	// equal cell count, one per color, so no color takes over and every color shows.
	const runs: Run[] = [];
	const values: number[] = [];
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const s = state[j * cols + i];
			if (!s) continue;
			const start = i;
			while (i + 1 < cols && state[j * cols + i + 1] === s) i++;
			const u = (((start + i + 1) / 2) * cellX) / unit;
			const v = ((j + 0.5) * cellY) / unit;
			values.push(noise(u * freq, v * freq) + ramp * (u * Math.cos(angle) + v * Math.sin(angle)));
			runs.push({ age: s - 1, row: j, col: start, length: i - start + 1, band: 0 });
		}
	}
	const order = values.map((_, k) => k).sort((a, b) => values[a] - values[b] || a - b);
	const total = runs.reduce((sum, run) => sum + run.length, 0);
	let done = 0;
	let band = -1;
	order.forEach((k, r) => {
		const run = runs[k];
		const want = Math.floor(((done + run.length / 2) / total) * COLORS);
		// Never skip a color, and keep a run for each color left.
		band = Math.min(band + 1, Math.max(want, COLORS - (order.length - r)));
		run.band = band;
		done += run.length;
	});
	const gap = GAP_MAX * Number(params.gap);
	return { cols, rows, cellX, cellY, gap, runs };
}

/**
 * Cellular automata: a grid of cells, each alive or dead by a simple rule over its neighbours,
 * either an elementary rule such as Rule 30 unrolled row by row down the screen, or Conway's Game
 * of Life after a few generations (catalog #39). Live cells take the color of smooth zones.
 */
const cellularAutomata: PatternModule = {
	id: 'cellular-automata',
	name: 'Cellular automata',
	category: 'math',
	params: { type: TYPE, count: COUNT, density: DENSITY, gap: GAP },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { cellX, cellY, gap, runs } = layout(width, height, params, rng);
		// Square cells centred in their slots; at gap 0 a run is one rect, slightly overlapping
		// the next row and run so colors meet without background seams, cut at the canvas.
		const side = Math.min(cellX, cellY) * (1 - gap);
		const insetX = gap > 0 ? (cellX - side) / 2 : 0;
		const insetY = gap > 0 ? (cellY - side) / 2 : 0;
		// Translucent wakes never overlap, which would darken the seams.
		const bleed = (age: number) => (gap > 0 || age > 0 ? 0 : BLEED);
		// One path per color and age.
		const paths = colors.map(() => TRAIL.map(() => '').concat(''));
		for (const { age, row, col, length, band } of runs) {
			const d = paths[band];
			const y0 = row * cellY + insetY;
			const y1 = Math.min(height, (row + 1) * cellY - insetY + bleed(age));
			const h = `v${num(y1 - y0)}`;
			if (gap > 0) {
				for (let i = col; i < col + length; i++) {
					d[age] += `M${num(i * cellX + insetX)} ${num(y0)}h${num(side)}${h}h${num(-side)}z`;
				}
			} else {
				const x0 = col * cellX;
				const x1 = Math.min(width, (col + length) * cellX + bleed(age));
				d[age] += `M${num(x0)} ${num(y0)}H${num(x1)}${h}H${num(x0)}z`;
			}
		}
		let out = el('rect', { width, height, fill: background });
		// Faintest wakes first, live cells on top.
		for (let age = TRAIL.length; age >= 0; age--) {
			const opacity: Record<string, number> = age === 0 ? {} : { 'fill-opacity': TRAIL[age - 1] };
			paths.forEach((d, band) => {
				if (d[age] !== '') out += el('path', { d: d[age], fill: colors[band], ...opacity });
			});
		}
		return out;
	}
};

export default cellularAutomata;
