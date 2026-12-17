import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 0.7, step: 0.05, default: 0.42 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.35, max: 0.65, step: 0.05, default: 0.52 };

const COLORS = 5;
// Pita matahari dalam koordinat ternormalisasi (-1 atas, 1 bawah):
// celah antar-pita membesar ke bawah, ciri matahari retro 80-an.
const BANDS: readonly (readonly [number, number])[] = [
	[-1, -0.72],
	[-0.68, -0.44],
	[-0.39, -0.18],
	[-0.12, 0.06],
	[0.13, 0.28],
	[0.36, 0.48],
	[0.57, 0.66],
	[0.76, 0.82],
	[0.9, 0.94]
];

/** Perspective grid running to the horizon under a striped retro sun. */
const synthwave: PatternModule = {
	id: 'synthwave',
	name: 'Synthwave',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, height: HEIGHT },
	// Grid lebih renggang dan matahari lebih besar supaya terbaca di thumbnail.
	thumbParams: { density: 6, size: 0.52 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const minDim = Math.min(width, height);
		const horizon = height * Number(params.height);
		const radius = (minDim * Number(params.size)) / 2;
		// Seed: posisi matahari (sekaligus titik hilang grid), fase grid, bintang.
		const cx = width * (0.5 + (rng() - 0.5) * 0.18);
		const cy = horizon - radius * 0.35;
		const phase = rng() - 0.5;
		const stroke = Math.max(1, minDim * 0.005);

		let out = el('rect', { width, height, fill: background });

		// Bintang kecil di langit, menghindari cakram matahari.
		for (let i = 0; i < 36; i++) {
			const x = rng() * width;
			const y = rng() * horizon * 0.92;
			const r = Math.max(0.7, minDim * (0.002 + rng() * 0.003));
			if (Math.hypot(x - cx, y - cy) < radius * 1.08) continue;
			out += el('circle', { cx: x, cy: y, r, fill: colors[i % 2] });
		}

		// Matahari bergaris: tiap pita adalah irisan lingkaran berwarna
		// mengikuti urutan palet dari atas ke bawah.
		for (const [top, bottom] of BANDS) {
			const yt = cy + top * radius;
			const yb = cy + bottom * radius;
			const ht = radius * Math.sqrt(Math.max(0, 1 - top * top));
			const hb = radius * Math.sqrt(Math.max(0, 1 - bottom * bottom));
			const mid = (top + bottom) / 2;
			const band = Math.min(COLORS - 1, Math.max(0, Math.floor(((mid + 1) / 2) * COLORS)));
			const d =
				`M${num(cx - ht)} ${num(yt)} L${num(cx + ht)} ${num(yt)} ` +
				`A${num(radius)} ${num(radius)} 0 0 1 ${num(cx + hb)} ${num(yb)} ` +
				`L${num(cx - hb)} ${num(yb)} ` +
				`A${num(radius)} ${num(radius)} 0 0 1 ${num(cx - ht)} ${num(yt)} Z`;
			out += el('path', { d, fill: colors[band] });
		}

		// Tanah menutup bagian matahari di bawah cakrawala.
		out += el('rect', { y: horizon, width, height: height - horizon, fill: background });

		// Garis memanjang: menyebar di bawah, nyaris bertemu di titik hilang.
		const bottomStep = width / (density * 0.75);
		for (let i = -density; i <= density; i++) {
			const k = i + phase;
			const xTop = cx + k * width * 0.004;
			const xBottom = cx + k * bottomStep;
			const d = `M${num(xTop)} ${num(horizon)} L${num(xBottom)} ${num(height)}`;
			out += el('path', { d, fill: 'none', stroke: colors[3], 'stroke-width': stroke });
		}

		// Garis melintang: rapat di cakrawala, renggang dan tebal ke depan.
		const rows = density + 2;
		for (let j = 1; j <= rows; j++) {
			const t = j / rows;
			const y = horizon + (height - horizon) * Math.pow(t, 2.4);
			const band = Math.min(COLORS - 1, 2 + Math.floor(t * (COLORS - 2)));
			const d = `M0 ${num(y)} L${num(width)} ${num(y)}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[band],
				'stroke-width': stroke * (0.6 + t)
			});
		}

		// Garis cakrawala paling tebal, mengikat matahari dan grid.
		const d = `M0 ${num(horizon)} L${num(width)} ${num(horizon)}`;
		out += el('path', { d, fill: 'none', stroke: colors[4], 'stroke-width': stroke * 1.8 });
		return out;
	}
};

export default synthwave;
