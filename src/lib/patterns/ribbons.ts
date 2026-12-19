import { polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
/** Nested translucent copies per ribbon; their overlap is the gradient. */
const COATS = 12;
const SAMPLES = 40;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Silk ribbons drifting across the canvas. Each ribbon is drawn as nested
 * translucent bands, widest first, so opacity builds toward the centre and
 * the edges melt into the background — a gradient with no gradient element.
 * Ribbons run along the long side, so portrait and landscape both flow.
 */
const ribbons: PatternModule = {
	id: 'ribbons',
	name: 'Ribbons',
	category: 'lines-flow',
	params: { layers: LAYERS, curve: CURVE, thickness: THICKNESS },
	// Pita lebih sedikit dan lebih lebar di thumbnail supaya gradasinya terbaca.
	thumbParams: { layers: 3, curve: 0.65, thickness: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const count = Number(params.layers);
		const curve = Number(params.curve);
		const thickness = Number(params.thickness);
		const portrait = height > width;
		const along = portrait ? height : width;
		const across = portrait ? width : height;
		const baseWidth = across * lerp(0.1, 0.32, thickness);
		const amplitude = across * curve * 0.17;
		// Seed: colour order first, then each ribbon's own drift below.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < count; i++) {
			// Seed: resting place, bend phase/frequency, end-to-end drift, and
			// where the silk twists narrow along its length.
			const centre = across * lerp(0.14, 0.86, count === 1 ? 0.5 : i / (count - 1));
			const home = centre + (rng() - 0.5) * across * 0.06;
			const phase = rng() * Math.PI * 2;
			const frequency = lerp(0.65, 1.35, rng());
			const drift = (rng() - 0.5) * across * 0.22;
			const twistPhase = rng() * Math.PI * 2;
			const twistFrequency = lerp(0.5, 1.1, rng());
			const ribbonWidth = baseWidth * lerp(0.85, 1.15, rng());
			const color = colors[(i + colorOffset) % COLORS];

			// Centreline and half-width at each sample, past both edges so the
			// ribbons bleed off-canvas instead of ending in view.
			const spine: { u: number; v: number; half: number }[] = [];
			for (let s = 0; s <= SAMPLES; s++) {
				const t = s / SAMPLES;
				const u = lerp(-0.08, 1.08, t) * along;
				const v =
					home + amplitude * Math.sin(phase + t * frequency * Math.PI * 2) + drift * (t - 0.5);
				const twist = 0.7 + 0.3 * Math.sin(twistPhase + t * twistFrequency * Math.PI * 2);
				spine.push({ u, v, half: (ribbonWidth * twist) / 2 });
			}
			const point = (u: number, v: number): Point => (portrait ? [v, u] : [u, v]);

			for (let coat = 0; coat < COATS; coat++) {
				const scale = 1 - (coat / COATS) * 0.92;
				const points: Point[] = [];
				for (let s = 0; s <= SAMPLES; s++) {
					const p = spine[s];
					points.push(point(p.u, p.v - p.half * scale));
				}
				for (let s = SAMPLES; s >= 0; s--) {
					const p = spine[s];
					points.push(point(p.u, p.v + p.half * scale));
				}
				// Cut exactly at the canvas edge; inside it the band is unchanged.
				out += polygonEl(points, width, height, { fill: color, opacity: 0.14 });
			}
		}
		return out;
	}
};

export default ribbons;
