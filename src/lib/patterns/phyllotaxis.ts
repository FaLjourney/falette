import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.4 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Dots spiralling at the golden angle, like sunflower seeds (catalog #33). */
const phyllotaxis: PatternModule = {
	id: 'phyllotaxis',
	name: 'Phyllotaxis',
	category: 'math',
	params: { density: DENSITY, size: SIZE, focus: FOCUS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rings = Number(params.density);
		const size = Number(params.size);
		const count = rings * rings * 3;
		// Seed: centre height, spin direction, and starting angle.
		const cy = height * lerp(0.36, 0.6, rng());
		const spin = rng() < 0.5 ? 1 : -1;
		const start = rng() * Math.PI * 2;
		const cx = width * Number(params.focus);
		const maxR = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
		const spacing = maxR / Math.sqrt(count);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < count; i++) {
			const r = spacing * Math.sqrt(i + 0.5);
			const angle = start + spin * i * GOLDEN;
			const x = cx + Math.cos(angle) * r;
			const y = cy + Math.sin(angle) * r;
			if (x < -spacing || x > width + spacing || y < -spacing || y > height + spacing) continue;
			const dot = Math.max(0.6, spacing * size * lerp(0.45, 1, r / maxR));
			// Warna mengikuti pita radius, bukan bergilir per titik, supaya
			// spiral sudut emas terbaca dan tidak terasa confetti.
			const band = Math.min(COLORS - 1, Math.floor((r / maxR) * COLORS));
			out += el('circle', { cx: x, cy: y, r: dot, fill: colors[band] });
		}
		return out;
	}
};

export default phyllotaxis;
