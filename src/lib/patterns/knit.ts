import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 24, step: 1, default: 16 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.08,
	max: 0.32,
	step: 0.02,
	default: 0.18
};
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1, step: 0.05, default: 0.9 };

const COLORS = 5;
// Batas elemen: rasio ekstrem (mis. 320×7680) memperbesar tusukan,
// bukan menambah jumlahnya tanpa henti.
const MAX_STITCHES = 3200;

/** Rows of small V stitches in colour bands, like a knitted sweater. */
const knit: PatternModule = {
	id: 'knit',
	name: 'Knit',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, size: SIZE },
	// Tusukan besar di thumbnail supaya bentuk V-nya terbaca.
	thumbParams: { density: 7, thickness: 0.2, size: 0.9 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const thickness = Number(params.thickness);
		const size = Number(params.size);
		let cellW = width / Number(params.density);
		let cols = Math.ceil(width / cellW) + 2;
		let rows = Math.ceil(height / (cellW * 0.78)) + 2;
		if (cols * rows > MAX_STITCHES) {
			cellW *= Math.sqrt((cols * rows) / MAX_STITCHES);
			cols = Math.ceil(width / cellW) + 2;
			rows = Math.ceil(height / (cellW * 0.78)) + 2;
		}
		const rowH = cellW * 0.78;

		// Seed: fase grid, panjang pita warna, dan urutan warnanya.
		const phaseX = rng() * cellW;
		const phaseY = rng() * rowH;
		const bandRows = 2 + Math.floor(rng() * 3);
		const rowColor: number[] = [];
		let bag: number[] = [];
		let last = -1;
		while (rowColor.length < rows) {
			if (bag.length === 0) {
				bag = [0, 1, 2, 3, 4];
				for (let i = bag.length - 1; i > 0; i--) {
					const j = Math.floor(rng() * (i + 1));
					[bag[i], bag[j]] = [bag[j], bag[i]];
				}
				if (bag[bag.length - 1] === last)
					[bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
			}
			last = bag.pop() as number;
			for (let i = 0; i < bandRows && rowColor.length < rows; i++) rowColor.push(last);
		}

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Seed: goyangan kecil tiap tusukan, seperti rajutan tangan.
				const jx = (rng() - 0.5) * cellW * 0.05;
				const jy = (rng() - 0.5) * rowH * 0.07;
				const s = size * (0.96 + rng() * 0.08);
				const w = Math.max(1, cellW * thickness * (0.92 + rng() * 0.16));
				const cx = (col - 0.5) * cellW + phaseX + jx;
				const cy = (row - 0.5) * rowH + phaseY + jy;
				const half = Math.min(cellW * 0.48, cellW * 0.46 * s);
				const depth = rowH * 0.46 * s;
				// Lengan V sedikit melengkung keluar, seperti benang wol.
				const d =
					`M${num(cx - half)} ${num(cy - depth)} ` +
					`Q${num(cx - half * 0.62)} ${num(cy)} ${num(cx)} ${num(cy + depth)} ` +
					`Q${num(cx + half * 0.62)} ${num(cy)} ${num(cx + half)} ${num(cy - depth)}`;
				out += el('path', {
					d,
					fill: 'none',
					stroke: colors[rowColor[row]],
					'stroke-width': w,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
			}
		}
		return out;
	}
};

export default knit;
