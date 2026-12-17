import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 10, max: 36, step: 1, default: 18 };
const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 3, step: 1, default: 2 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 2.5, step: 0.1, default: 1 };

const COLORS = 5;
const MAJOR_EVERY = 5;
const SUPER_EVERY = 25;

/** Millimeter graph paper: fine grid, bolder major lines, one plotted block. */
const graphPaper: PatternModule = {
	id: 'graph-paper',
	name: 'Graph Paper',
	category: 'retro-digital',
	params: { density: DENSITY, layers: LAYERS, thickness: THICKNESS },
	// Sel lebih besar dan garis lebih tebal supaya grid terbaca di thumbnail.
	thumbParams: { density: 10, layers: 2, thickness: 1.8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const layers = Number(params.layers);
		const thickness = Number(params.thickness);
		// Sel persegi dari sisi pendek, jadi potret dan lanskap sama rapatnya.
		const cell = Math.min(width, height) / density;
		// Seed: fase grid, rotasi peran warna, dan posisi serta ukuran blok plot.
		const phaseX = rng() * cell;
		const phaseY = rng() * cell;
		const colorOffset = Math.floor(rng() * COLORS);
		const cols = Math.floor(width / cell);
		const rows = Math.floor(height / cell);
		const blockCols = Math.min(cols - 2, 3 + Math.floor(rng() * 4));
		const blockRows = Math.min(rows - 2, 2 + Math.floor(rng() * 4));
		const blockCol = 1 + Math.floor(rng() * Math.max(1, cols - blockCols - 1));
		const blockRow = 1 + Math.floor(rng() * Math.max(1, rows - blockRows - 1));

		const level = (index: number) => {
			if (layers >= 3 && index % SUPER_EVERY === 0) return 2;
			if (layers >= 2 && index % MAJOR_EVERY === 0) return 1;
			return 0;
		};
		const paths = ['', '', ''];
		for (let col = 0, x = phaseX; x <= width; col++, x = phaseX + col * cell)
			paths[level(col)] += `M${num(x)} 0V${num(height)}`;
		for (let row = 0, y = phaseY; y <= height; row++, y = phaseY + row * cell)
			paths[level(row)] += `M0 ${num(y)}H${num(width)}`;

		const widths = [0.03, 0.07, 0.12].map((w) => cell * w * thickness);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < paths.length; i++) {
			if (!paths[i]) continue;
			out += el('path', {
				d: paths[i],
				fill: 'none',
				stroke: colors[(i + colorOffset) % COLORS],
				'stroke-width': widths[i]
			});
		}

		// Satu blok terplot dan tanda registrasi di sudutnya, ala anotasi blueprint.
		const blockX = phaseX + blockCol * cell;
		const blockY = phaseY + blockRow * cell;
		out += el('rect', {
			x: blockX,
			y: blockY,
			width: blockCols * cell,
			height: blockRows * cell,
			fill: 'none',
			stroke: colors[(3 + colorOffset) % COLORS],
			'stroke-width': cell * 0.09 * thickness
		});
		const arm = cell * 0.55;
		out += el('circle', {
			cx: blockX,
			cy: blockY,
			r: cell * 0.28,
			fill: background,
			stroke: colors[(4 + colorOffset) % COLORS],
			'stroke-width': widths[1]
		});
		out += el('path', {
			d:
				`M${num(blockX - arm)} ${num(blockY)}H${num(blockX + arm)}` +
				`M${num(blockX)} ${num(blockY - arm)}V${num(blockY + arm)}`,
			fill: 'none',
			stroke: colors[(4 + colorOffset) % COLORS],
			'stroke-width': widths[1]
		});
		return out;
	}
};

export default graphPaper;
