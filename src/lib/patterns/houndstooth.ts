import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 45, step: 5, default: 0 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.7, max: 1.4, step: 0.05, default: 1 };

const COLORS = 5;
// Satu ulangan anyaman: 4 benang gelap + 4 benang terang, twill 2/2.
const THREADS = 8;

/** Kotak bergerigi berulang seperti gigi anjing pada kain jas, dari anyaman twill 2/2. */
const houndstooth: PatternModule = {
	id: 'houndstooth',
	name: 'Houndstooth',
	category: 'tiles-textiles',
	params: { density: DENSITY, angle: ANGLE, stretch: STRETCH },
	// Kotak besar di thumbnail supaya geriginya terbaca, bukan tekstur rapat.
	thumbParams: { density: 3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const angle = Number(params.angle);
		const repeatW = width / density;
		const repeatH = repeatW * Number(params.stretch);
		const cellW = repeatW / THREADS;
		const cellH = repeatH / THREADS;
		// Seed: geseran warna, arah miring twill, dan fase potongan kain.
		const colorOffset = Math.floor(rng() * COLORS);
		const flip = rng() < 0.5;
		const phaseX = rng() * repeatW;
		const phaseY = rng() * repeatH;
		// Kotak pembatas kanvas dalam koordinat pola yang diputar, supaya
		// sudut-sudut tetap tertutup pada angle berapa pun.
		const rad = (angle * Math.PI) / 180;
		const cos = Math.abs(Math.cos(rad));
		const sin = Math.abs(Math.sin(rad));
		const extentW = width * cos + height * sin;
		const extentH = width * sin + height * cos;
		const originX = width / 2 - extentW / 2 - phaseX;
		const originY = height / 2 - extentH / 2 - phaseY;
		const cols = Math.ceil(extentW / repeatW) + 1;
		const rows = Math.ceil(extentH / repeatH) + 1;
		let tiles = '';
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const ox = originX + col * repeatW;
				const oy = originY + row * repeatH;
				// Benang yang naik menentukan warna sel: lungsin menurut kolom,
				// pakan menurut baris; pola naiknya bergeser tiap baris (twill).
				let d = '';
				for (let y = 0; y < THREADS; y++) {
					let run = -1;
					for (let x = 0; x <= THREADS; x++) {
						const warpUp = (((flip ? x + y : x - y) % 4) + 4) % 4 < 2;
						const dark = x < THREADS && (warpUp ? x < 4 : y < 4);
						if (dark && run < 0) run = x;
						if (!dark && run >= 0) {
							const rx = ox + run * cellW;
							const ry = oy + y * cellH;
							const rw = (x - run) * cellW;
							d += `M${num(rx)} ${num(ry)}h${num(rw)}v${num(cellH)}h${num(-rw)}Z`;
							run = -1;
						}
					}
				}
				const color = colors[(col + row + colorOffset) % COLORS];
				tiles += el('path', { d, fill: color });
			}
		}
		let out = el('rect', { width, height, fill: background });
		out +=
			angle === 0
				? tiles
				: el(
						'g',
						{ transform: `rotate(${num(angle)} ${num(width / 2)} ${num(height / 2)})` },
						tiles
					);
		return out;
	}
};

export default houndstooth;
