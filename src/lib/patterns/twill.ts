import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 7, max: 20, step: 1, default: 14 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.55, max: 1, step: 0.05, default: 0.9 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.1, default: 1 };

const COLORS = 5;

/**
 * Anyaman diagonal rapat ala carbon fiber: pita 2/2 twill bergantian
 * tow vertikal dan horizontal, kilap garis tengahnya beda intensitas.
 */
const twill: PatternModule = {
	id: 'twill',
	name: 'Twill',
	category: 'tiles-textiles',
	params: { density: DENSITY, thickness: THICKNESS, stretch: STRETCH },
	// Tow besar di thumbnail supaya arah anyamannya terbaca.
	thumbParams: { density: 8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const stretch = Number(params.stretch);
		// Ukuran tow dari sisi pendek supaya rapatnya sama di potret dan lanskap;
		// stretch memanjangkan sel tanpa mengubah luasnya, jadi jumlah elemen tetap.
		const unit = Math.min(width, height) / density;
		const cellW = unit * stretch;
		const cellH = unit / stretch;
		const towW = cellW * thickness;
		const towH = cellH * thickness;
		const gapX = (cellW - towW) / 2;
		const gapY = (cellH - towH) / 2;
		const radius = Math.min(towW, towH) * 0.22;
		// Seed: arah diagonal, geseran grid, awal siklus warna, posisi kilap.
		const mirror = rng() < 0.5 ? 1 : -1;
		const phaseX = rng() * cellW;
		const phaseY = rng() * cellH;
		const colorOffset = Math.floor(rng() * COLORS);
		const sheenShift = (rng() - 0.5) * 0.3;
		const cols = Math.ceil((width + phaseX) / cellW);
		const rows = Math.ceil((height + phaseY) / cellH);
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const x = col * cellW - phaseX + gapX;
				const y = row * cellH - phaseY + gapY;
				// Koordinat diagonal: tiap 2 langkah arah tow berganti (2/2 twill)
				// dan warna pita ikut bergeser, jadi rusuk diagonalnya terbaca.
				const diag = col + mirror * row;
				const band = Math.floor(diag / 2);
				const warp = ((diag % 4) + 4) % 4 < 2;
				const color = colors[(((band + colorOffset) % COLORS) + COLORS) % COLORS];
				const sheen = colors[(((band + colorOffset + 1) % COLORS) + COLORS) % COLORS];
				// Tow yang "di bawah" diredam latar, yang "di atas" penuh:
				// kilap bergantian tanpa warna di luar palet.
				out += el('rect', {
					x,
					y,
					width: towW,
					height: towH,
					rx: radius,
					fill: color,
					'fill-opacity': warp ? 1 : 0.72
				});
				// Garis kilap di tengah tow, searah seratnya.
				if (warp) {
					const w = towW * 0.34;
					out += el('rect', {
						x: x + (towW - w) / 2 + sheenShift * towW,
						y: y + towH * 0.09,
						width: w,
						height: towH * 0.82,
						rx: w / 2,
						fill: sheen,
						'fill-opacity': 0.45
					});
				} else {
					const h = towH * 0.34;
					out += el('rect', {
						x: x + towW * 0.09,
						y: y + (towH - h) / 2 + sheenShift * towH,
						width: towW * 0.82,
						height: h,
						rx: h / 2,
						fill: sheen,
						'fill-opacity': 0.2
					});
				}
			}
		}
		return out;
	}
};

export default twill;
