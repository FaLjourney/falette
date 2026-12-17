import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 24, step: 1, default: 13 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.45, max: 1, step: 0.05, default: 0.82 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Rumpun bambu berlapis: batang beruas, daun tipis, kabut di lapisan belakang. */
const bambooGrove: PatternModule = {
	id: 'bamboo-grove',
	name: 'Bamboo Grove',
	category: 'landscape',
	params: { density: DENSITY, height: HEIGHT, softness: SOFTNESS },
	// Batang lebih sedikit dan lebih tinggi di thumbnail supaya ruasnya terbaca.
	thumbParams: { density: 9, height: 0.92, softness: 0.45 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const tallest = height * Number(params.height);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Seed: rotasi palet, jadi warna lapisan bergeser antar-seed.
		const colorOffset = Math.floor(rng() * COLORS);
		const poly = (pts: [number, number][]) =>
			`M${pts.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
		const leafFill = colors[(colorOffset + 3) % COLORS];
		const nodeFill = colors[(colorOffset + 4) % COLORS];
		let out = el('rect', { width, height, fill: background });
		// Tiga lapisan: belakang paling rapat, tinggi, dan pudar oleh kabut;
		// depan paling jarang, tebal, dan pekat.
		for (let layer = 0; layer < 3; layer++) {
			const depth = layer / 2;
			const count = Math.max(3, Math.round(density * lerp(1.25, 0.7, depth)));
			const fill = colors[(colorOffset + layer) % COLORS];
			const opacity = lerp(lerp(0.8, 0.22, softness), 1, depth);
			const layerTop = tallest * lerp(1, 0.82, depth);
			const spacing = width / count;
			const stalkW = clamp(spacing * 0.32, unit * 0.01, unit * 0.045) * lerp(0.75, 1.15, depth);
			const leafCount = 2 + layer;
			for (let i = 0; i < count; i++) {
				const bx = (i + 0.5) * spacing + lerp(-0.35, 0.35, rng()) * spacing;
				const stalkH = layerTop * lerp(0.72, 1, rng() ** 1.2);
				const top = height - stalkH;
				const lean = lerp(-1, 1, rng()) * unit * 0.03 * lerp(0.5, 1, depth);
				const centerAt = (y: number) => bx + lean * ((height - y) / stalkH);
				// Batang: trapesium ramping ke atas dengan sedikit miring.
				const topW = stalkW * 0.72;
				out += el('path', {
					d: poly([
						[bx - stalkW / 2, height],
						[bx + lean - topW / 2, top],
						[bx + lean + topW / 2, top],
						[bx + stalkW / 2, height]
					]),
					fill,
					'fill-opacity': opacity
				});
				// Sorotan tipis di sisi batang depan supaya terasa silindris.
				if (layer === 2) {
					out += el('path', {
						d: poly([
							[bx - stalkW * 0.28, height],
							[bx + lean - topW * 0.28, top],
							[bx + lean - topW * 0.05, top],
							[bx - stalkW * 0.05, height]
						]),
						fill: nodeFill,
						'fill-opacity': 0.45
					});
				}
				// Ruas: pita melintang sedikit lebih lebar dari batangnya.
				const segLen = unit * lerp(0.11, 0.16, rng());
				const nodeH = Math.max(1.2, unit * 0.007);
				for (let y = height - segLen; y > top + segLen * 0.35; y -= segLen) {
					const w = stalkW * lerp(1, 0.78, (height - y) / stalkH) * 1.14;
					out += el('rect', {
						x: centerAt(y) - w / 2,
						y: y - nodeH / 2,
						width: w,
						height: nodeH,
						fill: nodeFill,
						'fill-opacity': opacity * lerp(0.35, 0.75, depth)
					});
				}
				// Daun tipis menjuntai dari ruas-ruas atas, arah berselang-seling.
				for (let leaf = 0; leaf < leafCount; leaf++) {
					const y = top + stalkH * lerp(0.04, 0.42, rng());
					const x = centerAt(y);
					const dir = rng() < 0.5 ? -1 : 1;
					const len = unit * lerp(0.08, 0.16, rng()) * lerp(0.7, 1.15, depth);
					const tipX = x + dir * len;
					const tipY = y + len * lerp(0.2, 0.45, rng());
					out += el('path', {
						d:
							`M${num(x)} ${num(y)}Q${num(x + dir * len * 0.55)} ${num(y - len * 0.1)} ` +
							`${num(tipX)} ${num(tipY)}Q${num(x + dir * len * 0.5)} ` +
							`${num(y + len * 0.14)} ${num(x)} ${num(y)}Z`,
						fill: leafFill,
						'fill-opacity': opacity * lerp(0.55, 0.95, depth)
					});
				}
			}
			// Kabut antar-lapisan: softness menebalkan selubung latar ini.
			if (layer < 2) {
				out += el('rect', {
					x: 0,
					y: height * 0.35,
					width,
					height: height * 0.65,
					fill: background,
					'fill-opacity': softness * lerp(0.32, 0.16, depth)
				});
			}
		}
		return out;
	}
};

export default bambooGrove;
