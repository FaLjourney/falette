import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 6, max: 20, step: 1, default: 10 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const POINTS = 96;
const HARMONICS = [0.55, 0.3, 0.18, 0.1];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Nested irregular bands like a sliced agate stone, filling the frame. */
const agate: PatternModule = {
	id: 'agate',
	name: 'Agate',
	category: 'organic',
	params: { layers: LAYERS, curve: CURVE, focus: FOCUS },
	// Pita lebih sedikit di thumbnail supaya lapisannya terbaca kecil.
	thumbParams: { layers: 7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const curve = Number(params.curve);
		// Seed: centre height, ellipse ratio, inward drift, colour start,
		// wobble harmonics, and the thickness of every band.
		const cx = width * Number(params.focus);
		const cy = height * (0.4 + rng() * 0.2);
		const sx = clamp(Math.sqrt(width / height), 0.7, 1.45) * (0.92 + rng() * 0.16);
		const sy = 1 / sx;
		const driftAngle = rng() * Math.PI * 2;
		const drift = Math.min(width, height) * (0.04 + rng() * 0.06);
		const colorOffset = Math.floor(rng() * COLORS);
		const phases = HARMONICS.map(() => rng() * Math.PI * 2);
		const phaseDrift = HARMONICS.map(() => (rng() - 0.5) * 0.12);
		const weights = Array.from({ length: layers }, () => 0.7 + rng() * 0.6);
		const totalWeight = weights.reduce((sum, w) => sum + w, 0);
		const amp = 0.03 + curve * 0.15;
		// Outermost band must cover every corner even where its wobble dips in.
		const corner = Math.max(
			Math.hypot(cx / sx, cy / sy),
			Math.hypot((width - cx) / sx, cy / sy),
			Math.hypot(cx / sx, (height - cy) / sy),
			Math.hypot((width - cx) / sx, (height - cy) / sy)
		);
		const outer = (corner / (1 - amp * 1.35)) * 1.02;
		const ampSum = HARMONICS.reduce((sum, a) => sum + a, 0);

		let out = el('rect', { width, height, fill: background });
		let used = 0;
		for (let layer = 0; layer < layers; layer++) {
			const t = layers === 1 ? 0 : layer / (layers - 1);
			const radius = outer * (1 - used / totalWeight);
			used += weights[layer];
			// Inner bands wobble a little more and drift off-centre, like real
			// agate, but both change smoothly so bands never cross each other.
			const layerAmp = amp * (0.85 + 0.45 * t);
			const centerX = cx + Math.cos(driftAngle) * drift * t * t;
			const centerY = cy + Math.sin(driftAngle) * drift * t * t;
			const points: [number, number][] = [];
			for (let i = 0; i < POINTS; i++) {
				const angle = (i / POINTS) * Math.PI * 2;
				let wobble = 0;
				for (let k = 0; k < HARMONICS.length; k++) {
					wobble += HARMONICS[k] * Math.sin((k + 2) * angle + phases[k] + phaseDrift[k] * layer);
				}
				const r = radius * (1 + (layerAmp * wobble) / ampSum);
				points.push([centerX + Math.cos(angle) * r * sx, centerY + Math.sin(angle) * r * sy]);
			}
			// Closed Catmull-Rom spline as cubic segments, so bands stay smooth.
			let d = `M${num(points[0][0])} ${num(points[0][1])}`;
			for (let i = 0; i < POINTS; i++) {
				const p0 = points[(i - 1 + POINTS) % POINTS];
				const p1 = points[i];
				const p2 = points[(i + 1) % POINTS];
				const p3 = points[(i + 2) % POINTS];
				const c1x = p1[0] + (p2[0] - p0[0]) / 6;
				const c1y = p1[1] + (p2[1] - p0[1]) / 6;
				const c2x = p2[0] - (p3[0] - p1[0]) / 6;
				const c2y = p2[1] - (p3[1] - p1[1]) / 6;
				d += `C${num(c1x)} ${num(c1y)} ${num(c2x)} ${num(c2y)} ${num(p2[0])} ${num(p2[1])}`;
			}
			out += el('path', { d: `${d}Z`, fill: colors[(layer + colorOffset) % COLORS] });
		}
		return out;
	}
};

export default agate;
