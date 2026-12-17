import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.4, max: 1.6, step: 0.1, default: 1 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.4, max: 2, step: 0.1, default: 1 };

const COLORS = 5;

/** Squiggles, triangles, dots, and zigzags scattered 80s-style, kept calm by empty cells. */
const memphis: PatternModule = {
	id: 'memphis',
	name: 'Memphis',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Motif lebih besar dan jarang di thumbnail supaya bentuknya terbaca.
	thumbParams: { density: 5, size: 1.2, thickness: 1.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const thickness = Number(params.thickness);
		// Sel persegi dari sisi pendek; batas luas menjaga rasio ekstrem tetap ringan.
		const cell = Math.max(Math.min(width, height) / density, Math.sqrt((width * height) / 900));
		const cols = Math.ceil(width / cell);
		const rows = Math.ceil(height / cell);
		const u = cell * 0.3 * size;
		const stroke = Math.max(1, cell * 0.045 * thickness);
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: motif, warna, posisi, dan putaran tiap sel.
				const kind = Math.floor(rng() * 4);
				const color = colors[Math.floor(rng() * COLORS)];
				const cx = (col + 0.5 + (rng() - 0.5) * 0.35) * cell;
				const cy = (row + 0.5 + (rng() - 0.5) * 0.35) * cell;
				const angle = rng() * Math.PI * 2;
				const hollow = rng() < 0.4;
				// Sebagian sel dibiarkan kosong supaya meriahnya tidak berisik.
				if (rng() < 0.22) continue;
				const cos = Math.cos(angle);
				const sin = Math.sin(angle);
				const pt = (x: number, y: number) =>
					`${num(cx + x * cos - y * sin)} ${num(cy + x * sin + y * cos)}`;
				if (kind === 0) {
					// Squiggle: gelombang sinus halus.
					let d = '';
					for (let i = 0; i <= 24; i++) {
						const x = -u + (2 * u * i) / 24;
						const y = Math.sin((i / 24) * Math.PI * 3) * u * 0.38;
						d += `${i === 0 ? 'M' : 'L'}${pt(x, y)}`;
					}
					out += el('path', {
						d,
						fill: 'none',
						stroke: color,
						'stroke-width': stroke,
						'stroke-linecap': 'round'
					});
				} else if (kind === 1) {
					const points = `${pt(0, -u * 0.85)},${pt(u * 0.8, u * 0.65)},${pt(-u * 0.8, u * 0.65)}`;
					out += hollow
						? el('polygon', {
								points,
								fill: 'none',
								stroke: color,
								'stroke-width': stroke,
								'stroke-linejoin': 'round'
							})
						: el('polygon', { points, fill: color });
				} else if (kind === 2) {
					// Tiga titik sebaris, yang tengah lebih besar.
					for (const [x, r] of [
						[-u * 0.75, u * 0.2],
						[0, u * 0.3],
						[u * 0.75, u * 0.2]
					] as const) {
						out += el('circle', {
							cx: cx + x * cos,
							cy: cy + x * sin,
							r: Math.max(0.8, r),
							fill: color
						});
					}
				} else {
					// Zigzag empat puncak.
					let d = '';
					for (let i = 0; i <= 4; i++) {
						const x = -u + (2 * u * i) / 4;
						const y = (i % 2 === 0 ? 1 : -1) * u * 0.42;
						d += `${i === 0 ? 'M' : 'L'}${pt(x, y)}`;
					}
					out += el('path', {
						d,
						fill: 'none',
						stroke: color,
						'stroke-width': stroke,
						'stroke-linecap': 'round',
						'stroke-linejoin': 'round'
					});
				}
			}
		}
		return out;
	}
};

export default memphis;
