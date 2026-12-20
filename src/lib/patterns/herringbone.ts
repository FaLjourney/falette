import { clipPolygon, polygonPath, type Point } from '../engine/geometry';
import { createNoise2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = {
	type: 'choice',
	options: ['herringbone', 'basket'],
	default: 'herringbone'
};
const COUNT: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 6 };
const GAP: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Brick length to width ratios the seed picks from for herringbone: brick, plank, long plank. */
const HERRING_RATIOS = [2, 3, 4];
/** Bricks per block the seed picks from for basket weave: the classic pairs and triples. */
const BASKET_RATIOS = [2, 3];
/** Grout at gap 0, as a share of the brick width: a fine joint, which also hides seams. */
const GAP_MIN = 0.05;
/** Grout at gap 1, on the same scale: bricks clearly apart, still reading as one floor. */
const GAP_MAX = 0.4;
/** Thinnest grout in pixels, so joints never melt into anti-aliasing seams. */
const GAP_PX = 1;
/** Opacity of the bricks of the second direction: the light catching the grain differently. */
const SHADE = 0.8;
/** Lowest noise frequency of the color zones, per shorter side: one broad drift. */
const FREQ_MIN = 0.6;
/** Highest noise frequency, on the same scale: a few patches across the screen. */
const FREQ_MAX = 1.6;
/** Most bricks on one canvas: only Custom strips at high counts reach it, and the bricks then grow, which bounds render time and file size (DEV-04). */
const MAX_BRICKS = 5000;

/** One brick: its corners on the canvas (already cut), color index and direction (0 or 1). */
export interface Brick {
	points: Point[];
	band: number;
	turn: number;
}

/** Geometry of the floor: every visible brick. */
export interface Layout {
	bricks: Brick[];
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the floor. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const basket = params.type === 'basket';
	const variation = Number(params.variation);

	// Seed: exactly 5 draws, in this order, before anything the params touch.
	const ratioDraw = rng();
	const brickSeed = (rng() * 2 ** 32) >>> 0;
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const flip = rng() < 0.5;

	const ratios = basket ? BASKET_RATIOS : HERRING_RATIOS;
	const k = ratios[Math.floor(ratioDraw * ratios.length)];
	// Brick length follows the shorter side, so wider screens show more bricks (DEV-05), and grows
	// on extreme strips so at most MAX_BRICKS fit (a basket block holds k bricks of area L²/k).
	const unit = Math.min(width, height);
	const area = width * height;
	let L = unit / Number(params.count);
	L = Math.max(L, Math.sqrt((area * (basket ? 1 : k)) / MAX_BRICKS));
	const W = L / k;
	const g = Math.max(GAP_PX, lerp(GAP_MIN, GAP_MAX, Number(params.gap)) * W) / 2;

	// Herringbone lies at 45 degrees so its zigzag columns run up the screen; basket weave stays
	// square to the edges. `toCanvas` maps lattice coordinates to pixels about the canvas centre.
	const cx = width / 2;
	const cy = height / 2;
	const s = Math.SQRT1_2 * (flip ? -1 : 1);
	const toCanvas = ([x, y]: Point): Point =>
		basket ? [cx + x, cy + y] : [cx + (x - y) * s, cy + (x + y) * Math.SQRT1_2];
	// Lattice cells to cover: the canvas reaches at most this far from its centre in any direction.
	const reach = Math.hypot(width, height) / 2 + L + W;

