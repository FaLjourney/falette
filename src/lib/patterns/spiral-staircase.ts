import { gamutMap, hexToOklab, mixOklch, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 4, step: 1, default: 2 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 0.9, step: 0.05, default: 0.72 };
const ANGLE: NumberParamDef = { type: 'number', min: 15, max: 36, step: 3, default: 24 };

const COLORS = 5;
/** Treads overlap the next riser by this share of their pitch, like real treads. */
const OVERLAP = 1.06;
/**
 * How far each full turn steps in from the one below it (share of R). Large
 * enough that every turn stays visible as its own ring instead of being
 * covered by the turn above; capped so the top turn keeps a usable radius
 * however many layers are stacked.
 */
const MAX_TURN_INSET = 0.21;
const TOTAL_INSET = 0.46;
/** Radius of the open well the treads wind around (share of R). */
const WELL = 0.19;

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

/** Open arc path at one radius, following the winding direction. */
function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
	const px = (a: number) => num(cx + r * Math.cos(a));
	const py = (a: number) => num(cy + r * Math.sin(a));
	return `M${px(a0)} ${py(a0)}A${num(r)} ${num(r)} 0 0 ${a1 > a0 ? 1 : 0} ${px(a1)} ${py(a1)}`;
}

/** Spiral staircase from above: wedge treads winding around an open well. */
const spiralStaircase: PatternModule = {
	id: 'spiral-staircase',
	name: 'Spiral Staircase',
	category: 'geometry',
	params: { layers: LAYERS, size: SIZE, angle: ANGLE },
	// Tiga putaran di thumbnail supaya cincin tiap putaran terbaca kecil.
	thumbParams: { layers: 3, size: 0.88, angle: 30 },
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
		const grout = Math.max(1.1, unit * 0.0032);
		const inset = layers > 1 ? Math.min(MAX_TURN_INSET, TOTAL_INSET / (layers - 1)) : 0;
		const rIn = radius * WELL;

		// Warna per anak tangga: interpolasi OKLCH menyusuri palet seiring
		// tangga naik, bukan lima blok; terang ikut naik dan berselang-seling
		// tipis supaya tiap anak tangga terpisah dari tetangganya.
		const labs = colors.map((_, k) => hexToOklab(colors[(k + colorOffset) % COLORS].slice(1)));
		const colorAt = (t: number, lift: number) => {
			const pos = t * (COLORS - 1);
			const i = Math.min(COLORS - 2, Math.floor(pos));
			const lab = mixOklch(labs[i], labs[i + 1], pos - i);
			lab.L = Math.min(1, Math.max(0, lab.L + lift));
			return `#${oklabToHex(gamutMap(lab))}`;
		};

		let out = el('rect', { width, height, fill: background });
		// Lantai di bawah tangga: cakram lembut tempat bayangan jatuh.
		out += el('circle', {
			cx,
			cy,
			r: radius * 1.06,
			fill: colors[colorOffset],
			'fill-opacity': 0.12
		});
		// Bordes masuk: pijakan lebar sebelum anak tangga pertama.
		out += el('path', {
			d: sector(cx, cy, rIn, radius * 1.01, start - pitch * 0.85, start + pitch * 0.2),
			fill: colorAt(0, -0.1),
			stroke: background,
			'stroke-width': grout,
			'stroke-linejoin': 'round'
		});

		for (let i = 0; i < total; i++) {
			const t = total === 1 ? 0 : i / (total - 1);
			const turn = i / stepsPerTurn;
			// Tepi luar menyusut terus seiring naik: putaran di atas duduk
			// jauh di dalam putaran di bawahnya, jadi cincin bawah tetap
			// terlihat dan tepi luarnya terbaca sebagai spiral.
			const rOut = radius * (1 - inset * turn);
			const a0 = start + i * pitch;
			const a1 = a0 + pitch * OVERLAP;
			const lift = lerp(-0.075, 0.075, t) + (i % 2 === 0 ? -0.012 : 0.012);
			// Bayangan bertingkat: makin tinggi anak tangga, makin jauh dan
			// makin pekat bayangannya jatuh ke cincin putaran di bawahnya.
			const shadow = radius * lerp(0.01, 0.05, t);
			out += el('path', {
				d: sector(cx + shadow, cy + shadow, rIn, rOut, a0, a1),
				fill: '#000000',
				'fill-opacity': lerp(0.08, 0.22, t)
			});
			out += el('path', {
				d: sector(cx, cy, rIn, rOut, a0, a1),
				fill: colorAt(t, lift),
				stroke: background,
				'stroke-width': grout,
				'stroke-linejoin': 'round'
			});
			// Riser: muka tegak di ujung atas tiap anak tangga, strip gelap
			// tepat sebelum pijakan berikutnya yang lebih tinggi.
			out += el('path', {
				d: sector(cx, cy, rIn, rOut, a0 + pitch * 0.8, a0 + pitch),
				fill: '#000000',
				'fill-opacity': 0.17
			});
			// Bibir luar tiap putaran ditegaskan terhadap cincin di bawahnya.
			out += el('path', {
				d: arc(cx, cy, rOut, a0, a0 + pitch),
				fill: 'none',
				stroke: '#000000',
				'stroke-width': grout * 1.1,
				'stroke-opacity': 0.16
			});
			// Pegangan tangan mengikuti tepi luar, berputar masuk bersama
			// tangga, dengan tiang di sudut tiap anak tangga.
			const railR = rOut - radius * 0.04;
			out += el('path', {
				d: arc(cx, cy, railR, a0, a0 + pitch),
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(1.2, radius * 0.016),
				'stroke-linecap': 'round',
				'stroke-opacity': 0.45
			});
			out += el('circle', {
				cx: cx + railR * Math.cos(a0),
				cy: cy + railR * Math.sin(a0),
				r: Math.max(1.6, radius * 0.015),
				fill: background,
				'fill-opacity': 0.9
			});
		}

		// Sumur terbuka di tengah, dengan tiang poros tempat tangga berputar.
		out += el('circle', { cx, cy, r: rIn, fill: background });
		out += el('circle', {
			cx,
			cy,
			r: rIn,
			fill: colors[colorOffset],
			'fill-opacity': 0.16,
			stroke: background,
			'stroke-width': grout * 1.4
		});
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.05,
			fill: colorAt(1, 0),
			stroke: background,
			'stroke-width': grout
		});
		return out;
	}
};

export default spiralStaircase;
