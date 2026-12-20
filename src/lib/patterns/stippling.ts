import { createNoise2D, fbm2D } from '../engine/noise';
import { mulberry32 } from '../engine/prng';
import { el } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const TYPE: ChoiceParamDef = { type: 'choice', options: ['orbs', 'clouds'], default: 'orbs' };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SIZE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Dot spacing in the darkest tone at density 0 and 1, as a share of the shorter side. */
const SPACING_LO = 0.014;
const SPACING_HI = 0.006;
/** Dot radius at size 0 and 1, as a share of the darkest spacing: from airy specks to nearly solid shadows. */
const RADIUS_LO = 0.28;
const RADIUS_HI = 0.52;
/** Smallest dot radius in pixels, so small screens and strips keep visible dots. */
const MIN_RADIUS = 0.6;
/** Dots grow by up to this share in the darkest tones, as a pen pressed harder. */
const PRESS = 0.3;
/** Tones below this are bare paper: the highlights. */
const PAPER = 0.035;
/** Candidate pitch as a share of the darkest spacing: finer packs the dots more evenly. */
const CANDIDATE = 0.6;
/** Most candidate points on one canvas, which bounds render time and file size: phones reach it only at the top density (DEV-04). */
const MAX_CANDIDATES = 180000;
/** Aspect ratio past which the candidate cap shrinks in proportion: Custom strips get coarser dots. */
const STRIP = 3;
/** Noise frequency of the tone and ink fields, per shorter side, lowest and highest the seed can pick. */
const FREQ_MIN = 0.6;
const FREQ_MAX = 1.4;
/** Octaves of the fractal noise: soft shapes with some grain. */
const OCTAVES = 3;
/** Strongest straight ramp under the clouds field, per shorter side. */
const RAMP_MAX = 1.2;
/** Coarse samples per side used to even out the fields into ranks from 0 to 1. */
const SAMPLES = 24;
/** Clouds: ranks below this are paper, above SOLID full tone. */
const CLOUD_PAPER = 0.15;
const CLOUD_SOLID = 0.9;
/** Orbs: ground ranks below this are bare paper, so the ground has open areas, not an even grey. */
const GROUND_FROM = 0.25;
/** Orbs: tone of the darkest ground, light enough that the orbs stand out. */
const GROUND_HI = 0.16;
/** Orbs: tone of the shadow each orb casts on the ground. */
const SHADOW = 0.4;
/** Orbs: offset of the cast shadow away from the light, and its soft rim, as shares of the orb radius. */
const SHADOW_OFFSET = 0.3;
const SHADOW_SOFT = 0.35;
/** Orbs: tone on the lit pole and on the dark limb. */
const ORB_LIT = 0.07;
const ORB_DARK = 1;
/** Orbs: the power on the unlit share: above 1 keeps the face light and darkens fast towards the terminator. */
const SHADE_POWER = 2;
/** Orbs: light comes from this height above the picture plane, as the z of a unit vector. */
const LIGHT_Z = 0.5;
/** Orbs: a ring of paper this wide around each orb, as a share of its radius, sets it off. */
const HALO = 0.06;
/** Orbs per square of the shorter side, lowest and highest the seed can pick. */
const ORBS_MIN = 0.6;
const ORBS_MAX = 1.2;
/** Most orbs on one canvas: the seed slots, so strips stay bounded. */
const MAX_ORBS = 12;
/** Orb radius range, as a share of the shorter side. */
const ORB_R_MIN = 0.18;
const ORB_R_MAX = 0.45;
/** Shortest distance from an orb centre to an edge, as a share of its radius. */
const INSET = 0.5;
/** Tries per orb to find the spot with the least overlap. */
const TRIES = 16;
/** Ink mixing: how far a dot's color may stray from its spot's ink, in bands. Pointillist mixing at band borders. */
const MIX = 0.9;
/** Share of an orb's ink that comes from its own hue rather than the ground's ink field. */
const ORB_INK = 0.85;

/** One dot; `band` indexes the pattern colors. */
export interface Dot {
	x: number;
	y: number;
	r: number;
	band: number;
}

/** One orb of the orbs type: centre, radius and its own ink in [0, 1). */
export interface Orb {
	x: number;
	y: number;
	r: number;
	ink: number;
}

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** One smooth field: fractal noise of `freq` features per unit plus a straight ramp. */
interface Field {
	noise: (x: number, y: number) => number;
	freq: number;
	dx: number;
	dy: number;
}

/** Four seed draws: noise table, frequency, ramp direction and ramp strength. */
function drawField(rng: () => number): Field {
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const freq = lerp(FREQ_MIN, FREQ_MAX, rng());
	const angle = 2 * Math.PI * rng();
	const ramp = RAMP_MAX * rng();
	return { noise, freq, dx: ramp * Math.cos(angle), dy: ramp * Math.sin(angle) };
}

