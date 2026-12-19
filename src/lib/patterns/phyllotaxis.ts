import { circleEl } from '../engine/geometry';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const DIVERGENCE: NumberParamDef = { type: 'number', min: -1, max: 1, step: 0.05, default: 0 };
const STYLE: ChoiceParamDef = { type: 'choice', options: ['arms', 'rings'], default: 'arms' };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** The golden angle in degrees, 360 (2 - φ): every new dot falls into the widest gap. */
const GOLDEN = 180 * (3 - Math.sqrt(5));
/** Largest change of the turn between dots, in degrees, at divergence ±1: spokes and gaps open up. */
const DIVERGENCE_MAX = 0.6;
/** Dots inside a circle as wide as the shorter side at density 0: a few big seeds. */
const DOTS_MIN = 80;
/** ...and at density 1: a fine head of seeds. The scale between is exponential, so every step looks alike. */
const DOTS_MAX = 1500;
/** Most dots on the canvas, which bounds render time and file size: screens wider than about 2:1 reach it at the top densities, Custom strips (DEV-04) sooner. */
const MAX_DOTS = 4000;
/** Dot radius at size 0, in units of the spiral constant c: small seeds with wide gaps. */
const DOT_MIN = 0.3;
/** Dot radius at size 1, on the same scale: dots on the golden angle lie about 1.68 c apart, so they nearly touch. */
const DOT_MAX = 0.8;
/** Size of the centre dot as a share of a full dot: dots grow from here, like the florets of a sunflower. */
const GROW_MIN = 0.45;
/** Distance from the centre where dots reach full size, as a share of the shorter side. */
const GROW_REACH = 0.5;
/** Largest dot radius as a share of the distance to its nearest dot: off the golden angle dots crowd into spokes and would merge into bars; this keeps them dots. On the golden angle it hardly ever binds. */
const CROWD = 0.48;
/** The centre the seed can pick lies in this share of the width and the height, around the middle. */
const CENTRE_SPAN = 0.5;
/** Least twist of the colored arms the seed can pick, in degrees, from the centre out to a circle as wide as the shorter side: a broad pinwheel. */
const TWIST_MIN = 15;
/** Most twist, on the same scale: tighter spirals thin each color down to single dots at the edges. */
const TWIST_MAX = 150;

