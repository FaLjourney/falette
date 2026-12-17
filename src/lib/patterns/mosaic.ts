import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 20, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

/** Coarse colour squares like oversized pixels or mosaic tiles. */
const mosaic: PatternModule = {
	id: 'mosaic',
	name: 'Mosaic',
	category: 'retro-digital',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Ubin lebih besar di thumbnail supaya bidang warnanya terbaca.
	thumbParams: { density: 6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const fill = Number(params.size);
		const spread = Number(params.spread);
		// Ubin persegi diukur dari sisi terpendek, jadi ukurannya sama
		// di potret maupun lanskap.
		let tile = Math.min(width, height) / density;
		let cols = Math.ceil(width / tile);
		let rows = Math.ceil(height / tile);
		// Jaga jumlah elemen pada rasio ekstrem tanpa mengubah skala normal.
		if (cols * rows > 2500) {
			tile *= Math.sqrt((cols * rows) / 2500);
			cols = Math.ceil(width / tile);
			rows = Math.ceil(height / tile);
		}
		// Seed: medan nilai kasar; warna ubin mengikuti bidangnya, bukan
		// acak per ubin, supaya mosaiknya berkelompok dan tetap tenang.
		const spacing = Math.max(1.5, density / 3);
		const latticeCols = Math.ceil(cols / spacing) + 2;
		const latticeRows = Math.ceil(rows / spacing) + 2;
		const lattice: number[] = [];
		for (let i = 0; i < latticeCols * latticeRows; i++) lattice.push(rng());
		const values: number[] = [];
		let min = Infinity;
		let max = -Infinity;
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const gx = (col + 0.5) / spacing;
				const gy = (row + 0.5) / spacing;
				const x0 = Math.floor(gx);
				const y0 = Math.floor(gy);
				const fx = gx - x0;
				const fy = gy - y0;
				const at = (x: number, y: number) => lattice[y * latticeCols + x];
				const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
				const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
				// Spread mengacak tiap ubin menjauhi bidang warnanya.
				const value = top * (1 - fy) + bottom * fy + (rng() - 0.5) * spread * 0.9;
				values.push(value);
				if (value < min) min = value;
				if (value > max) max = value;
			}
		}
		const range = max - min || 1;
		// Grid dipusatkan; kelebihan ubin di tepi terpotong kanvas.
		const offsetX = (width - cols * tile) / 2;
		const offsetY = (height - rows * tile) / 2;
		const inset = (tile * (1 - fill)) / 2;
		const side = tile * fill;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const t = (values[row * cols + col] - min) / range;
				const band = Math.min(COLORS - 1, Math.floor(t * COLORS));
				out += el('rect', {
					x: offsetX + col * tile + inset,
					y: offsetY + row * tile + inset,
					width: side,
					height: side,
					fill: colors[band]
				});
			}
		}
		return out;
	}
};

export default mosaic;