	// Every brick as a rectangle in lattice coordinates, with a stable key for its own draw.
	const rects: { x0: number; y0: number; x1: number; y1: number; turn: number; key: number }[] = [];
	const hash = (a: number, b: number, part: number) =>
		(brickSeed ^
			Math.imul(a + 7919, 0x9e3779b1) ^
			Math.imul(b + 104729, 0x85ebca77) ^
			Math.imul(part + 1, 0xc2b2ae35)) >>>
		0;
	if (basket) {
		// Square blocks of k bricks, turning a quarter from block to block like a checkerboard.
		const n = Math.ceil(reach / L);
		for (let b = -n; b < n; b++) {
			for (let a = -n; a < n; a++) {
				const turn = (a + b) & 1;
				for (let p = 0; p < k; p++) {
					const x0 = a * L + (turn ? p * W : 0);
					const y0 = b * L + (turn ? 0 : p * W);
					const x1 = turn ? x0 + W : x0 + L;
					const y1 = turn ? y0 + L : y0 + W;
					rects.push({ x0, y0, x1, y1, turn, key: hash(a, b, p) });
				}
			}
		}
	} else {
		// Herringbone: a lying brick [0,L]x[0,W] and a standing one [L,L+W]x[W-L,W] repeat along
		// (W,W), the staircase of one zigzag, and along (L+W, W-L), the next zigzag over. The two
		// steps span 2LW, the area of the pair, so the bricks tile the plane without gaps.
		// Lattice point m(W,W) + n(L+W,W-L): solve for the range of m and n that can reach the canvas.
		const nMax = Math.ceil(reach / (Math.SQRT2 * L)) + 1;
		for (let n = -nMax; n <= nMax; n++) {
			// Zigzag n sits at m = -n on the staircase; its centre on screen is then on the middle row.
			const centre = -n;
			const mMax = Math.ceil((reach * Math.SQRT2) / (2 * W)) + k + 2;
			for (let m = centre - mMax; m <= centre + mMax; m++) {
				const ox = m * W + n * (L + W);
				const oy = m * W + n * (W - L);
				if (
					Math.abs(ox + oy) * Math.SQRT1_2 > reach + L ||
					Math.abs(ox - oy) * Math.SQRT1_2 > reach + L
				) {
					continue;
				}
				rects.push({ x0: ox, y0: oy, x1: ox + L, y1: oy + W, turn: 0, key: hash(m, n, 0) });
				rects.push({
					x0: ox + L,
					y0: oy + W - L,
					x1: ox + L + W,
					y1: oy + W,
					turn: 1,
					key: hash(m, n, 1)
				});
			}
		}
	}

	// Shrink every brick by half the grout, turn it onto the canvas and cut it at the edges.
	const bricks: Brick[] = [];
	const values: number[] = [];
	for (const r of rects) {
		const corners: Point[] = [
			[r.x0 + g, r.y0 + g],
			[r.x1 - g, r.y0 + g],
			[r.x1 - g, r.y1 - g],
			[r.x0 + g, r.y1 - g]
		].map((p) => toCanvas(p as Point));
		const points = clipPolygon(corners, width, height);
		if (points.length < 3) continue;
		const [mx, my] = toCanvas([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
		// Color zones: a smooth field, broken up by each brick's own draw as variation rises.
		const field = (noise((mx / unit) * freq, (my / unit) * freq) + 1) / 2;
		values.push(lerp(field, mulberry32(r.key)(), variation));
		bricks.push({ points, band: 0, turn: r.turn });
	}
	// Equal shares per color by rank, so no color takes over whatever the field does.
	const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b] || a - b);
	order.forEach((i, rank) => (bricks[i].band = Math.floor((rank * COLORS) / order.length)));
	return { bricks };
}

/**
 * Rectangular bricks laid in zigzags like a fish skeleton, or in alternating square blocks like a
 * woven basket, on grout of the background color (catalog #49).
 */
const herringbone: PatternModule = {
	id: 'herringbone',
	name: 'Herringbone',
	category: 'tiles-textiles',
	params: { type: TYPE, count: COUNT, gap: GAP, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { bricks } = layout(width, height, params, rng);
		// One path per color and direction; bricks never overlap, so they share paths freely.
		const paths = colors.map(() => ['', '']);
		for (const { points, band, turn } of bricks) paths[band][turn] += polygonPath(points);
		let out = el('rect', { width, height, fill: background });
		paths.forEach(([flat, turned], band) => {
			if (flat !== '') out += el('path', { d: flat, fill: colors[band] });
			if (turned !== '')
				out += el('path', { d: turned, fill: colors[band], 'fill-opacity': SHADE });
		});
		return out;
	}
};

export default herringbone;
