import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.35 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };

const COLORS = 5;
const SOURCES = 4;

/** Concentric ripples spreading from a few seeded points, meeting like raindrops. */
const ripple: PatternModule = {
	id: 'ripple',
	name: 'Ripple',
	category: 'lines-flow',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Cincin lebih sedikit dan garis lebih tebal supaya riaknya terbaca di thumbnail.
	thumbParams: { density: 6, thickness: 0.5, spread: 1.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rings = Number(params.density);
		const unit = Math.min(width, height);
		const spacing = unit * 0.105 * Number(params.spread);
		const stroke = unit * 0.02 * Number(params.thickness);

		// Seed: posisi tiap titik riak, dijaga berjauhan supaya riaknya
		// bertemu di tengah, bukan menumpuk di satu sudut.
		const sources: { x: number; y: number; phase: number; offset: number }[] = [];
		for (let s = 0; s < SOURCES; s++) {
			let best = { x: width / 2, y: height / 2 };
			let bestGap = -1;
			for (let attempt = 0; attempt < 12; attempt++) {
				const x = width * (0.15 + rng() * 0.7);
				const y = height * (0.12 + rng() * 0.76);
				const gap = sources.length
					? Math.min(...sources.map((o) => Math.hypot(x - o.x, y - o.y)))
					: Infinity;
				if (gap > bestGap) {
					best = { x, y };
					bestGap = gap;
				}
				if (gap > unit * 0.38) break;
			}
			// Seed: fase radius dan geseran warna tiap titik, supaya cincin
			// antar titik tidak sejajar persis saat bertemu.
			sources.push({ ...best, phase: rng() * 0.7, offset: Math.floor(rng() * COLORS) });
		}

		let out = el('rect', { width, height, fill: background });
		// Cincin luar dulu, cincin dalam terakhir, supaya pusat riak tetap
		// terbaca di titik temu. Makin luar makin pudar seperti riak asli.
		for (let ring = rings - 1; ring >= 0; ring--) {
			const opacity = Number((0.95 - 0.55 * (ring / rings)).toFixed(3));
			for (const source of sources) {
				out += el('circle', {
					cx: source.x,
					cy: source.y,
					r: spacing * (ring + 1 + source.phase),
					fill: 'none',
					stroke: colors[(ring + source.offset) % COLORS],
					'stroke-width': stroke,
					'stroke-opacity': opacity
				});
			}
		}
		for (const source of sources) {
			out += el('circle', {
				cx: source.x,
				cy: source.y,
				r: stroke * 1.6,
				fill: colors[source.offset % COLORS]
			});
		}
		return out;
	}
};

export default ripple;
