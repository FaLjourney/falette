import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 3 };
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.25, max: 0.85, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Layered building silhouettes with lit windows, back row tallest and faintest. */
const skyline: PatternModule = {
	id: 'skyline',
	name: 'Skyline',
	category: 'landscape',
	params: { layers: LAYERS, density: DENSITY, height: HEIGHT },
	// Gedung lebih sedikit dan lebih tinggi di thumbnail supaya siluetnya terbaca.
	thumbParams: { density: 6, height: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const density = Number(params.density);
		const tallest = height * Number(params.height);
		const unit = Math.min(width, height);
		// Seed: palette rotation and how many windows are lit tonight.
		const colorOffset = Math.floor(rng() * COLORS);
		const litRate = lerp(0.8, 1.2, rng());
		let out = el('rect', { width, height, fill: background });
		for (let layer = 0; layer < layers; layer++) {
			const depth = layers === 1 ? 1 : layer / (layers - 1);
			// Baris belakang paling tinggi dan rapat, baris depan lebih rendah
			// dan lebar, jadi atapnya berundak turun ke arah penonton.
			const layerTop = tallest * lerp(1, 0.55, depth);
			const count = Math.max(2, Math.round(density * lerp(1.25, 0.7, depth)));
			const colorIndex = (Math.round(depth * (COLORS - 1)) + colorOffset) % COLORS;
			const fill = colors[colorIndex];
			const windowFill = colors[(colorIndex + 2) % COLORS];
			const opacity = lerp(0.5, 1, depth);
			// Seed: building widths and heights along this row.
			const weights = Array.from({ length: count }, () => lerp(0.65, 1.5, rng()));
			const total = weights.reduce((sum, w) => sum + w, 0);
			let x = 0;
			for (let i = 0; i < count; i++) {
				const slot = (weights[i] / total) * width;
				const bw = slot * 0.92;
				const bx = x + (slot - bw) / 2;
				x += slot;
				const bh = layerTop * lerp(0.42, 1, rng() ** 1.3);
				const by = height - bh;
				out += el('rect', { x: bx, y: by, width: bw, height: bh, fill, 'fill-opacity': opacity });
				// Atap: sebagian gedung berundak, yang tertinggi berantena.
				const roof = rng();
				if (roof < 0.3 && bh > layerTop * 0.7) {
					const aw = Math.max(1.5, unit * 0.004);
					out += el('rect', {
						x: bx + bw * lerp(0.3, 0.7, rng()) - aw / 2,
						y: by - bh * 0.1,
						width: aw,
						height: bh * 0.1,
						fill,
						'fill-opacity': opacity
					});
				} else if (roof < 0.65) {
					out += el('rect', {
						x: bx + bw * 0.225,
						y: by - bh * 0.07,
						width: bw * 0.55,
						height: bh * 0.07,
						fill,
						'fill-opacity': opacity
					});
				}
				// Jendela menyala: kisi dibatasi 4x12 per gedung supaya jumlah
				// elemen tetap jauh di bawah batas pada parameter maksimum.
				const cols = clamp(Math.round(bw / (unit * 0.07)), 1, 4);
				const rows = clamp(Math.round(bh / (unit * 0.075)), 2, 12);
				const cellW = bw / cols;
				const cellH = bh / rows;
				const lit = lerp(0.22, 0.42, depth) * litRate;
				for (let row = 0; row < rows; row++) {
					for (let col = 0; col < cols; col++) {
						if (rng() >= lit) continue;
						out += el('rect', {
							x: bx + col * cellW + cellW * 0.28,
							y: by + row * cellH + cellH * 0.25,
							width: cellW * 0.44,
							height: cellH * 0.5,
							fill: windowFill,
							'fill-opacity': lerp(0.55, 0.95, depth)
						});
					}
				}
			}
		}
		return out;
	}
};

export default skyline;