/** The field as an even rank from 0 to 1, so every seed spreads over the whole range. */
function ranked(field: Field, width: number, height: number): (x: number, y: number) => number {
	const unit = Math.min(width, height);
	const value = (x: number, y: number) => {
		const u = x / unit;
		const v = y / unit;
		return (
			fbm2D(field.noise, u * field.freq, v * field.freq, OCTAVES) + u * field.dx + v * field.dy
		);
	};
	const sorted: number[] = [];
	for (let i = 0; i < SAMPLES; i++) {
		for (let j = 0; j < SAMPLES; j++) {
			sorted.push(value(((i + 0.5) / SAMPLES) * width, ((j + 0.5) / SAMPLES) * height));
		}
	}
	sorted.sort((a, b) => a - b);
	const last = sorted.length - 1;
	return (x, y) => {
		const f = value(x, y);
		if (f <= sorted[0]) return 0;
		if (f >= sorted[last]) return 1;
		let lo = 0;
		let hi = last;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (sorted[mid] <= f) lo = mid;
			else hi = mid;
		}
		return (lo + (f - sorted[lo]) / (sorted[hi] - sorted[lo] || 1)) / last;
	};
}

/** Orbs placed one by one, each at its first free spot, or the least overlapping of TRIES. */
function placeOrbs(width: number, height: number, count: number, slots: number[]): Orb[] {
	const unit = Math.min(width, height);
	const orbs: Orb[] = [];
	for (let i = 0; i < count; i++) {
		const next = mulberry32(slots[i]);
		const r = unit * lerp(ORB_R_MIN, ORB_R_MAX, next() ** 1.5);
		const ink = next();
		let best: Orb = { x: 0, y: 0, r, ink };
		let bestRoom = -Infinity;
		for (let t = 0; t < TRIES; t++) {
			// Centres stay INSET radii from the edges where the canvas allows, so orbs are not lost off-screen.
			const mx = Math.min(width / 2, INSET * r);
			const my = Math.min(height / 2, INSET * r);
			const x = mx + (width - 2 * mx) * next();
			const y = my + (height - 2 * my) * next();
			let room = Infinity;
			for (const o of orbs) room = Math.min(room, Math.hypot(x - o.x, y - o.y) - o.r - r);
			if (room > bestRoom) {
				bestRoom = room;
				best = { x, y, r, ink };
			}
			// The first free spot wins, so orbs do not all flee to the edges.
			if (room >= 0) break;
		}
		orbs.push(best);
	}
	return orbs;
}

