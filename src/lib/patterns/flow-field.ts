import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 8, max: 28, step: 1, default: 16 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 3, step: 0.25, default: 1.25 };

const COLORS = 5;
const STEPS = 14;

/** Short streamlines following a smooth seeded direction field, like water or wind. */
const flowField: PatternModule = {
	id: 'flow-field',
	name: 'Flow Field',
	category: 'lines-flow',
	params: { density: DENSITY, curve: CURVE, thickness: THICKNESS },
	// Garis lebih sedikit dan lebih tebal di thumbnail supaya alirannya terbaca.
	thumbParams: { density: 10, thickness: 2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const curve = Number(params.curve);
		const thickness = Number(params.thickness);
		const minDim = Math.min(width, height);
		// Jumlah garis total mengikuti density; grid menyesuaikan rasio kanvas
		// supaya selnya tetap nyaris persegi di potret maupun lanskap.
		const cols = Math.max(2, Math.round(density * Math.sqrt(width / height)));
		const rows = Math.max(2, Math.round(density / Math.sqrt(width / height)));
		const cellW = width / cols;
		const cellH = height / rows;
		const spacing = Math.hypot(cellW, cellH) / Math.SQRT2;
		const stepLen = (spacing * 2.6) / STEPS;
		const strokeWidth = Math.max(0.6, minDim * 0.003 * thickness);
		// Seed: arah dasar aliran, fase/frekuensi medan, dan arah pita warna.
		const base = (rng() - 0.5) * 1.0;
		const phase1 = rng() * Math.PI * 2;
		const phase2 = rng() * Math.PI * 2;
		const phase3 = rng() * Math.PI * 2;
		const freq1 = 2.2 + rng() * 1.4;
		const freq2 = 2.2 + rng() * 1.4;
		const freq3 = 1.4 + rng() * 1.2;
		const gradient = rng() * Math.PI * 2;
		const gradX = Math.cos(gradient);
		const gradY = Math.sin(gradient);
		const gradSpan = Math.abs(gradX) + Math.abs(gradY);
		// Medan arah mulus dari gabungan sinus berfase seed; curve 0 = garis sejajar.
		const angleAt = (x: number, y: number) => {
			const u = x / minDim;
			const v = y / minDim;
			const bend =
				Math.sin(u * freq1 + phase1) +
				0.7 * Math.sin(v * freq2 + phase2) +
				0.5 * Math.sin((u - v) * freq3 + phase3);
			return base + (curve * 2.0 * bend) / 2.2;
		};
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: jitter titik awal supaya grid tidak terasa kaku.
				const startX = (col + 0.5 + (rng() - 0.5) * 0.7) * cellW;
				const startY = (row + 0.5 + (rng() - 0.5) * 0.7) * cellH;
				// Integrasi dua arah dari titik awal agar garis terpusat di selnya.
				const points: [number, number][] = [[startX, startY]];
				let x = startX;
				let y = startY;
				for (let i = 0; i < STEPS / 2; i++) {
					const angle = angleAt(x, y);
					x += Math.cos(angle) * stepLen;
					y += Math.sin(angle) * stepLen;
					points.push([x, y]);
				}
				x = startX;
				y = startY;
				for (let i = 0; i < STEPS / 2; i++) {
					const angle = angleAt(x, y);
					x -= Math.cos(angle) * stepLen;
					y -= Math.sin(angle) * stepLen;
					points.unshift([x, y]);
				}
				const d = points
					.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${num(px)} ${num(py)}`)
					.join(' ');
				// Warna mengikuti pita gradien berarah seed, bukan bergilir per garis.
				const t =
					0.5 + ((startX / width - 0.5) * gradX + (startY / height - 0.5) * gradY) / gradSpan;
				const band = Math.min(COLORS - 1, Math.max(0, Math.floor(t * COLORS)));
				out += el('path', {
					d,
					fill: 'none',
					stroke: colors[band],
					'stroke-width': strokeWidth,
					'stroke-linecap': 'round'
				});
			}
		}
		return out;
	}
};

export default flowField;
