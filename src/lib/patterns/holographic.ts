import { gamutMap, hexToOklab, mixOklch, oklabToHex, type Oklab } from '../engine/color';
import { polygonPath, clipPolygon, type Point } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 360, step: 1, default: 135 };
const COUNT: NumberParamDef = { type: 'number', min: 1, max: 6, step: 1, default: 3 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, cycled like a rainbow, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** OKLCH stops between each pair of neighbouring colors: browsers blend SVG stops in sRGB, which dulls the middle (ENG-05). */
const SUBSTOPS = 3;
/** Largest turn of the fold lines away from square to the color bands, in degrees, either way: the folds cut the bands at a slant, like creases in foil. */
const TILT = 35;
/** Gap between neighbouring fold lines, as a share of the shorter side. */
const SPACING = 0.32;
/** Most fold slots: an odd number, centred on the canvas, so extreme strips get wider gaps rather than more folds. */
const MAX_FOLDS = 23;
/** Largest shift of a fold line off its even place, as a share of the gap, either way. */
const JITTER = 0.3;
/** Height of a fold line's swell, as a share of the gap: crumpled, never straight. */
const SWELL = 0.35;
/** Shortest and longest main wavelength of a fold line, as multiples of the gap. */
const WAVE_MIN = 1.6;
const WAVE_MAX = 3.6;
/** Second wavelength of a fold line, as a share of the main one, and its height as a share of the main swell. */
const WAVE2 = 0.43;
const SWELL2 = 0.45;
/** Polyline steps per second wavelength: the corners stay well under a pixel off the true curve. */
const STEPS = 22;
/** Largest jump of the color cycle between neighbouring folds at variation 1, in cycles, either way: the hue flips at each crease. */
const PHASE_MAX = 0.4;
/** Largest turn of the color bands inside a fold at variation 1, in degrees, either way: the bands bend at each crease. */
const BEND_MAX = 14;
/** Light glints across the foil, their width range as a share of the sheen line, and their peak opacity: narrow and bright, like light caught on metal. */
const GLINTS = 2;
const GLINT_MIN = 0.025;
const GLINT_MAX = 0.06;
const GLINT_OPACITY = 0.6;
/** Broad washes of the background between the glints: a pearly haze in light mode and deep shadow in dark mode, so each variant keeps its character. */
const SHADES = 2;
const SHADE_MIN = 0.1;
const SHADE_MAX = 0.22;
const SHADE_OPACITY = 0.4;
/** Largest turn of the sheen away from the color bands, in degrees, either way: near-parallel glints read as light on foil, crossing ones as plaid. */
const SHEEN_TURN = 12;
/** Opacity stops of the sheen gradients: the linear pieces between them stay invisible. */
const SHEEN_STOPS = 80;
/** Lightness of the glint color: the lightest palette color lifted towards white. */
const GLINT_L = 0.97;

/** A color band gradient: its direction in degrees (CSS convention) and the cycle at its start. */
export interface Bands {
	angle: number;
	phase: number;
}

/** One fold: the polygon it paints (already cut to the canvas) and its color bands. */
export interface Fold {
	points: Point[];
	bands: Bands;
}

/** A soft streak across the sheen line: centre and half-width as shares of the line. */
export interface Streak {
	at: number;
	width: number;
}

/**
 * Geometry of the foil: the base bands under everything, the folds painted over it in order, the
 * number of color cycles across the canvas, and the sheen line with its glints and shades.
 */
export interface Layout {
	base: Bands;
	folds: Fold[];
	cycles: number;
	sheenAngle: number;
	glints: Streak[];
	shades: Streak[];
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Unit direction of a CSS angle: 0 points up, clockwise, in real pixels. */
const direction = (deg: number): Point => {
	const theta = (deg * Math.PI) / 180;
	return [Math.sin(theta), -Math.cos(theta)];
};

/**
 * Geometry of the foil. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const angle = Number(params.angle);
	const variation = Number(params.variation);

	// Seed: exactly 3 + MAX_FOLDS draws, in this order, before anything the params touch. Each
	// fold slot, numbered from the centre outwards, gets its own stream.
	const tilt = TILT * (2 * rng() - 1);
	const phase = rng();
	const sheen = mulberry32((rng() * 2 ** 32) >>> 0);
	const streams = Array.from({ length: MAX_FOLDS }, () => (rng() * 2 ** 32) >>> 0);

	// Folds run along `u` and stack along `v`, measured from the centre of the canvas.
	const [ux, uy] = direction(angle + 90 + tilt);
	const [vx, vy] = [-uy, ux];
	const reach = (ax: number, ay: number) => (width * Math.abs(ax) + height * Math.abs(ay)) / 2;
	const uHalf = reach(ux, uy);
	const vHalf = reach(vx, vy);
	const half = (MAX_FOLDS - 1) / 2;
	const gap = Math.max(SPACING * Math.min(width, height), vHalf / (half - 1));
	const slots = Math.min(half, Math.ceil(vHalf / gap) + 1);
	const toXY = (u: number, v: number): Point => [
		width / 2 + u * ux + v * vx,
		height / 2 + u * uy + v * vy
	];

	const bandsOf = (next: () => number): Bands => ({
		angle: angle + variation * BEND_MAX * (2 * next() - 1),
		phase: phase + variation * PHASE_MAX * (2 * next() - 1)
	});

	// Slot k sits k gaps from the centre; slot 0, 1, -1, 2, -2 ... take streams 0, 1, 2, 3, 4 ...
	const stream = (k: number) => mulberry32(streams[k > 0 ? 2 * k - 1 : -2 * k]);
	const base = bandsOf(stream(-slots));
	const folds: Fold[] = [];
	if (variation > 0) {
		const far = vHalf + 2 * gap;
		const end = uHalf + gap;
		for (let k = -slots + 1; k <= slots; k++) {
			const next = stream(k);
			const bands = bandsOf(next);
			const mid = (k + JITTER * (2 * next() - 1)) * gap;
			const wave = gap * lerp(WAVE_MIN, WAVE_MAX, next());
			const wave2 = wave * WAVE2;
			const p1 = 2 * Math.PI * next();
			const p2 = 2 * Math.PI * next();
			const swell = SWELL * gap * lerp(0.4, 1, variation);
			const step = wave2 / STEPS;
			const n = Math.ceil((2 * end) / step);
			const line: Point[] = [];
			for (let j = 0; j <= n; j++) {
				const u = -end + (2 * end * j) / n;
				const v =
					mid +
					swell *
						(Math.sin((2 * Math.PI * u) / wave + p1) +
							SWELL2 * Math.sin((2 * Math.PI * u) / wave2 + p2));
				line.push(toXY(u, v));
			}
			line.push(toXY(end, far), toXY(-end, far));
			const points = clipPolygon(line, width, height);
			if (points.length >= 3) folds.push({ points, bands });
		}
	}

	const streaks = (count: number, slot: number, min: number, max: number) =>
		Array.from({ length: count }, (_, i) => ({
			at: (i + slot + 0.6 * (sheen() - 0.5)) / count,
			width: lerp(min, max, sheen())
		}));
	return {
		base,
		folds,
		cycles: Number(params.count),
		sheenAngle: angle + SHEEN_TURN * (2 * sheen() - 1),
		glints: streaks(GLINTS, 0.5, GLINT_MIN, GLINT_MAX),
		shades: streaks(SHADES, 0.5 + 0.5 * (sheen() - 0.5), SHADE_MIN, SHADE_MAX)
	};
}

/** The gradient line through the canvas centre along a CSS angle, its ends on the far corners. */
function line(width: number, height: number, deg: number) {
	const [dx, dy] = direction(deg);
	const half = (width * Math.abs(dx) + height * Math.abs(dy)) / 2;
	return {
		gradientUnits: 'userSpaceOnUse',
		x1: width / 2 - dx * half,
		y1: height / 2 - dy * half,
		x2: width / 2 + dx * half,
		y2: height / 2 + dy * half
	};
}

/**
 * Generic iridescent foil: bands that cycle through the palette like a rainbow, broken by crumpled
 * fold lines where the hue jumps and the bands bend, under soft light glints and dark streaks
 * (catalog #73).
 */
const holographic: PatternModule = {
	id: 'holographic',
	name: 'Holographic',
	category: 'gradient',
	params: { angle: ANGLE, count: COUNT, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		const labs = colors.map((c) => hexToOklab(c.slice(1)));
		const res = COLORS * (SUBSTOPS + 1);
		const colorAt = (step: number) => {
			const pos = ((step % res) + res) % res;
			const i = Math.floor(pos / (SUBSTOPS + 1));
			const f = (pos - i * (SUBSTOPS + 1)) / (SUBSTOPS + 1);
			if (f < 1e-9) return colors[i];
			return `#${oklabToHex(gamutMap(mixOklch(labs[i], labs[(i + 1) % COLORS], f)))}`;
		};

		const defs: string[] = [];
		const gradient = (tag: string, attrs: Record<string, string | number>, body: string) => {
			// The ID comes from the gradient itself, so SVGs inlined on one page never borrow each other's.
			const id = `h${hashSeed(el(tag, attrs, body)).toString(36)}`;
			defs.push(el(tag, { id, ...attrs }, body));
			return `url(#${id})`;
		};
		// Stops on the grid of the color cycle, counted from the band's own start, plus both ends.
		const fill = ({ angle, phase }: Bands) => {
			const start = phase * res;
			const span = shape.cycles * res;
			let body = el('stop', { offset: '0%', 'stop-color': colorAt(start) });
			for (let m = Math.floor(start) + 1; m < start + span; m++) {
				const offset = `${num(((m - start) / span) * 100)}%`;
				body += el('stop', { offset, 'stop-color': colorAt(m) });
			}
			body += el('stop', { offset: '100%', 'stop-color': colorAt(start + span) });
			return gradient('linearGradient', line(width, height, angle), body);
		};

		// The glint is the lightest color lifted towards white, picked by lightness so it reads as
		// light on any palette.
		const lightest = labs.reduce((a, b) => (b.L > a.L ? b : a));
		const tone = (lab: Oklab, L: number) =>
			`#${oklabToHex(gamutMap(mixOklch(lab, { L, a: lab.a * 0.3, b: lab.b * 0.3 }, 0.7)))}`;
		const sheen = (streaks: Streak[], color: string, peak: number) => {
			let body = '';
			for (let j = 0; j < SHEEN_STOPS; j++) {
				const t = j / (SHEEN_STOPS - 1);
				let a = 0;
				for (const s of streaks) a += Math.exp(-(((t - s.at) / s.width) ** 2));
				body += el('stop', {
					offset: `${num(t * 100)}%`,
					'stop-color': color,
					'stop-opacity': num(peak * Math.min(1, a))
				});
			}
			return gradient('linearGradient', line(width, height, shape.sheenAngle), body);
		};

		let out = el('rect', { width, height, fill: fill(shape.base) });
		for (const fold of shape.folds) {
			out += el('path', { d: polygonPath(fold.points), fill: fill(fold.bands) });
		}
		out += el('rect', {
			width,
			height,
			fill: sheen(shape.shades, background, SHADE_OPACITY)
		});
		out += el('rect', {
			width,
			height,
			fill: sheen(shape.glints, tone(lightest, GLINT_L), GLINT_OPACITY)
		});
		return el('defs', {}, defs.join('')) + out;
	}
};

export default holographic;
