import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 24, step: 1, default: 12 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.6, max: 1.8, step: 0.05, default: 1.15 };

const COLORS = 5;
const POINTS = 64;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Concentric growth rings around a knot, wobbled by seeded noise like wood grain. */
const woodGrain: PatternModule = {
	id: 'wood-grain',
	name: 'Wood Grain',
	category: 'organic',
	params: { density: DENSITY, amplitude: AMPLITUDE, stretch: STRETCH },
	// Cincin lebih sedikit di thumbnail supaya seratnya terbaca, bukan garis rapat.
	thumbParams: { density: 7, amplitude: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rings = Number(params.density);
		const amplitude = Number(params.amplitude);
		const stretch = Number(params.stretch);
		// Seed: knot position, grain direction, wobble harmonics, colour offset.
		const cx = width * lerp(0.28, 0.72, rng());
		const cy = height * lerp(0.28, 0.72, rng());
		const rotation = rng() * Math.PI;
		const driftAngle = rng() * Math.PI * 2;
		const drift = Math.min(width, height) * lerp(0.04, 0.16, rng());
		const harmonics = [2, 3, 5].map((k) => ({
			k,
			amp: lerp(0.35, 1, rng()) / k,
			phase: rng() * Math.PI * 2,
			twist: lerp(-1.4, 1.4, rng())
		}));
		const colorOffset = Math.floor(rng() * COLORS);
		const cosR = Math.cos(rotation);
		const sinR = Math.sin(rotation);
		// Radius whose stretched, rotated ellipse still covers every corner,
		// with headroom for the wobble and the drifting centre.
		let maxR = 0;
		for (const [px, py] of [
			[0, 0],
			[width, 0],
			[0, height],
			[width, height]
		]) {
			const dx = px - cx;
			const dy = py - cy;
			const u = (dx * cosR + dy * sinR) / stretch;
			const v = -dx * sinR + dy * cosR;
			maxR = Math.max(maxR, Math.hypot(u, v));
		}
		const spacing = maxR / rings;
		const wobble = amplitude * spacing * 2.4;
		maxR += wobble * 1.1 + drift;
		let out = el('rect', { width, height, fill: background });
		// Outermost ring first; each smaller ring paints over the last, so the
		// bands between successive rings read as growth rings around the knot.
		for (let i = 0; i < rings; i++) {
			const r = (maxR * (rings - i)) / rings;
			const t = r / maxR;
			// The centre wanders as rings grow, so the grain is eccentric
			// like a real plank instead of a perfect target.
			const ox = cx + Math.cos(driftAngle) * drift * t;
			const oy = cy + Math.sin(driftAngle) * drift * t;
			const pts: [number, number][] = [];
			for (let j = 0; j < POINTS; j++) {
				const a = (j / POINTS) * Math.PI * 2;
				// One shared noise field for every ring (phase twisting slowly
				// with radius) keeps neighbouring rings following each other.
				let noise = 0;
				for (const h of harmonics) noise += h.amp * Math.sin(h.k * a + h.phase + h.twist * t);
				const rr = Math.max(0, r + noise * wobble);
				const u = Math.cos(a) * rr * stretch;
				const v = Math.sin(a) * rr;
				pts.push([ox + u * cosR - v * sinR, oy + u * sinR + v * cosR]);
			}
			// Closed Catmull-Rom spline through the samples, as cubic segments.
			let d = `M${num(pts[0][0])} ${num(pts[0][1])}`;
			for (let j = 0; j < POINTS; j++) {
				const p0 = pts[(j + POINTS - 1) % POINTS];
				const p1 = pts[j];
				const p2 = pts[(j + 1) % POINTS];
				const p3 = pts[(j + 2) % POINTS];
				const c1x = p1[0] + (p2[0] - p0[0]) / 6;
				const c1y = p1[1] + (p2[1] - p0[1]) / 6;
				const c2x = p2[0] - (p3[0] - p1[0]) / 6;
				const c2y = p2[1] - (p3[1] - p1[1]) / 6;
				d += `C${num(c1x)} ${num(c1y)} ${num(c2x)} ${num(c2y)} ${num(p2[0])} ${num(p2[1])}`;
			}
			out += el('path', { d: `${d}Z`, fill: colors[(i + colorOffset) % COLORS] });
		}
		return out;
	}
};

export default woodGrain;
