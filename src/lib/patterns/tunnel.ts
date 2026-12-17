import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 4, max: 24, step: 1, default: 12 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
// Bingkai terluar dilebihkan dari kanvas supaya lorong memenuhi tepi;
// bingkai terdalam tinggal ~3,5% ukurannya di titik lenyap.
const OVERSIZE = 0.62;
const END_SCALE = 0.035;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Frames shrinking toward one vanishing point, like looking down a tunnel. */
const tunnel: PatternModule = {
	id: 'tunnel',
	name: 'Tunnel',
	category: 'lines-flow',
	params: { layers: LAYERS, focus: FOCUS, curve: CURVE },
	// Bingkai lebih sedikit di thumbnail supaya pitanya terbaca kecil.
	thumbParams: { layers: 8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const curve = Number(params.curve);
		// Seed: tinggi titik lenyap, giliran warna awal, dan regangan bingkai.
		const vx = width * Number(params.focus);
		const vy = height * lerp(0.36, 0.62, rng());
		const colorOffset = Math.floor(rng() * COLORS);
		const stretch = lerp(0.92, 1.08, rng());
		const halfW = width * OVERSIZE * stretch;
		const halfH = (height * OVERSIZE) / stretch;
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < layers; i++) {
			const t = i / (layers - 1);
			// Skala eksponensial: pita menipis ke dalam seperti perspektif.
			const scale = Math.exp(lerp(0, Math.log(END_SCALE), t));
			// Pusat dan ukuran sama-sama menyusut terhadap titik lenyap,
			// jadi tiap bingkai bersarang rapi di dalam bingkai sebelumnya.
			const cx = vx + (width / 2 - vx) * scale;
			const cy = vy + (height / 2 - vy) * scale;
			const w = halfW * 2 * scale;
			const h = halfH * 2 * scale;
			const radius = curve * Math.min(w, h) * 0.5;
			out += el('rect', {
				x: cx - w / 2,
				y: cy - h / 2,
				width: w,
				height: h,
				rx: radius,
				ry: radius,
				fill: colors[(i + colorOffset) % COLORS]
			});
		}
		return out;
	}
};

export default tunnel;