/**
 * Geometry of the dots. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Dot[] {
	// Seed: exactly 13 + MAX_ORBS draws, in this order, before anything the params touch.
	const toneField = drawField(rng);
	const inkField = drawField(rng);
	const lightAngle = 2 * Math.PI * rng();
	const orbsDraw = rng();
	const dotStream = (rng() * 2 ** 32) >>> 0;
	const slots = Array.from({ length: MAX_ORBS }, () => (rng() * 2 ** 32) >>> 0);

	const unit = Math.min(width, height);
	const tone = ranked(toneField, width, height);
	const ink = ranked(inkField, width, height);

	// The tone (0 paper to 1 darkest) at a canvas point, and the ink of the orb there or -1. The ink
	// field itself is read only for kept dots, which keeps the sampling cheap.
	let sample: (x: number, y: number) => [number, number];
	if (params.type === 'orbs') {
		const perUnit = lerp(ORBS_MIN, ORBS_MAX, orbsDraw);
		const count = Math.max(
			1,
			Math.min(MAX_ORBS, Math.round((perUnit * width * height) / unit ** 2))
		);
		const orbs = placeOrbs(width, height, count, slots);
		const lz = LIGHT_Z;
		const lxy = Math.sqrt(1 - lz * lz);
		const lx = lxy * Math.cos(lightAngle);
		const ly = lxy * Math.sin(lightAngle);
		// Cast shadows fall away from the light.
		const ux = SHADOW_OFFSET * Math.cos(lightAngle);
		const uy = SHADOW_OFFSET * Math.sin(lightAngle);
		sample = (x, y) => {
			// The last orb is in front.
			for (let i = orbs.length - 1; i >= 0; i--) {
				const o = orbs[i];
				const dx = (x - o.x) / o.r;
				const dy = (y - o.y) / o.r;
				const d2 = dx * dx + dy * dy;
				if (d2 > (1 + HALO) ** 2) continue;
				if (d2 > 1) return [0, -1];
				const lit = Math.max(0, dx * lx + dy * ly + Math.sqrt(1 - d2) * lz);
				const shade = lerp(ORB_LIT, ORB_DARK, (1 - lit) ** SHADE_POWER);
				return [shade, o.ink];
			}
			let t = GROUND_HI * smooth(clamp01((tone(x, y) - GROUND_FROM) / (1 - GROUND_FROM)));
			for (const o of orbs) {
				const d = Math.hypot(x - o.x + ux * o.r, y - o.y + uy * o.r) / o.r;
				t = Math.max(t, SHADOW * smooth(clamp01((1 + SHADOW_SOFT / 2 - d) / SHADOW_SOFT)));
			}
			return [t, -1];
		};
	} else {
		sample = (x, y) => [
			smooth(clamp01((tone(x, y) - CLOUD_PAPER) / (CLOUD_SOLID - CLOUD_PAPER))),
			-1
		];
	}

	// Strips longer than STRIP:1 get a smaller share of the candidates, so they stay fast.
	const aspect = Math.max(width, height) / unit;
	const maxCandidates = MAX_CANDIDATES * Math.min(1, STRIP / aspect);
	// Darkest spacing follows the shorter side, so wider screens show more dots, not bigger ones.
	const spacing = Math.max(
		unit * lerp(SPACING_LO, SPACING_HI, Number(params.density)),
		Math.sqrt((width * height) / maxCandidates) / CANDIDATE
	);
	const radius = Math.max(MIN_RADIUS, spacing * lerp(RADIUS_LO, RADIUS_HI, Number(params.size)));
	const rOuter = radius * (1 + PRESS);

	// Candidates on a jittered grid, visited in random order; each is kept when no kept dot lies
	// within the spacing its tone asks for (variable-density Poisson-disc sampling): even dots,
	// crowded where dark, sparse where light, as a stippling pen leaves them.
	const next = mulberry32(dotStream);
	const pitch = spacing * CANDIDATE;
	const cols = Math.max(1, Math.floor((width - 2 * rOuter) / pitch));
	const rows = Math.max(1, Math.floor((height - 2 * rOuter) / pitch));
	const n = cols * rows;
	const order = new Uint32Array(n);
	for (let i = 0; i < n; i++) order[i] = i;
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(next() * (i + 1));
		const t = order[i];
		order[i] = order[j];
		order[j] = t;
	}
	const spanX = width - 2 * rOuter;
	const spanY = height - 2 * rOuter;
	const gw = Math.ceil(width / spacing) + 1;
	const gh = Math.ceil(height / spacing) + 1;
	const grid: number[][] = Array.from({ length: gw * gh }, () => []);
	const kept: { x: number; y: number }[] = [];
	const dots: Dot[] = [];
	for (let k = 0; k < n; k++) {
		const c = order[k] % cols;
		const rr = Math.floor(order[k] / cols);
		const jx = next();
		const jy = next();
		const pick = next();
		const x = rOuter + ((c + jx) / cols) * spanX;
		const y = rOuter + ((rr + jy) / rows) * spanY;
		const [t, orbInk] = sample(x, y);
		if (t < PAPER) continue;
		const s = spacing / Math.sqrt(t);
		const gx = Math.floor(x / spacing);
		const gy = Math.floor(y / spacing);
		const reach = Math.ceil(s / spacing);
		let free = true;
		for (let yy = Math.max(0, gy - reach); free && yy <= Math.min(gh - 1, gy + reach); yy++) {
			for (let xx = Math.max(0, gx - reach); xx <= Math.min(gw - 1, gx + reach); xx++) {
				for (const q of grid[yy * gw + xx]) {
					const o = kept[q];
					if ((o.x - x) ** 2 + (o.y - y) ** 2 < s * s) {
						free = false;
						break;
					}
				}
				if (!free) break;
			}
		}
		if (!free) continue;
		grid[gy * gw + gx].push(kept.length);
		kept.push({ x, y });
		const v = orbInk < 0 ? ink(x, y) : lerp(ink(x, y), orbInk, ORB_INK);
		const band = Math.min(
			COLORS - 1,
			Math.max(0, Math.floor((v + (MIX * (pick - 0.5)) / COLORS) * COLORS))
		);
		// One decimal is finer than any screen shows and keeps the file small.
		dots.push({
			x: Math.round(x * 10) / 10,
			y: Math.round(y * 10) / 10,
			r: Math.round(radius * (1 + PRESS * t) * 10) / 10,
			band
		});
	}
	return dots;
}

/** Dots of varying density that build light and shade, in the pointillist manner (catalog #56). */
const stippling: PatternModule = {
	id: 'stippling',
	name: 'Stippling',
	category: 'retro-digital',
	params: { type: TYPE, density: DENSITY, size: SIZE },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const bodies: string[] = colors.map(() => '');
		for (const { x, y, r, band } of layout(width, height, params, rng)) {
			bodies[band] += el('circle', { cx: x, cy: y, r });
		}
		let out = el('rect', { width, height, fill: background });
		// One group per ink keeps the fill out of every dot.
		bodies.forEach((body, band) => {
			if (body !== '') out += el('g', { fill: colors[band] }, body);
		});
		return out;
	}
};

export default stippling;
