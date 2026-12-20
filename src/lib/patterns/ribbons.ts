import { gamutMap, hexToOklab, oklabToHex, type Oklab } from '../engine/color';
import { clipPolygon, type Point } from '../engine/geometry';
import { hashSeed, mulberry32 } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const COUNT: NumberParamDef = { type: 'number', min: 2, max: 12, step: 1, default: 5 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const TWIST: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Most pattern colors: every palette slot, cycled across the ribbons. */
const COLORS = 5;
/** Smallest tilt of the ribbons off the longer side, in radians (about 11 degrees): never flat stripes. */
const TILT_MIN = 0.2;
/** Largest tilt of the ribbons off the longer side, in radians (about 40 degrees): still a sweep, not a cross-hatch. */
const TILT_MAX = 0.7;
/** Ribbon width at thickness 0, as a share of the spacing: narrow ribbons with background between them. */
const WIDTH_MIN = 0.45;
/** Ribbon width at thickness 1, as a share of the spacing: the ribbons overlap like layered silk. */
const WIDTH_MAX = 2;
/** Smallest swell of the shared sweep the seed can pick, as a share of the shorter side. */
const SWEEP_MIN = 0.06;
/** Largest swell of the shared sweep the seed can pick, as a share of the shorter side. */
const SWEEP_MAX = 0.2;
/** Shortest wavelength of the shared sweep the seed can pick, as a share of the shorter side. */
const SWEEP_LEN_MIN = 0.9;
/** Longest wavelength of the shared sweep the seed can pick, as a share of the shorter side. */
const SWEEP_LEN_MAX = 1.8;
/** Largest phase step of the sweep from one ribbon to the next, in radians: the folds drift across the bundle. */
const DRIFT = 0.5;
/** Each ribbon's own swell, as a share of the spacing: neighbours touch and part now and then. */
const OWN = 0.35;
/** Shift of each ribbon off its even slot, as a share of the spacing, either way. */
const JITTER = 0.2;
/** Half-turns per shorter side at twist 1, before each ribbon's own rate (RATE_VAR). */
const TURNS = 2;
/** Spread of each ribbon's own twist rate: from 1 - RATE_VAR to 1 + RATE_VAR times TURNS. */
const RATE_VAR = 0.4;
/** Unevenness of the twist along a ribbon, in radians at twist 1: the pinches are not evenly spaced. */
const WOBBLE = 1.2;
/** How strongly the bends of the centre line turn the surface towards the light, in radians per unit slope. */
const BEND = 1.6;
/** Angle of the light against the surface, in radians: the gloss falls on one flank of each bend. */
const LIGHT = 0.5;
/** Sharpness of the sheen: a higher power gives a narrower glossy band. */
const SHINE = 4;
/** Strongest pull of the shaded parts towards the dark tone. */
const SHADE = 0.4;
/** Extra darkening of the back side of a twisted ribbon. */
const BACK = 0.25;
/** Strongest pull of the sheen towards the light tone. */
const GLOSS = 0.65;
/** Lightness of the light tone: the color mixed this far towards white. */
const LIGHT_MIX = 0.65;
/** Lightness of the dark tone, as a share of the color's own. */
const DARK_L = 0.45;
/** Middle of the glossy streak, as a share of the half-width off the centre line. */
const STREAK_AT = 0.3;
/** Half-width of the widest glossy streak, as a share of the ribbon's half-width. */
const STREAK_HALF = 0.32;
/** Nested streaks, each narrower than the last: stacked opacity fakes a soft edge without filters. */
const STREAK_LAYERS = 3;
/** Strongest opacity of each nested streak. */
const STREAK_OPACITY = 0.22;
/** Shadow offset below each ribbon, as a share of its width: it lifts the ribbon off the one behind. */
const SHADOW = 0.12;
/** Opacity of the shadow. */
const SHADOW_OPACITY = 0.28;
/** Lightness of the shadow, as a share of the background's. */
const SHADOW_L = 0.5;
/** Samples per shorter side along each ribbon; the outline is drawn smooth through them. */
const SAMPLES = 28;
/** Most samples per longer side, so Custom strips do not sample far finer than their curves need. */
const MAX_SAMPLES = 300;
/** Gradient stops per shorter side along each ribbon: fine enough for the twist at its fastest. */
const STOPS = 20;
/** Most ribbons: only Custom strips at high counts reach it, which keeps render time and size bounded. */
const MAX_RIBBONS = 32;

/** One sample along a ribbon: centre line, half-width (negative on the back side) and shading. */
export interface Sample {
	u: number;
	v: number;
	half: number;
	/** -1 to 1: shaded to lit, before the gloss. */
	light: number;
	/** 0 to 1: strength of the sheen. */
	gloss: number;
	back: boolean;
}

/** One ribbon, painted in order. `band` indexes the pattern colors; samples run along `u`. */
export interface Ribbon {
	band: number;
	width: number;
	samples: Sample[];
}

/**
 * Geometry of the ribbons in a frame turned by `angle`: `u` along the ribbons, `v` across them,
 * both from the canvas centre. `reach` is half the length of the canvas along `u`.
 */
export interface Layout {
	angle: number;
	reach: number;
	ribbons: Ribbon[];
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Geometry of the ribbons. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const count = Number(params.count);
	const twist = Number(params.twist);

	// Seed: exactly 7 draws, in this order, before anything the params touch. Each ribbon gets its
	// own stream from its index, so the count and the canvas size only add or remove ribbons.
	const tilt = lerp(TILT_MIN, TILT_MAX, rng()) * (rng() < 0.5 ? -1 : 1);
	const sweep = lerp(SWEEP_MIN, SWEEP_MAX, rng());
	const sweepLen = lerp(SWEEP_LEN_MIN, SWEEP_LEN_MAX, rng());
	const sweepPhase = 2 * Math.PI * rng();
	const drift = DRIFT * (2 * rng() - 1);
	const base = (rng() * 2 ** 32) >>> 0;

	// Ribbons run along the longer side, tilted by the seed; spacing and curves follow the shorter
	// side, so wider screens show more ribbons, not wider ones (DEV-05).
	const unit = Math.min(width, height);
	const angle = (width >= height ? 0 : Math.PI / 2) + tilt;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const reach = (Math.abs(width * cos) + Math.abs(height * sin)) / 2;
	const across = (Math.abs(width * sin) + Math.abs(height * cos)) / 2;
	const spacing = Math.max(unit / count, (2 * across) / MAX_RIBBONS);
	const ribbonWidth = lerp(WIDTH_MIN, WIDTH_MAX, Number(params.thickness)) * spacing;
	const amp = sweep * unit;
	const k = (2 * Math.PI) / (sweepLen * unit);
	const step = Math.max(unit / SAMPLES, (2 * reach) / MAX_SAMPLES);
	const pad = ribbonWidth + step;
	const steps = Math.ceil((2 * (reach + pad)) / step);
	const margin = amp + spacing * (OWN + JITTER) + ribbonWidth;
	const first = Math.floor((-across - margin) / spacing);
	const last = Math.ceil((across + margin) / spacing);

	const ribbons: (Ribbon & { z: number })[] = [];
	for (let j = first; j <= last; j++) {
		const next = mulberry32((base ^ Math.imul(j, 0x9e3779b1)) >>> 0);
		const z = next();
		const offset = (j + JITTER * (2 * next() - 1)) * spacing;
		const ownAmp = OWN * spacing * next();
		const ownK = (2 * Math.PI) / (lerp(0.4, 0.9, next()) * unit);
		const ownPhase = 2 * Math.PI * next();
		const rate = (TURNS * Math.PI * (1 + RATE_VAR * (2 * next() - 1))) / unit;
		const twistPhase = Math.PI * next();
		const wobbleK = (2 * Math.PI) / (lerp(0.5, 1.2, next()) * unit);
		const wobblePhase = 2 * Math.PI * next();
		const phase = sweepPhase + drift * j;

		const samples: Sample[] = [];
		for (let i = 0; i <= steps; i++) {
			const u = -reach - pad + i * step;
			const v = offset + amp * Math.sin(k * u + phase) + ownAmp * Math.sin(ownK * u + ownPhase);
			const slope =
				amp * k * Math.cos(k * u + phase) + ownAmp * ownK * Math.cos(ownK * u + ownPhase);
			// The twist turns the surface about the ribbon's axis; at twist 0 it lies flat.
			const phi =
				twist * (rate * u + twistPhase) + twist * WOBBLE * Math.sin(wobbleK * u + wobblePhase);
			const facing = Math.cos(phi);
			// The surface angle to the light combines the twist and the bend of the centre line.
			const tilted = phi + BEND * Math.atan(slope) - LIGHT;
			samples.push({
				u,
				v,
				half: (ribbonWidth / 2) * facing,
				light: Math.cos(tilted) * Math.sqrt(Math.abs(facing)),
				gloss: Math.max(0, Math.cos(tilted)) ** SHINE * Math.abs(facing),
				back: facing < 0
			});
		}
		ribbons.push({ band: ((j % COLORS) + COLORS) % COLORS, width: ribbonWidth, samples, z });
	}
	ribbons.sort((a, b) => a.z - b.z);
	return {
		angle,
		reach,
		ribbons: ribbons.map(({ band, width, samples }) => ({ band, width, samples }))
	};
}

/** Points along a ribbon `from` to `to` of its half-width across (negative: the other side). */
function edge(samples: Sample[], at: (p: Point) => Point, share: number): Point[] {
	return samples.map((s) => at([s.u, s.v + share * s.half]));
}

/**
 * A polygon cut to the canvas, drawn as a smooth closed path: Catmull-Rom cubics between the
 * points inside, straight lines along the canvas edges. Control points are kept on the canvas, so
 * every cubic stays inside it (a cubic lies within the hull of its points) and nothing is drawn
 * outside the viewBox (ENG-01).
 */
function smoothPath(points: Point[], width: number, height: number): string {
	const p = clipPolygon(points, width, height);
	const n = p.length;
	if (n < 3) return '';
	const onEdge = (a: Point, b: Point) =>
		(a[0] === 0 && b[0] === 0) ||
		(a[0] === width && b[0] === width) ||
		(a[1] === 0 && b[1] === 0) ||
		(a[1] === height && b[1] === height);
	const clamp = ([x, y]: Point): Point => [
		Math.min(width, Math.max(0, x)),
		Math.min(height, Math.max(0, y))
	];
	const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
	let d = `M${at(p[0])}`;
	for (let i = 0; i < n; i++) {
		const a = p[i];
		const b = p[(i + 1) % n];
		if (onEdge(a, b)) {
			d += `L${at(b)}`;
			continue;
		}
		const before = p[(i + n - 1) % n];
		const after = p[(i + 2) % n];
		// Next to a straight edge run the tangent is one-sided, so the curve does not swing out.
		const chord = [b[0] - a[0], b[1] - a[1]];
		const ta = onEdge(before, a) ? chord : [(b[0] - before[0]) / 2, (b[1] - before[1]) / 2];
		const tb = onEdge(b, after) ? chord : [(after[0] - a[0]) / 2, (after[1] - a[1]) / 2];
		const c1 = clamp([a[0] + ta[0] / 3, a[1] + ta[1] / 3]);
		const c2 = clamp([b[0] - tb[0] / 3, b[1] - tb[1] / 3]);
		d += `C${at(c1)} ${at(c2)} ${at(b)}`;
	}
	return `${d}Z`;
}

/** OKLab mix that returns exactly `a` at t = 0. */
const mixLab = (a: Oklab, b: Oklab, t: number): Oklab => ({
	L: lerp(a.L, b.L, t),
	a: lerp(a.a, b.a, t),
	b: lerp(a.b, b.b, t)
});

const hex = (lab: Oklab) => `#${oklabToHex(gamutMap(lab))}`;

/** A gradient along `u` in canvas pixels, with an ID taken from its content. */
function gradient(from: Point, to: Point, stops: string): { id: string; def: string } {
	const attrs = { gradientUnits: 'userSpaceOnUse', x1: from[0], y1: from[1], x2: to[0], y2: to[1] };
	const id = `r${hashSeed(el('linearGradient', attrs, stops)).toString(16)}`;
	return { id, def: el('linearGradient', { id, ...attrs }, stops) };
}

/** Soft ribbons of silk that sweep and twist across the canvas, with a graded sheen (catalog #61). */
const ribbons: PatternModule = {
	id: 'ribbons',
	name: 'Ribbons',
	category: 'lines-flow',
	params: { count: COUNT, thickness: THICKNESS, twist: TWIST },
	colorCount: (params) => Math.min(COLORS, Number(params.count)),
	generate({ width, height, params, rng, background, colors }) {
		const shape = layout(width, height, params, rng);
		const [cos, sin] = [Math.cos(shape.angle), Math.sin(shape.angle)];
		const at = ([u, v]: Point): Point => [
			width / 2 + u * cos - v * sin,
			height / 2 + u * sin + v * cos
		];
		const bg = hexToOklab(background.slice(1));
		const shadowColor = hex({ L: bg.L * SHADOW_L, a: bg.a, b: bg.b });
		const tones = colors.map((c) => {
			const lab = hexToOklab(c.slice(1));
			return {
				base: lab,
				light: mixLab(lab, { L: 1, a: 0, b: 0 }, LIGHT_MIX),
				dark: { L: lab.L * DARK_L, a: lab.a * 0.85, b: lab.b * 0.85 }
			};
		});
		const unit = Math.min(width, height);

		let defs = '';
		let body = el('rect', { width, height, fill: background });
		for (const ribbon of shape.ribbons) {
			const tone = tones[ribbon.band % colors.length];
			const top = edge(ribbon.samples, at, 1);
			const bottom = edge(ribbon.samples, at, -1);
			const outline = [...top, ...bottom.reverse()];
			const d = smoothPath(outline, width, height);
			if (d === '') continue;

			// Stops only over the stretch of the ribbon on the canvas.
			const r = ribbon.width;
			const inside = ribbon.samples.filter((s) => {
				const [x, y] = at([s.u, s.v]);
				return x > -r && x < width + r && y > -r && y < height + r;
			});
			const u0 = inside.length ? inside[0].u : -shape.reach;
			const u1 = inside.length ? inside[inside.length - 1].u : shape.reach;
			const n = Math.max(2, Math.ceil(((u1 - u0) / unit) * STOPS));
			const shade = (u: number) => {
				// Linear interpolation between the two samples around u.
				const s = ribbon.samples;
				const f = (u - s[0].u) / (s[1].u - s[0].u);
				const i = Math.min(s.length - 2, Math.max(0, Math.floor(f)));
				const t = Math.min(1, Math.max(0, f - i));
				const [a, b] = [s[i], s[i + 1]];
				return {
					light: lerp(a.light, b.light, t),
					gloss: lerp(a.gloss, b.gloss, t),
					back: t < 0.5 ? a.back : b.back
				};
			};
			let bodyStops = '';
			let glossStops = '';
			for (let i = 0; i <= n; i++) {
				const u = lerp(u0, u1, i / n);
				const { light, gloss, back } = shade(u);
				let lab = mixLab(tone.base, tone.dark, (SHADE * (1 - light)) / 2 + (back ? BACK : 0));
				lab = mixLab(lab, tone.light, GLOSS * gloss);
				const offset = `${num((i / n) * 100)}%`;
				bodyStops += el('stop', { offset, 'stop-color': hex(lab) });
				glossStops += el('stop', {
					offset,
					'stop-color': hex(tone.light),
					'stop-opacity': num(STREAK_OPACITY * gloss)
				});
			}
			const from = at([u0, 0]);
			const to = at([u1, 0]);
			const fill = gradient(from, to, bodyStops);
			const sheen = gradient(from, to, glossStops);
			defs += fill.def + sheen.def;

			// The shadow falls down the screen, whatever the ribbons' direction.
			const drop = SHADOW * ribbon.width;
			const shadow = smoothPath(
				outline.map(([x, y]) => [x + drop * 0.4, y + drop] as Point),
				width,
				height
			);
			if (shadow) {
				body += el('path', { d: shadow, fill: shadowColor, 'fill-opacity': SHADOW_OPACITY });
			}
			body += el('path', { d, fill: `url(#${fill.id})` });
			for (let k = 0; k < STREAK_LAYERS; k++) {
				const spread = STREAK_HALF * (1 - k / STREAK_LAYERS);
				const streak = [
					...edge(ribbon.samples, at, STREAK_AT - spread),
					...edge(ribbon.samples, at, STREAK_AT + spread).reverse()
				];
				const sd = smoothPath(streak, width, height);
				if (sd) body += el('path', { d: sd, fill: `url(#${sheen.id})` });
			}
		}
		return el('defs', {}, defs) + body;
	}
};

export default ribbons;
