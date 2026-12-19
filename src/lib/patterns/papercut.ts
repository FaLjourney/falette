import { hexToOklab, oklabToHex } from '../engine/color';
import { createNoise2D, fbm2D } from '../engine/noise';
import { el, num } from '../engine/svg';
import type { NumberParamDef, Params, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 5 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SHADOW: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Floor of the back layer as a share of the height: it stays above it at every seed and param, so the paper always covers the bottom 30% (DEV-05). */
const FLOOR = 0.3;
/** Top of the back layer at height 0, as a share of the height. */
const LOW_TOP = 0.38;
/** Top of the back layer's shadow at height 1, as a share of the longer side: half the height on portrait and square screens, which keeps the top half free for the lock-screen clock. */
const CAP = 0.5;
/** ...and at most this share of the height, reached on screens 1.4:1 and wider. */
const CAP_HEIGHT = 0.7;
/** Half the bump height of the front layer, as a share of the shorter side. */
const AMP = 0.09;
/** Largest bump height of the front layer as a multiple of the average gap between layers. */
const CROSS = 0.9;
/** Smallest bumps of the back layer the seed can pick, as a share of the front one: calmer paper in the distance. */
const FADE_MIN = 0.5;
/** Largest bumps of the back layer the seed can pick, on the same scale. */
const FADE_MAX = 1;
/** Shortest bumps the seed can pick, in shorter sides (or widths / MAX_UNITS) per noise period. */
const WAVE_MIN = 0.35;
/** Longest bumps the seed can pick, on the same scale. */
const WAVE_MAX = 0.8;
/** Octaves of the edge noise: gentle bumps with a little irregularity. */
const OCTAVES = 3;
/** Strength of each octave of the edge noise relative to the one before. */
const GAIN = 0.4;
/** Distance between the noise rows of neighbouring slots, so layers bump independently. */
const ROW = 3.7;
/** Lowest middle line of the front layer the seed can pick, as a share of the back one. */
const FRONT_MIN = 0.15;
/** Highest middle line of the front layer the seed can pick, on the same scale. */
const FRONT_MAX = 0.4;
/** Strongest uneven spacing of the layers: they crowd towards the front above 0 and towards the back below 0. */
const TAPER = 0.5;
/** Clearance of the front layer's lowest point above the bottom edge, as a share of the shorter side. */
const BOTTOM = 0.02;
/** Distance between edge nodes, as a share of the shorter side: smooth enough for the finest octave. */
const NODE = 1 / 32;
/** Most shorter sides across the width: Custom strips wider than 10:1 (DEV-04 allows 24:1) get wider bumps instead of more, which keeps their file size within ENG-07. */
const MAX_UNITS = 10;
/** Reach of the shadow above each edge at shadow 1, as a share of the shorter side. */
const SHADOW_REACH = 0.05;
/** Most translucent copies that build each shadow: more copies, finer steps in the falloff, but a longer file. */
const SHADOW_STEPS = 24;
/** Average distance between shadow copies in pixels: short shadows get fewer copies, as finer steps would not show; wider steps band visibly on light layers. */
const SHADOW_GAP = 2;
/** Shade right at the edge at shadow 1, where all copies overlap; it follows the square root of shadow, so the shade deepens less than it spreads. */
const SHADOW_DARK = 0.33;
/** Spacing of the copies: above 1 they crowd near the edge, so the shadow fades fast, then long. */
const SHADOW_FALLOFF = 1.3;
/** Lightness of the shadow color as a share of the background's, keeping its hue: a deep tint, never a hard-coded black. */
const SHADE = 0.2;

/** An edge node: `x` across the canvas, `h` its height above the bottom edge, `slope` dh/dx. */
export interface Node {
	x: number;
	h: number;
	slope: number;
}

/**
 * One paper layer, painted back to front. `band` indexes the pattern colors; `nodes` run from the
 * left edge to the right edge, evenly spaced.
 */
export interface Layer {
	band: number;
	nodes: Node[];
}

/** Geometry of the papercut: the layers, back first, and the lift of each shadow copy. */
export interface Layout {
	layers: Layer[];
	shadow: number[];
}

/** Interpolation that returns exactly `a` at t = 0 and exactly `b` at t = 1. */
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Slope at a node between two chords (Fritsch-Butland): 0 at a peak or valley, otherwise the
 * harmonic mean, so the curve never rises above or dips below the nodes it joins.
 */
const limit = (a: number, b: number) => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

/**
 * Geometry of the papercut. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	const n = Number(params.layers);

	// Seed: exactly 5 draws, in this order, before anything the params touch. Each slot reads its
	// own row of the noise, so layers only adds layers between the back and the front one.
	const noise = createNoise2D((rng() * 2 ** 32) >>> 0);
	const wave = lerp(WAVE_MIN, WAVE_MAX, rng());
	const frontDraw = rng();
	const taper = TAPER * (2 * rng() - 1);
	const fade = lerp(FADE_MIN, FADE_MAX, rng());

	const unit = Math.min(width, height);
	const scale = Math.max(unit, width / MAX_UNITS);
	const cap = Math.min(CAP_HEIGHT * height, CAP * Math.max(width, height));
	// The back layer's shadow reaches its longest at shadow 1, so the top stays below the cap at
	// every shadow and the slider never moves the paper.
	const top = lerp(LOW_TOP * height, cap - SHADOW_REACH * unit, Number(params.height));
	// Bumps stay within CROSS layer gaps, so many layers overlap like paper instead of tangling.
	const frontAmp = Math.min(AMP * unit, (CROSS * top) / n);
	// The back layer's bumps stay between FLOOR and the top; the front one keeps BOTTOM clearance.
	const backAmp = Math.min(frontAmp * fade, (top - FLOOR * height) / 2);
	const backMid = top - backAmp;
	const frontMid = Math.max(
		frontAmp + BOTTOM * unit,
		lerp(FRONT_MIN, FRONT_MAX, frontDraw) * backMid
	);

	const count = Math.ceil(width / (NODE * scale));
	const step = width / count;
	const layers: Layer[] = [];
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1);
		const share = t + taper * t * (1 - t);
		const mid = lerp(backMid, frontMid, share);
		const amp = lerp(backAmp, frontAmp, share);
		const slot = i === 0 ? 0 : i === n - 1 ? 1 : i + 1;
		// One sample past each edge sets the end slopes; the rest are stretched to exactly
		// [-1, 1], so every layer uses its whole bump height and no seed breaks the bounds.
		const raw = Array.from({ length: count + 3 }, (_, j) =>
			fbm2D(noise, ((j - 1) * step) / (wave * scale), slot * ROW + 0.5, OCTAVES, GAIN)
		);
		const inside = raw.slice(1, count + 2);
		const lo = Math.min(...inside);
		const hi = Math.max(...inside);
		const h = raw.map((r) => mid + amp * (hi > lo ? (2 * (r - lo)) / (hi - lo) - 1 : 0));
		const nodes: Node[] = [];
		for (let j = 1; j <= count + 1; j++) {
			nodes.push({
				x: (j - 1) * step,
				h: h[j],
				slope: limit((h[j] - h[j - 1]) / step, (h[j + 1] - h[j]) / step)
			});
		}
		layers.push({ band: i, nodes });
	}

	// Shadow copies crowd near the edge (SHADOW_FALLOFF), so the shade fades softly upwards.
	const reach = SHADOW_REACH * unit * Number(params.shadow);
	const steps = Math.min(SHADOW_STEPS, Math.ceil(reach / SHADOW_GAP));
	const shadow = Array.from(
		{ length: steps },
		(_, k) => reach * ((k + 1) / steps) ** SHADOW_FALLOFF
	);
	return { layers, shadow };
}

/**
 * One layer as a closed path: along the edge from the left edge to the right edge as cubic pieces
 * with the node slopes, then along the bottom edge. The nodes are evenly spaced and each piece
 * meets the next with a matching slope, so S leaves out the mirrored first control point.
 */
function layerPath(nodes: Node[], height: number): string {
	const at = (x: number, h: number) => `${num(x)} ${num(height - h)}`;
	const third = (nodes[1].x - nodes[0].x) / 3;
	let d = `M0 ${num(height)}L${at(0, nodes[0].h)}`;
	for (let j = 1; j < nodes.length; j++) {
		const a = nodes[j - 1];
		const b = nodes[j];
		const c2 = at(b.x - third, b.h - b.slope * third);
		const c1 = at(a.x + third, a.h + a.slope * third);
		d += j === 1 ? `C${c1} ${c2} ${at(b.x, b.h)}` : `S${c2} ${at(b.x, b.h)}`;
	}
	return `${d}L${num(nodes[nodes.length - 1].x)} ${num(height)}Z`;
}

/**
 * Stacked layers of wavy paper rising from the bottom edge, each casting a soft shadow on the ones
 * behind it (catalog #64).
 */
const papercut: PatternModule = {
	id: 'papercut',
	name: 'Papercut',
	category: 'landscape',
	params: { layers: LAYERS, height: HEIGHT, shadow: SHADOW },
	colorCount: (params) => Number(params.layers),
	generate({ width, height, params, rng, background, colors }) {
		const { layers, shadow } = layout(width, height, params, rng);
		const ground = hexToOklab(background.slice(1));
		const { L, a, b } = ground;
		const shade = `#${oklabToHex({ L: L * SHADE, a: a * SHADE, b: b * SHADE })}`;
		// Each copy's opacity, so that all of them together give the shade at the edge.
		const dark = SHADOW_DARK * Math.sqrt(Number(params.shadow));
		const opacity = 1 - (1 - dark) ** (1 / Math.max(1, shadow.length));
		let out = el('rect', { width, height, fill: background });
		for (const { band, nodes } of layers) {
			const d = layerPath(nodes, height);
			// Copies of the layer lifted by each shift, painted before it: where more of them
			// overlap, nearer the edge, the shade is deeper. Lifted shapes stay inside the canvas.
			for (const lift of shadow) {
				const transform = `translate(0 ${num(-lift)})`;
				out += el('path', { d, transform, fill: shade, 'fill-opacity': opacity });
			}
			out += el('path', { d, fill: colors[band] });
		}
		return out;
	}
};

export default papercut;
