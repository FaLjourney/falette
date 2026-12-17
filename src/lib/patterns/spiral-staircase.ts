import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 4, step: 1, default: 2 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 0.9, step: 0.05, default: 0.72 };
const ANGLE: NumberParamDef = { type: 'number', min: 15, max: 36, step: 3, default: 24 };

const COLORS = 5;
/** Treads overlap the next riser by this share of their pitch, like real treads. */
const OVERLAP = 1.28;
/** Each full turn sits this much further inside the one below it (share of R). */
const TURN_INSET = 0.055;

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Annular sector path: outer arc, radial edge in, inner arc back, close. */
function sector(cx: number, cy: number, rIn: number, rOut: number, a0: number, a1: number): string {
	const px = (r: number, a: number) => num(cx + r * Math.cos(a));
	const py = (r: number, a: number) => num(cy + r * Math.sin(a));
	const sweep = a1 > a0 ? 1 : 0;
	return (
		`M${px(rOut, a0)} ${py(rOut, a0)}` +
		`A${num(rOut)} ${num(rOut)} 0 0 ${sweep} ${px(rOut, a1)} ${py(rOut, a1)}` +
		`L${px(rIn, a1)} ${py(rIn, a1)}` +
		`A${num(rIn)} ${num(rIn)} 0 0 ${1 - sweep} ${px(rIn, a0)} ${py(rIn, a0)}Z`
	);
}

/** Spiral staircase from above: wedge treads winding around a central column. */
const spiralStaircase: PatternModule = {
	id: 'spiral-staircase',
	name: 'Spiral Staircase',
	category: 'geometry',
	params: { layers: LAYERS, size: SIZE, angle: ANGLE },
	// Anak tangga lebih besar dan tangga lebih penuh supaya terbaca di thumbnail.
	thumbParams: { size: 0.85, angle: 30 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const unit = Math.min(width, height);
		const radius = (unit / 2) * Number(params.size);
		const cx = width / 2;
		const cy = height / 2;
		// Seed: winding direction, where the lowest tread starts, colour rotation.
		const dir = rng() < 0.5 ? 1 : -1;
		const start = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);

		const stepsPerTurn = Math.max(8, Math.round(360 / Number(params.angle)));
		const pitch = ((Math.PI * 2) / stepsPerTurn) * dir;
		const total = stepsPerTurn * layers;
		const grout = Math.max(0.75, unit * 0.0025);

		let out = el('rect', { width, height, fill: background });
		// Lantai di bawah tangga: cakram lembut tempat bayangan jatuh.
		out += el('circle', {
			cx,
			cy,
			r: radius * 1.04,
			fill: colors[colorOffset],
			'fill-opacity': 0.13
		});

		for (let i = 0; i < total; i++) {
			const t = total === 1 ? 0 : i / (total - 1);
			const turn = i / stepsPerTurn;
			const rOut = radius * (1 - TURN_INSET * turn);
			const rIn = radius * (0.21 - 0.022 * turn);
			const a0 = start + i * pitch;
			const a1 = a0 + pitch * OVERLAP;
			// Warna menaiki palet seiring anak tangga naik.
			const fill = colors[(Math.round(t * (COLORS - 1)) + colorOffset) % COLORS];
			// Bayangan bertingkat: makin tinggi anak tangga, makin jauh dan
			// makin pekat bayangannya jatuh ke anak tangga di bawahnya.
			const shadow = radius * lerp(0.012, 0.055, t);
			out += el('path', {
				d: sector(cx + shadow, cy + shadow, rIn, rOut, a0, a1),
				fill: '#000000',
				'fill-opacity': lerp(0.1, 0.24, t)
			});
			out += el('path', {
				d: sector(cx, cy, rIn, rOut, a0, a1),
				fill,
				stroke: background,
				'stroke-width': grout,
				'stroke-linejoin': 'round'
			});
			// Riser: strip gelap di tepi depan tiap anak tangga.
			out += el('path', {
				d: sector(cx, cy, rIn, rOut, a0, a0 + pitch * 0.24),
				fill: '#000000',
				'fill-opacity': 0.16
			});
			// Pegangan tangan mengikuti tepi luar, berputar masuk bersama tangga.
			const railR = rOut - radius * 0.05;
			out += el('path', {
				d:
					`M${num(cx + railR * Math.cos(a0))} ${num(cy + railR * Math.sin(a0))}` +
					`A${num(railR)} ${num(railR)} 0 0 ${dir > 0 ? 1 : 0} ` +
					`${num(cx + railR * Math.cos(a0 + pitch))} ${num(cy + railR * Math.sin(a0 + pitch))}`,
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(1, radius * 0.016),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.55
			});
		}

		// Kolom tengah tempat semua anak tangga berputar.
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.115,
			fill: colors[(COLORS - 1 + colorOffset) % COLORS],
			stroke: background,
			'stroke-width': grout
		});
		out += el('circle', { cx, cy, r: radius * 0.045, fill: background });
		return out;
	}
};

export default spiralStaircase;
