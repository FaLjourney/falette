import { circleEl, polygonEl, type Point } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['stars', 'bokeh'], default: 'stars' };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Stars per square of the shorter side at density 0 and 1. */
const STARS_MIN = 150;
const STARS_MAX = 900;
/** Most stars on any canvas: only strips at high density reach it, which bounds file size (DEV-04). */
const MAX_STARS = 3000;
/** Bokeh discs per square of the shorter side at density 0 and 1. */
const DISCS_MIN = 10;
const DISCS_MAX = 60;
/** Most bokeh discs on any canvas, for the same reason. */
const MAX_DISCS = 500;
/** Share of stars and discs that crowd into the seed's band, like the Milky Way or a row of lights. */
const IN_BAND = 0.65;
/** Half-width of the band the seed can pick, as a share of the shorter side. */
const BAND_MIN = 0.12;
const BAND_MAX = 0.28;
/** The band passes through a point in this middle share of the width and the height. */
const BAND_SPAN = 0.5;
/** Smallest star radius, as a share of the shorter side, and never below MIN_PX pixels. */
const STAR_R_MIN = 0.0009;
const MIN_PX = 0.8;
/** Largest star radius at size 0 and 1, as a share of the shorter side. */
const STAR_R_MAX_LO = 0.0025;
const STAR_R_MAX_HI = 0.0065;
/** Exponent of the star size draw: high, so most stars are faint specks and a few are bright. */
const STAR_SKEW = 4;
/** Size draw above which a star sparkles with a halo and four rays: about the brightest 4%. */
const SPARKLE = 0.96;
/** Ray length of a sparkle and its waist width, as multiples of the star radius. */
const RAY = 7;
const WAIST = 0.45;
/** Halo radius of a sparkling star at softness 0 and 1, as a multiple of the star radius. */
const HALO_LO = 4;
const HALO_HI = 12;
/** Lowest opacity of a star; the brightest are opaque. */
const STAR_ALPHA = 0.5;
/** Glow (nebula or light wash) radius range, as a share of the shorter side. */
const GLOW_R_MIN = 0.35;
const GLOW_R_MAX = 0.7;
/** Glows per shorter side of band length, and their bounds. */
const GLOWS_PER = 1.6;
const GLOWS_MAX = 14;
/** Peak opacity of the glows at softness 0 and 1, for stars (faint nebula) and bokeh (a wash). */
const NEBULA_LO = 0.18;
const NEBULA_HI = 0.5;
const WASH_LO = 0.3;
const WASH_HI = 0.65;
/** Disc radius at size 0 and 1, as a share of the shorter side, for the nearest discs. */
const DISC_R_LO = 0.035;
const DISC_R_HI = 0.11;
/** Radius of the farthest disc as a share of the nearest: depth spreads the sizes. */
const DEPTH_MIN = 0.3;
/** Opacity of the farthest and the nearest discs: far lights are fainter. */
const DISC_ALPHA_FAR = 0.4;
const DISC_ALPHA_NEAR = 0.85;
/** Where the disc's bright rim sits at softness 0 and 1, as a share of its radius; the rest fades. */
const RIM_SHARP = 0.9;
const RIM_SOFT = 0.35;
/** How much brighter the rim is than the centre at softness 0, like a lens's bokeh ring. */
const RIM_BOOST = 0.4;
/** Opacity stops of the gradients: the linear pieces between them stay invisible. */
const STOPS = 10;

/** A soft round glow: centre, radius (opacity 0 there), color band and peak opacity. */
export interface Glow {
	x: number;
	y: number;
	r: number;
	band: number;
	alpha: number;
}

/** A star: centre, radius, band, opacity, and whether it sparkles (halo and rays). */
export interface Star extends Glow {
	sparkle: boolean;
}

