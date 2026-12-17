import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const MOTIFS = 6;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const polygon = (points: readonly (readonly [number, number])[], fill: string) =>
	el('polygon', { points: points.map(([px, py]) => `${num(px)},${num(py)}`).join(' '), fill });

/**
 * Kain kente: lajur vertikal sempit yang dijahit berdampingan, tiap lajur
 * tersusun dari blok-blok bermotif geometris tenun yang berbeda-beda.
 */
const kente: PatternModule = {
	id: 'kente',
	name: 'Kente',
	category: 'tiles-textiles',
	params: { layers: LAYERS, density: DENSITY, spread: SPREAD },
	// Blok lebih besar di thumbnail supaya motif tiap blok terbaca.
	thumbParams: { layers: 3, density: 4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const strips = Number(params.layers);
		const rows = Number(params.density);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Seed: rotasi palet dan motif awal tiap lajur.
		const colorOffset = Math.floor(rng() * COLORS);
		// Spread mengacak lebar lajur dari bobot seed; 0 berarti semua sama lebar.
		const stripWeights = Array.from({ length: strips }, () => 1 + (rng() * 2 - 1) * spread * 0.45);
		const stripTotal = stripWeights.reduce((sum, w) => sum + w, 0);

		let out = el('rect', { width, height, fill: background });
		let x = 0;
		for (let strip = 0; strip < strips; strip++) {
			const stripW = (stripWeights[strip] / stripTotal) * width;
			// Tinggi blok tiap lajur diacak sendiri, jadi sambungan antar lajur
			// tidak segaris seperti potongan kain yang dijahit.
			const rowWeights = Array.from({ length: rows }, () => 1 + (rng() * 2 - 1) * spread * 0.35);
			const rowTotal = rowWeights.reduce((sum, w) => sum + w, 0);
			const motifOffset = Math.floor(rng() * MOTIFS);
			let y = 0;
			for (let row = 0; row < rows; row++) {
				const blockH = (rowWeights[row] / rowTotal) * height;
				const baseIndex = (strip * 2 + row + colorOffset) % COLORS;
				const base = colors[baseIndex];
				const inkA = colors[(baseIndex + 1) % COLORS];
				const inkB = colors[(baseIndex + 2) % COLORS];
				const inkC = colors[(baseIndex + 3) % COLORS];
				const flip = rng() < 0.5 ? 0 : 1;

				out += el('rect', { x, y, width: stripW, height: blockH, fill: base });
				// Pita tepi atas-bawah blok, seperti batas tenunan antar motif.
				const bandH = Math.max(1.5, blockH * 0.055);
				out += el('rect', { x, y, width: stripW, height: bandH, fill: inkC });
				out += el('rect', { x, y: y + blockH - bandH, width: stripW, height: bandH, fill: inkC });

				// Area motif di dalam blok, diberi napas dari tepi dan pita.
				const padX = stripW * 0.15;
				const padY = blockH * 0.17;
				const ix = x + padX;
				const iy = y + padY;
				const iw = stripW - padX * 2;
				const ih = blockH - padY * 2;
				// Motif bergilir per blok dan per lajur, jadi tetangga tidak pernah sama.
				const motif = (motifOffset + row + strip) % MOTIFS;

				if (motif === 0) {
					// Garis horizontal berselang-seling.
					const bars = 3 + Math.floor(rng() * 3);
					const step = ih / bars;
					for (let bar = 0; bar < bars; bar++) {
						out += el('rect', {
							x: ix,
							y: iy + bar * step + step * 0.19,
							width: iw,
							height: step * 0.62,
							fill: bar % 2 === flip ? inkA : inkB
						});
					}
				} else if (motif === 1) {
					// Dua baris zigzag.
					const peaks = 4;
					const amp = ih * 0.15;
					const strokeWidth = Math.max(2, Math.min(iw, ih) * 0.1);
					for (let line = 0; line < 2; line++) {
						const cy = iy + ih * (line === 0 ? 0.3 : 0.7);
						const points: string[] = [];
						for (let peak = 0; peak <= peaks * 2; peak++) {
							const px = ix + (peak / (peaks * 2)) * iw;
							const py = cy + ((peak + flip) % 2 === 0 ? -amp : amp);
							points.push(`${peak === 0 ? 'M' : 'L'}${num(px)} ${num(py)}`);
						}
						out += el('path', {
							d: points.join(' '),
							fill: 'none',
							stroke: line === flip ? inkA : inkB,
							'stroke-width': strokeWidth,
							'stroke-linejoin': 'miter',
							'stroke-linecap': 'square'
						});
					}
				} else if (motif === 2) {
					// Belah ketupat bersarang.
					const cx = ix + iw / 2;
					const cy = iy + ih / 2;
					const rx = iw * 0.46;
					const ry = ih * 0.46;
					for (const [scale, fill] of [
						[1, inkA],
						[0.64, inkB],
						[0.32, inkC]
					] as const) {
						out += polygon(
							[
								[cx, cy - ry * scale],
								[cx + rx * scale, cy],
								[cx, cy + ry * scale],
								[cx - rx * scale, cy]
							],
							fill
						);
					}
				} else if (motif === 3) {
					// Kotak-kotak catur; jumlah sel mengikuti proporsi blok.
					const cols = clamp(Math.round((iw / ih) * 4), 3, 5);
					const cellRows = clamp(Math.round((ih / iw) * 4), 3, 5);
					const cellW = iw / cols;
					const cellH = ih / cellRows;
					out += el('rect', { x: ix, y: iy, width: iw, height: ih, fill: inkB });
					for (let cellRow = 0; cellRow < cellRows; cellRow++) {
						for (let col = 0; col < cols; col++) {
							if ((cellRow + col) % 2 !== flip) continue;
							out += el('rect', {
								x: ix + col * cellW,
								y: iy + cellRow * cellH,
								width: cellW,
								height: cellH,
								fill: inkA
							});
						}
					}
				} else if (motif === 4) {
					// Segitiga naik-turun berselang-seling.
					const cols = 3;
					const cellRows = 2;
					const cellW = iw / cols;
					const cellH = ih / cellRows;
					for (let cellRow = 0; cellRow < cellRows; cellRow++) {
						for (let col = 0; col < cols; col++) {
							const cx = ix + col * cellW;
							const cy = iy + cellRow * cellH;
							const insetX = cellW * 0.1;
							const insetY = cellH * 0.12;
							const up = (cellRow + col + flip) % 2 === 0;
							out += polygon(
								up
									? [
											[cx + cellW / 2, cy + insetY],
											[cx + cellW - insetX, cy + cellH - insetY],
											[cx + insetX, cy + cellH - insetY]
										]
									: [
											[cx + insetX, cy + insetY],
											[cx + cellW - insetX, cy + insetY],
											[cx + cellW / 2, cy + cellH - insetY]
										],
								(cellRow + col) % 2 === 0 ? inkA : inkB
							);
						}
					}
				} else {
					// Salib-salib kecil dalam kisi.
					const cols = iw > ih ? 3 : 2;
					const cellRows = ih > iw ? 3 : 2;
					const cellW = iw / cols;
					const cellH = ih / cellRows;
					const arm = Math.min(cellW, cellH) * 0.42;
					const thick = arm * 0.36;
					for (let cellRow = 0; cellRow < cellRows; cellRow++) {
						for (let col = 0; col < cols; col++) {
							const cx = ix + col * cellW + cellW / 2;
							const cy = iy + cellRow * cellH + cellH / 2;
							out += polygon(
								[
									[cx - thick, cy - arm],
									[cx + thick, cy - arm],
									[cx + thick, cy - thick],
									[cx + arm, cy - thick],
									[cx + arm, cy + thick],
									[cx + thick, cy + thick],
									[cx + thick, cy + arm],
									[cx - thick, cy + arm],
									[cx - thick, cy + thick],
									[cx - arm, cy + thick],
									[cx - arm, cy - thick],
									[cx - thick, cy - thick]
								],
								(cellRow + col + flip) % 2 === 0 ? inkA : inkB
							);
						}
					}
				}
				y += blockH;
			}
			// Jahitan vertikal antar lajur.
			if (strip > 0) {
				const seamW = Math.max(1, unit * 0.005);
				out += el('rect', { x: x - seamW / 2, y: 0, width: seamW, height, fill: background });
			}
			x += stripW;
		}
		return out;
	}
};

export default kente;
