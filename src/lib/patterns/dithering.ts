import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 24, max: 80, step: 2, default: 48 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 360, step: 5, default: 125 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };

const COLORS = 5;
/** Tingkat nada: latar plus kelima warna, seperti palet sempit grafis lawas. */
const LEVELS = COLORS + 1;
/** Sisi grid terpanjang, supaya elemen tetap wajar di rasio ekstrem. */
const MAX_GRID = 140;
/** Matriks ambang Bayer 8×8 (0–63): pola titik teratur khas ordered dithering. */
const BAYER = [
	[0, 32, 8, 40, 2, 34, 10, 42],
	[48, 16, 56, 24, 50, 18, 58, 26],
	[12, 44, 4, 36, 14, 46, 6, 38],
	[60, 28, 52, 20, 62, 30, 54, 22],
	[3, 35, 11, 43, 1, 33, 9, 41],
	[51, 19, 59, 27, 49, 17, 57, 25],
	[15, 47, 7, 39, 13, 45, 5, 37],
	[63, 31, 55, 23, 61, 29, 53, 21]
];

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Gradasi dari titik-titik piksel persegi dengan sedikit warna, seperti
 * grafis game lawas: nada mulus dikuantisasi ke latar + lima warna, dan
 * sisa nadanya disebar matriks Bayer menjadi campuran titik dua warna
 * bertetangga. Spread mengatur lebar campuran itu — 0 berarti pita keras
 * tanpa titik campuran, 1 campuran penuh di setiap peralihan.
 */
const dithering: PatternModule = {
	id: 'dithering',
	name: 'Dithering',
	category: 'retro-digital',
	params: { density: DENSITY, angle: ANGLE, spread: SPREAD },
	// Di thumbnail piksel harus tetap terbaca sebagai piksel, bukan tekstur.
	thumbParams: { density: 32 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const spread = Number(params.spread);
		// Seed: goyangan arah gradasi, fase dan kekuatan lengkung medan,
		// serta pusat dan bobot satu gumpalan nada. Urutan rng tetap apa pun
		// parameternya, jadi mengubah parameter tidak mengacak medan.
		const jitter = lerp(-0.35, 0.35, rng());
		const phase = rng() * Math.PI * 2;
		const warp = lerp(0.08, 0.2, rng());
		const blobX = width * lerp(0.15, 0.85, rng());
		const blobY = height * lerp(0.15, 0.85, rng());
		const blobWeight = lerp(0.25, 0.5, rng());

		// Sudut mengikuti CSS (0 ke atas, searah jarum jam), diukur dalam
		// piksel sungguhan supaya medan tidak teregang rasio kanvas.
		const theta = (Number(params.angle) * Math.PI) / 180 + jitter;
		const dx = Math.sin(theta);
		const dy = -Math.cos(theta);
		const diag = Math.hypot(width, height);
		const half = (width * Math.abs(dx) + height * Math.abs(dy)) / 2;
		const sigma = diag * 0.32;

		// Piksel persegi: density sel melintasi sisi terpendek, dijepit
		// supaya sisi terpanjang tidak melewati MAX_GRID sel.
		const cell = Math.max(Math.min(width, height) / density, Math.max(width, height) / MAX_GRID);
		const cols = Math.ceil(width / cell);
		const rows = Math.ceil(height / cell);

		// Nada mulus tiap sel: gradasi lurus searah sudut, dilengkungkan
		// gelombang tegak lurus arahnya, ditambah gumpalan nada seed.
		const tones = new Float64Array(cols * rows);
		let lo = Infinity;
		let hi = -Infinity;
		for (let row = 0; row < rows; row++) {
			const y = (row + 0.5) * cell;
			for (let col = 0; col < cols; col++) {
				const x = (col + 0.5) * cell;
				const along = ((x - width / 2) * dx + (y - height / 2) * dy) / (2 * half) + 0.5;
				const across = ((x - width / 2) * -dy + (y - height / 2) * dx) / diag;
				const d2 = (x - blobX) ** 2 + (y - blobY) ** 2;
				const tone =
					along +
					warp * Math.sin(across * Math.PI * 3 + phase) +
					blobWeight * Math.exp(-d2 / (2 * sigma ** 2));
				tones[row * cols + col] = tone;
				if (tone < lo) lo = tone;
				if (tone > hi) hi = tone;
			}
		}

		// Kuantisasi ordered: nada dinormalisasi ke rentang penuh (semua
		// tingkat terpakai di setiap seed), lalu ambang Bayer menggeser
		// pembulatannya sebesar spread — sel yang nadanya di antara dua
		// tingkat terbagi menjadi titik kedua tingkat itu sebanding sisa
		// nadanya. Sel tingkat latar dilewati karena rect latar sudah ada;
		// sel sewarna yang berurutan sebaris digabung jadi satu rect.
		const ramp = [background, ...colors];
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			let runLevel = 0;
			let runStart = 0;
			for (let col = 0; col <= cols; col++) {
				let level = 0;
				if (col < cols) {
					const t = (tones[row * cols + col] - lo) / (hi - lo);
					const threshold = (BAYER[row % 8][col % 8] + 0.5) / 64;
					level = Math.min(
						LEVELS - 1,
						Math.max(0, Math.round(t * (LEVELS - 1) + (threshold - 0.5) * spread))
					);
				}
				if (level !== runLevel) {
					if (runLevel > 0) {
						const x = runStart * cell;
						const y = row * cell;
						out += el('rect', {
							x,
							y,
							width: Math.min(col * cell, width) - x,
							height: Math.min((row + 1) * cell, height) - y,
							fill: ramp[runLevel]
						});
					}
					runLevel = level;
					runStart = col;
				}
			}
		}
		return out;
	}
};

export default dithering;
