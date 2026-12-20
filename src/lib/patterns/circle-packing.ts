import { hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { circleEl } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const STYLE: ChoiceParamDef = {
	type: 'choice',
	options: ['rings', 'solid', 'soft'],
	default: 'rings'
};
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Radius of the largest circle at size 0 and 1, as a share of the shorter side. */
const R_MIN_SIZE = 0.05;
const R_MAX_SIZE = 0.28;
/** Smallest circle as a share of the largest: RATIO^0.4 (about a quarter) at variation 0, RATIO at 1. */
const RATIO = 0.04;
/** Exponent of RATIO at variation 0: even then the sizes vary a little, so the gaps still fill. */
const RATIO_EXP_MIN = 0.4;
/** Space between circles at gap 1, as a share of the shorter side. */
const GAP_MAX = 0.02;
/** Candidate centres per area of the smallest circle: enough to fill the gaps down to it. */
const FILL = 8;
/** A candidate may grow up to this multiple of its target where it has room: closes the gaps. */
const GROW = 2.5;
/** Most candidate centres, which bounds render time: only small sizes at high variation reach it. */
const MAX_CANDIDATES = 120_000;
/** Most largest-size circles the canvas holds: Custom strips grow their circles past it (DEV-04). */
const MAX_LARGE = 500;
/** Most smallest-size circles the canvas holds: bounds file size on Custom strips (DEV-04). */
const MAX_SMALL = 20_000;
/** Thinnest ring stripe in pixels: on strips thinner stripes would only add elements. */
const RING_MIN_PX = 2.5;
/** Lookup cells per largest radius: a circle registers in every cell its box touches. */
const CELLS_PER_R = 3;
/** Width of one colored ring of the rings style, as a share of the shorter side. */
const RING = 0.014;
/** Background stripe between rings, as a share of RING: thinner, so the color leads. */
const RING_GAP = 0.6;
/** Most colored stripes inside one circle: larger circles widen theirs, bounding file size. */
const MAX_RINGS = 8;
/** Soft style: how far the rim of each circle fades towards the background. */
const SOFT_RIM = 0.55;
/** Soft style: focal point of the shading inside each circle, towards the upper left. */
const SOFT_FOCUS = 0.38;

/** One packed circle. `band` indexes the pattern colors. */
export interface Circle {
	x: number;
	y: number;
	r: number;
	band: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the packing, largest circles first. Candidate k sits at the k-th point of the seed's
 * stream and aims at a target radius that shrinks evenly on a log scale; it grows until it meets a
 * neighbour (keeping the gap) and is dropped when that leaves it under the smallest size. It
 * depends only on the canvas size, the params and the seed, never on colors (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Circle[] {
	const size = Number(params.size);
	const variation = Number(params.variation);
	const gap = Number(params.gap);

	// Seed: exactly 1 draw, the candidates' own stream, so params change sizes, not positions.
	const next = mulberry32((rng() * 2 ** 32) >>> 0);

	// Sizes follow the shorter side, so wider screens show more circles, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	const rMax = Math.max(
		lerp(R_MIN_SIZE, R_MAX_SIZE, size) * unit,
		Math.sqrt((width * height) / MAX_LARGE) / 2
	);
	const rMin = Math.max(
		rMax * RATIO ** lerp(RATIO_EXP_MIN, 1, variation),
		Math.sqrt((width * height) / MAX_SMALL) / 2
	);
	const space = GAP_MAX * gap * unit;
	const total = Math.min(MAX_CANDIDATES, Math.ceil((FILL * width * height) / (rMin + space) ** 2));

	const cell = rMax / CELLS_PER_R;
	const cols = Math.ceil(width / cell);
	const rows = Math.ceil(height / cell);
	const grid: Circle[][] = Array.from({ length: cols * rows }, () => []);
	const col = (x: number) => Math.min(cols - 1, Math.max(0, Math.floor(x / cell)));
	const row = (y: number) => Math.min(rows - 1, Math.max(0, Math.floor(y / cell)));

	const out: Circle[] = [];
	for (let k = 0; k < total; k++) {
		const x = next() * width;
		const y = next() * height;
		const band = Math.floor(next() * COLORS);
		let r = Math.min(rMax, GROW * rMax * (rMin / rMax) ** (k / total));
		// Most late candidates fall inside a circle: test the own cell first, then the reach.
		const own = grid[row(y) * cols + col(x)];
		let inside = false;
		for (const c of own) {
			if (Math.hypot(c.x - x, c.y - y) < c.r + space + rMin) {
				inside = true;
				break;
			}
		}
		if (inside) continue;
		const reach = r + space;
		search: for (let j = row(y - reach); j <= row(y + reach); j++) {
			for (let i = col(x - reach); i <= col(x + reach); i++) {
				for (const c of grid[j * cols + i]) {
					r = Math.min(r, Math.hypot(c.x - x, c.y - y) - c.r - space);
					if (r < rMin) break search;
				}
			}
		}
		if (r < rMin) continue;
		const circle = { x, y, r, band };
		out.push(circle);
		for (let j = row(y - r); j <= row(y + r); j++) {
			for (let i = col(x - r); i <= col(x + r); i++) grid[j * cols + i].push(circle);
		}
	}
	return out;
}

/** A gradient's ID from its own content, so SVGs inlined on one page never borrow each other's. */
function gradient(attrs: Record<string, string | number>, stops: string): [string, string] {
	const id = `g${hashSeed(el('radialGradient', attrs, stops)).toString(36)}`;
	return [id, el('radialGradient', { id, ...attrs }, stops)];
}

/** Circles of many sizes packed edge to edge without overlapping (catalog #34). */
const circlePacking: PatternModule = {
	id: 'circle-packing',
	name: 'Circle packing',
	category: 'geometry',
	params: { style: STYLE, size: SIZE, variation: VARIATION, gap: GAP },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const circles = layout(width, height, params, rng);
		let out = el('rect', { width, height, fill: background });
		const inside = (c: Circle) =>
			c.x - c.r >= 0 && c.x + c.r <= width && c.y - c.r >= 0 && c.y + c.r <= height;

		if (params.style === 'rings') {
			// Stripes of one width on most circles, so small circles are dots and large ones targets;
			// only circles that would need more than MAX_RINGS rings widen them to reach the centre.
			// Strips grow rMax past their height (MAX_LARGE): their stripes widen with it.
			const rMax = circles.reduce((m, c) => Math.max(m, c.r), 0);
			const base = Math.max(
				RING * Math.min(width, height),
				RING_MIN_PX,
				rMax / (2 * MAX_RINGS * (1 + RING_GAP))
			);
			for (const c of circles) {
				const ring = Math.max(base, c.r / (MAX_RINGS * (1 + RING_GAP)));
				let r = c.r;
				for (let s = 0; r > 0; s++) {
					const fill = s % 2 === 0 ? colors[c.band] : background;
					out += circleEl(c.x, c.y, r, width, height, { fill });
					r -= s % 2 === 0 ? ring : ring * RING_GAP;
				}
			}
			return out;
		}

		if (params.style === 'soft') {
			// Each color fades from the focus to its rim, part way to the background.
			const bg = hexToOklab(background.slice(1));
			const stops = colors.map(
				(color) =>
					el('stop', { offset: 0, 'stop-color': color }) +
					el('stop', {
						offset: 1,
						'stop-color': `#${oklabToHex(mixOklch(hexToOklab(color.slice(1)), bg, SOFT_RIM))}`
					})
			);
			const focus = { fx: SOFT_FOCUS, fy: SOFT_FOCUS };
			let defs = '';
			const shared = colors.map((_, band) => {
				const [id, def] = gradient({ ...focus, r: 0.5 }, stops[band]);
				defs += def;
				return id;
			});
			let body = '';
			for (const c of circles) {
				let id = shared[c.band];
				// A circle cut at an edge has a smaller bounding box: give it its own gradient in pixels.
				if (!inside(c)) {
					const [own, def] = gradient(
						{
							gradientUnits: 'userSpaceOnUse',
							cx: num(c.x),
							cy: num(c.y),
							r: num(c.r),
							fx: num(c.x - c.r + 2 * c.r * SOFT_FOCUS),
							fy: num(c.y - c.r + 2 * c.r * SOFT_FOCUS)
						},
						stops[c.band]
					);
					defs += def;
					id = own;
				}
				body += circleEl(c.x, c.y, c.r, width, height, { fill: `url(#${id})` });
			}
			return out + el('defs', {}, defs) + body;
		}

		for (const c of circles)
			out += circleEl(c.x, c.y, c.r, width, height, { fill: colors[c.band] });
		return out;
	}
};

export default circlePacking;