/** One dot. `band` indexes the pattern colors. */
export interface Dot {
	x: number;
	y: number;
	r: number;
	band: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the dots, from the centre out. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Dot[] {
	// Seed: exactly 5 draws, in this order, before anything the params touch.
	const cx = width * lerp((1 - CENTRE_SPAN) / 2, (1 + CENTRE_SPAN) / 2, rng());
	const cy = height * lerp((1 - CENTRE_SPAN) / 2, (1 + CENTRE_SPAN) / 2, rng());
	const turn = 2 * Math.PI * rng();
	const twist = TWIST_MIN * (TWIST_MAX / TWIST_MIN) ** rng();
	const reverse = rng() < 0.5;

	// Vogel's model: dot n at radius c sqrt(n + 1/2), so every dot gets the same area, π c². c
	// follows the shorter side, so wider screens show more dots, not bigger ones (DEV-05), up to
	// MAX_DOTS on the canvas.
	const unit = Math.min(width, height);
	const inCircle = DOTS_MIN * (DOTS_MAX / DOTS_MIN) ** Number(params.density);
	const c = Math.max(
		unit / 2 / Math.sqrt(inCircle),
		Math.sqrt((width * height) / (Math.PI * MAX_DOTS))
	);
	const angle = ((GOLDEN + DIVERGENCE_MAX * Number(params.divergence)) * Math.PI) / 180;
	const full = lerp(DOT_MIN, DOT_MAX, Number(params.size)) * c;

	// Dots continue until they are past the farthest corner. This and the test for dots on the
	// canvas use the largest dot at any size, so the color shares do not move with the size slider.
	const edge = DOT_MAX * c;
	const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + edge;
	const total = Math.ceil((reach / c) ** 2);

	// Arms: for a Fibonacci number F, F golden angles fall within 360° / (√5 F) of whole turns, so
	// dots n and n + F sit side by side on one of F spiral arms and n mod F names the arm. Over the
	// `inner` dots of the circle as wide as the shorter side an arm turns 360° inner / (√5 F²): F is
	// the Fibonacci number nearest (on a log scale) to the one that gives the seed's twist, so the
	// arms keep that look at every density.
	const inner = (unit / 2 / c) ** 2;
	const ideal = Math.sqrt((360 * inner) / (Math.sqrt(5) * twist));
	let [below, arms] = [1, 2];
	while (arms < ideal) [below, arms] = [arms, below + arms];
	if (ideal / below < arms / ideal) arms = below;
	const order = Array.from({ length: arms }, (_, k) => k).sort(
		(a, b) => ((a * angle) % (2 * Math.PI)) - ((b * angle) % (2 * Math.PI))
	);

	// Dots on the canvas, each with its arm in `band` until the colors are known.
	const dots: Dot[] = [];
	const perArm = new Array<number>(arms).fill(0);
	for (let n = 0; n < total; n++) {
		const rho = c * Math.sqrt(n + 0.5);
		const theta = turn + n * angle;
		const x = cx + rho * Math.cos(theta);
		const y = cy + rho * Math.sin(theta);
		if (x + edge <= 0 || x - edge >= width || y + edge <= 0 || y - edge >= height) continue;
		const r = full * lerp(GROW_MIN, 1, Math.min(1, rho / (GROW_REACH * unit)));
		dots.push({ x, y, r, band: n % arms });
		perArm[n % arms]++;
	}

	// Crowded dots shrink to stay apart. Cells of 2c hold every neighbour closer than 2c in the 3 x 3
	// block around a dot; farther ones never bind, since 2c · CROWD > DOT_MAX · c.
	const cell = 2 * c;
	const grid = new Map<number, Dot[]>();
	const key = (ix: number, iy: number) => ix * 65536 + iy;
	for (const dot of dots) {
		const k = key(Math.floor(dot.x / cell), Math.floor(dot.y / cell));
		const list = grid.get(k);
		if (list) list.push(dot);
		else grid.set(k, [dot]);
	}
	for (const dot of dots) {
		const ix = Math.floor(dot.x / cell);
		const iy = Math.floor(dot.y / cell);
		let nearest = Infinity;
		for (let i = ix - 1; i <= ix + 1; i++) {
			for (let j = iy - 1; j <= iy + 1; j++) {
				for (const other of grid.get(key(i, j)) ?? []) {
					if (other === dot) continue;
					nearest = Math.min(nearest, Math.hypot(other.x - dot.x, other.y - dot.y));
				}
			}
		}
		dot.r = Math.min(dot.r, CROWD * nearest);
	}

	// Each color takes an even share of the dots on the canvas, so wherever the centre sits none
	// takes over. Arms: five sectors of neighbouring arms, in the order the arms stand around the
	// centre, that spiral out together. Rings: dots come in order of radius, so the share follows
	// the index.
	if (params.style === 'rings') {
		dots.forEach((dot, k) => (dot.band = Math.floor((k * COLORS) / dots.length)));
	} else {
		const armBand = new Array<number>(arms);
		let before = 0;
		for (const k of order) {
			const middle = before + perArm[k] / 2;
			armBand[k] = Math.min(COLORS - 1, Math.floor((middle * COLORS) / dots.length));
			before += perArm[k];
		}
		for (const dot of dots) dot.band = armBand[dot.band];
	}
	if (reverse) for (const dot of dots) dot.band = COLORS - 1 - dot.band;
	return dots;
}

/** Dots on a golden-angle spiral, like the seeds of a sunflower (catalog #33). */
const phyllotaxis: PatternModule = {
	id: 'phyllotaxis',
	name: 'Phyllotaxis',
	category: 'math',
	params: { density: DENSITY, size: SIZE, divergence: DIVERGENCE, style: STYLE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const groups = colors.map(() => '');
		for (const { x, y, r, band } of layout(width, height, params, rng)) {
			groups[band] += circleEl(x, y, r, width, height, {});
		}
		// One group per color keeps the fill out of every dot: about a third less text.
		let out = el('rect', { width, height, fill: background });
		groups.forEach((body, band) => {
			if (body !== '') out += el('g', { fill: colors[band] }, body);
		});
		return out;
	}
};

export default phyllotaxis;