/** Stars or bokeh discs (both painted far to near), over a few glows. */
export interface Layout {
	glows: Glow[];
	stars: Star[];
	discs: Glow[];
	/** Halo radius of sparkling stars as a multiple of the star radius. */
	halo: number;
	/** Rim position of the bokeh discs as a share of their radius. */
	rim: number;
	/** Rim boost of the bokeh discs over their centre. */
	boost: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** The seed's band: a line through (x, y) along (ux, uy), half-width w, length 2 * reach. */
interface Band {
	x: number;
	y: number;
	ux: number;
	uy: number;
	w: number;
	reach: number;
}

/**
 * A point from four draws: with probability IN_BAND near the band (falling back to the uniform
 * point when it lands off the canvas), else uniform. A fixed number of draws per point, so
 * density only adds points at the end of the stream.
 */
function place(width: number, height: number, band: Band, next: () => number): [number, number] {
	const pick = next();
	const a = next();
	const b = next();
	const c = next();
	const ux = a * width;
	const uy = b * height;
	if (pick >= IN_BAND) return [ux, uy];
	// Triangular spread across the band: dense along its middle, thinning out to the sides.
	const along = (2 * a - 1) * band.reach;
	const across = (b + c - 1) * band.w * 1.5;
	const x = band.x + along * band.ux - across * band.uy;
	const y = band.y + along * band.uy + across * band.ux;
	return x >= 0 && x <= width && y >= 0 && y <= height ? [x, y] : [ux, uy];
}

/**
 * Geometry of the glows and the stars or discs. It depends only on the canvas size, the params and
 * the seed, never on colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	// Seed: exactly 7 draws, in this order, before anything the params touch, for both types.
	const bx = rng();
	const by = rng();
	const angle = Math.PI * rng();
	const bw = rng();
	const shift = Math.floor(rng() * COLORS);
	const glowSeed = (rng() * 2 ** 32) >>> 0;
	const itemSeed = (rng() * 2 ** 32) >>> 0;

	const density = Number(params.density);
	const size = Number(params.size);
	const softness = Number(params.softness);
	const bokeh = params.type === 'bokeh';
	// Features follow the shorter side, so wider screens show more stars, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	const squares = (width * height) / unit ** 2;
	const band: Band = {
		x: width * lerp((1 - BAND_SPAN) / 2, (1 + BAND_SPAN) / 2, bx),
		y: height * lerp((1 - BAND_SPAN) / 2, (1 + BAND_SPAN) / 2, by),
		ux: Math.cos(angle),
		uy: Math.sin(angle),
		w: unit * lerp(BAND_MIN, BAND_MAX, bw),
		reach: Math.hypot(width, height) / 2
	};

	// Glows sit along the band, evenly spaced with a jitter, colors stepping through the palette.
	const nextGlow = mulberry32(glowSeed);
	const glowCount = Math.min(
		GLOWS_MAX,
		Math.max(2, Math.round((GLOWS_PER * 2 * band.reach) / unit))
	);
	const peak = bokeh ? lerp(WASH_LO, WASH_HI, softness) : lerp(NEBULA_LO, NEBULA_HI, softness);
	const glows: Glow[] = [];
	for (let i = 0; i < glowCount; i++) {
		const along = ((i + 0.2 + 0.6 * nextGlow()) / glowCount) * 2 - 1;
		const across = (2 * nextGlow() - 1) * band.w;
		glows.push({
			x: band.x + along * band.reach * band.ux - across * band.uy,
			y: band.y + along * band.reach * band.uy + across * band.ux,
			r: unit * lerp(GLOW_R_MIN, GLOW_R_MAX, nextGlow()),
			band: (i + shift) % COLORS,
			alpha: peak * lerp(0.7, 1, nextGlow())
		});
	}

	const next = mulberry32(itemSeed);
	const stars: Star[] = [];
	const discs: Glow[] = [];
	if (!bokeh) {
		const n = Math.min(MAX_STARS, Math.round(lerp(STARS_MIN, STARS_MAX, density) * squares));
		const rMin = Math.max(MIN_PX, STAR_R_MIN * unit);
		const rMax = Math.max(rMin * 2, unit * lerp(STAR_R_MAX_LO, STAR_R_MAX_HI, size));
		for (let k = 0; k < n; k++) {
			const [x, y] = place(width, height, band, next);
			const s = next();
			const color = Math.floor(next() * COLORS);
			const t = s ** STAR_SKEW;
			stars.push({
				x,
				y,
				r: lerp(rMin, rMax, t),
				band: color,
				alpha: lerp(STAR_ALPHA, 1, Math.sqrt(t)),
				sparkle: s > SPARKLE
			});
		}
	} else {
		const n = Math.min(
			MAX_DISCS,
			Math.max(3, Math.round(lerp(DISCS_MIN, DISCS_MAX, density) * squares))
		);
		const rNear = unit * lerp(DISC_R_LO, DISC_R_HI, size);
		for (let k = 0; k < n; k++) {
			const [x, y] = place(width, height, band, next);
			const depth = next();
			const color = Math.floor(next() * COLORS);
			// Few near discs, many far ones.
			const z = depth ** 2;
			discs.push({
				x,
				y,
				r: rNear * lerp(DEPTH_MIN, 1, z) * lerp(0.85, 1.15, next()),
				band: color,
				alpha: lerp(DISC_ALPHA_FAR, DISC_ALPHA_NEAR, z)
			});
		}
		// Far discs first, so near ones pass in front of them.
		discs.sort((a, b) => a.r - b.r);
	}
	return {
		glows,
		stars,
		discs,
		halo: lerp(HALO_LO, HALO_HI, softness),
		rim: lerp(RIM_SHARP, RIM_SOFT, softness),
		boost: RIM_BOOST * (1 - softness)
	};
}

/** Gaussian-like falloff from 1 at the centre to exactly 0 at the rim, at STOPS even steps. */
function fade(): number[] {
	const tail = Math.exp(-4.5);
	return Array.from(
		{ length: STOPS },
		(_, j) => (Math.exp(-4.5 * (j / (STOPS - 1)) ** 2) - tail) / (1 - tail)
	);
}

/** Bokeh disc profile: centre at 1 - boost, rising to 1 at the rim, then easing out to 0. */
function bokehProfile(rim: number, boost: number): [number, number][] {
	const out: [number, number][] = [
		[0, 1 - boost],
		[rim * 0.6, 1 - boost * 0.8],
		[rim, 1]
	];
	const tail = STOPS - 3;
	for (let j = 1; j <= tail; j++) {
		const t = j / tail;
		const ease = 1 - t * t * (3 - 2 * t);
		out.push([lerp(rim, 1, t), ease]);
	}
	return out;
}

/** The ray outline of a sparkle: four long thin points around (x, y). */
function sparkle(x: number, y: number, r: number): Point[] {
	const points: Point[] = [];
	for (let i = 0; i < 8; i++) {
		const a = (i * Math.PI) / 4;
		const d = i % 2 === 0 ? RAY * r : WAIST * r;
		points.push([x + d * Math.sin(a), y - d * Math.cos(a)]);
	}
	return points;
}

/**
 * Small scattered stars, or blurred circles of light like a photo background (catalog #44).
 * Filters are not allowed, so every soft look is a radial gradient whose opacity fades out: glows
 * along the seed's band tint the sky, sparkling stars get a halo, and bokeh discs a soft edge.
 */
const starfield: PatternModule = {
	id: 'starfield',
	name: 'Starfield',
	category: 'sky-weather',
	params: { type: TYPE, density: DENSITY, size: SIZE, softness: SOFTNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { glows, stars, discs, halo, rim, boost } = layout(width, height, params, rng);
		const body = (profile: [number, number][], color: string) =>
			profile
				.map(([offset, opacity]) =>
					el('stop', {
						offset: `${num(offset * 100)}%`,
						'stop-color': color,
						'stop-opacity': opacity
					})
				)
				.join('');
		const soft = fade().map((o, j): [number, number] => [j / (STOPS - 1), o]);
		const lens = bokehProfile(rim, boost);

		// '@' stands for the ID prefix until the content is known; it appears nowhere else.
		let defs = '';
		const shared = new Set<string>();
		const own: string[] = [];
		const sharedRef = (kind: string, band: number, profile: [number, number][]) => {
			const id = `${kind}${band}`;
			if (!shared.has(id)) {
				shared.add(id);
				defs += el('radialGradient', { id: `@${id}` }, body(profile, colors[band]));
			}
			return `url(#@${id})`;
		};
		// A soft disc: a circle with a shared bounding-box gradient when it lies inside, else the
		// part of its bounding square on the canvas with its own gradient in canvas pixels, which
		// fades to 0 at the radius, so nothing shows outside the circle and nothing leaves the canvas.
		const softDisc = (g: Glow, kind: string, profile: [number, number][]) => {
			const { x, y, r } = g;
			if (x - r >= 0 && x + r <= width && y - r >= 0 && y + r <= height) {
				return el('circle', {
					cx: x,
					cy: y,
					r,
					fill: sharedRef(kind, g.band, profile),
					'fill-opacity': g.alpha
				});
			}
			const x0 = Math.max(0, x - r);
			const y0 = Math.max(0, y - r);
			const x1 = Math.min(width, x + r);
			const y1 = Math.min(height, y + r);
			if (x1 <= x0 || y1 <= y0) return '';
			const id = `o${own.length}`;
			own.push(
				el(
					'radialGradient',
					{ id: `@${id}`, gradientUnits: 'userSpaceOnUse', cx: x, cy: y, r },
					body(profile, colors[g.band])
				)
			);
			return el('rect', {
				x: x0,
				y: y0,
				width: x1 - x0,
				height: y1 - y0,
				fill: `url(#@${id})`,
				'fill-opacity': g.alpha
			});
		};

		let items = '';
		for (const g of glows) items += softDisc(g, 'g', soft);
		for (const d of discs) items += softDisc(d, 'd', lens);
		for (const s of stars) {
			if (s.sparkle) {
				items += softDisc({ ...s, r: s.r * halo, alpha: s.alpha * 0.6 }, 'g', soft);
				items += polygonEl(sparkle(s.x, s.y, s.r), width, height, { fill: colors[s.band] });
			}
			items += circleEl(s.x, s.y, s.r, width, height, {
				fill: colors[s.band],
				...(s.alpha < 1 ? { 'fill-opacity': s.alpha } : {})
			});
		}

		const raw =
			el('defs', {}, defs + own.join('')) + el('rect', { width, height, fill: background }) + items;
		// IDs come from the content, so SVGs inlined on one page never borrow each other's.
		const prefix = `sf${hashSeed(raw).toString(36)}-`;
		return raw.split('@').join(prefix);
	}
};

export default starfield;
