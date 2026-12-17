import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 6, step: 1, default: 4 };
const ANGLE: NumberParamDef = { type: 'number', min: -36, max: 36, step: 2, default: 0 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 0.18, step: 0.01, default: 0.03 };

const COLORS = 5;
const PHI = (1 + Math.sqrt(5)) / 2;

type Point = readonly [number, number];
/** Robinson triangle: type 0 = golden triangle (apex 36°), 1 = golden gnomon (apex 108°). A is the apex. */
type Triangle = readonly [type: 0 | 1, a: Point, b: Point, c: Point];

const lerpPoint = (a: Point, b: Point, t: number): Point => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t
];

/**
 * One deflation step: every triangle splits into smaller copies of the same
 * two shapes, scaled by 1/φ. Repeating it grows the aperiodic Penrose
 * tiling — the two shapes never settle into a repeating grid.
 */
function subdivide(triangles: Triangle[]): Triangle[] {
	const out: Triangle[] = [];
	for (const [type, a, b, c] of triangles) {
		if (type === 0) {
			const p = lerpPoint(a, b, 1 / PHI);
			out.push([0, c, p, b], [1, p, c, a]);
		} else {
			const q = lerpPoint(b, a, 1 / PHI);
			const r = lerpPoint(b, c, 1 / PHI);
			out.push([1, r, c, a], [1, q, r, b], [0, r, q, a]);
		}
	}
	return out;
}

/** Two tile shapes closing into an aperiodic Penrose field. */
const penrose: PatternModule = {
	id: 'penrose',
	name: 'Penrose',
	category: 'tiles-textiles',
	params: { layers: LAYERS, angle: ANGLE, thickness: THICKNESS },
	// Garis grout lebih tebal di thumbnail supaya ubinnya terbaca kecil.
	thumbParams: { layers: 4, thickness: 0.06 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		// Seed: rotation, mirror, palette shift, and where the wheel's centre sits.
		const rotation = (rng() * 72 + Number(params.angle)) * (Math.PI / 180);
		const direction = rng() < 0.5 ? 1 : -1;
		const colorShift = Math.floor(rng() * COLORS);
		const cx = width * (0.38 + rng() * 0.24);
		const cy = height * (0.38 + rng() * 0.24);
		// Radius reaches the farthest corner, so the tiling covers the whole
		// canvas in portrait and landscape alike.
		const radius = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
		const grout = (Number(params.thickness) * radius) / PHI ** layers;

		// "Sun" wheel: ten golden triangles around the centre, mirrored in
		// alternating pairs so the deflation matches edge to edge.
		let triangles: Triangle[] = [];
		for (let i = 0; i < 10; i++) {
			const bAngle = rotation + (direction * i * Math.PI) / 5;
			const cAngle = rotation + (direction * (i + 1) * Math.PI) / 5;
			const b: Point = [Math.cos(bAngle), Math.sin(bAngle)];
			const c: Point = [Math.cos(cAngle), Math.sin(cAngle)];
			triangles.push(i % 2 === 0 ? [0, [0, 0], c, b] : [0, [0, 0], b, c]);
		}
		for (let i = 0; i < layers; i++) triangles = subdivide(triangles);

		let out = el('rect', { width, height, fill: background });
		for (const [type, a, b, c] of triangles) {
			const points = [a, b, c].map(([x, y]): Point => [cx + x * radius, cy + y * radius]);
			const xs = points.map(([x]) => x);
			const ys = points.map(([, y]) => y);
			if (
				Math.max(...xs) < -grout ||
				Math.min(...xs) > width + grout ||
				Math.max(...ys) < -grout ||
				Math.min(...ys) > height + grout
			)
				continue;
			// Warna mengikuti arah hadap ubin (kelipatan 36°) dan bentuknya,
			// jadi ubin searah berbagi warna dan pasangan layang/panah terbaca,
			// bukan confetti acak.
			const facing = Math.atan2((b[1] + c[1]) / 2 - a[1], (b[0] + c[0]) / 2 - a[0]);
			const sector = Math.round((direction * (facing - rotation)) / (Math.PI / 5));
			const color = colors[(((sector + type * 2 + colorShift) % COLORS) + COLORS) % COLORS];
			out += el('polygon', {
				points: points.map(([x, y]) => `${num(x)},${num(y)}`).join(' '),
				fill: color,
				stroke: background,
				'stroke-width': grout,
				'stroke-linejoin': 'round'
			});
		}
		return out;
	}
};

export default penrose;
