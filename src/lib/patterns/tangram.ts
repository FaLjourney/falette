import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.35, max: 0.95, step: 0.05, default: 0.75 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 0.22, step: 0.01, default: 0.06 };
const ANGLE: NumberParamDef = { type: 'number', min: -30, max: 30, step: 1, default: 0 };

const COLORS = 5;

type Point = readonly [number, number];
/** Satu keping: segitiga (3 titik) atau jajar genjang (4 titik). */
type Piece = readonly Point[];

/**
 * Figur preset dalam koordinat lokal (y ke bawah): perahu layar, kucing
 * duduk, bebek, kelinci, dan ikan. Tiap figur hanya 9–11 keping besar yang
 * saling menempel, jadi siluetnya terbaca sebelum celah spread dibuka.
 * Urutan keping sekaligus urutan warna (berputar tiap 5), dan keping yang
 * bersebelahan tidak pernah berbagi warna yang sama.
 */
const FIGURES: readonly (readonly Piece[])[] = [
	// Perahu layar: dua layar, tiang, bendera, lambung, dua gelombang.
	[
		[
			[-0.15, -1.7],
			[-0.15, 0.35],
			[-1.35, 0.35]
		],
		[
			[0.15, -1.25],
			[0.15, 0.35],
			[1.15, 0.35]
		],
		[
			[-0.08, -1.85],
			[0.08, -1.85],
			[0.08, 0.55],
			[-0.08, 0.55]
		],
		[
			[0.08, -1.85],
			[0.68, -1.66],
			[0.08, -1.48]
		],
		[
			[-1.5, 0.6],
			[-0.5, 0.6],
			[-0.95, 1.25]
		],
		[
			[-0.5, 0.6],
			[-0.5, 1.25],
			[-0.95, 1.25]
		],
		[
			[-0.5, 0.6],
			[0.5, 0.6],
			[0.5, 1.25],
			[-0.5, 1.25]
		],
		[
			[0.5, 0.6],
			[1.5, 0.6],
			[0.95, 1.25]
		],
		[
			[0.5, 0.6],
			[0.95, 1.25],
			[0.5, 1.25]
		],
		[
			[-1.4, 1.58],
			[-0.25, 1.58],
			[-0.55, 1.84],
			[-1.7, 1.84]
		],
		[
			[0.15, 1.58],
			[1.35, 1.58],
			[1.05, 1.84],
			[-0.15, 1.84]
		]
	],
	// Kucing duduk menghadap depan: telinga, kepala belah ketupat, badan,
	// kaki depan, ekor melingkar di samping.
	[
		[
			[-0.82, -1.56],
			[-0.66, -0.8],
			[-0.16, -1.14]
		],
		[
			[0.82, -1.56],
			[0.66, -0.8],
			[0.16, -1.14]
		],
		[
			[-0.78, -0.7],
			[0, -1.24],
			[0, -0.12]
		],
		[
			[0.78, -0.7],
			[0, -1.24],
			[0, -0.12]
		],
		[
			[-0.34, -0.2],
			[-1.1, 1.35],
			[-0.34, 1.35]
		],
		[
			[-0.34, -0.2],
			[0.34, -0.2],
			[0.34, 1.35],
			[-0.34, 1.35]
		],
		[
			[0.34, -0.2],
			[1.1, 1.35],
			[0.34, 1.35]
		],
		[
			[-0.27, 0.48],
			[-0.05, 0.48],
			[-0.05, 1.35],
			[-0.27, 1.35]
		],
		[
			[0.05, 0.48],
			[0.27, 0.48],
			[0.27, 1.35],
			[0.05, 1.35]
		],
		[
			[0.72, 1.35],
			[1.5, 1.35],
			[1.74, 1.0],
			[0.96, 1.0]
		],
		[
			[1.5, 1.35],
			[1.74, 1.0],
			[1.92, 1.35]
		]
	],
	// Bebek berenang: ekor terangkat, badan, sayap, leher miring, kepala,
	// paruh, dua gelombang air.
	[
		[
			[-1.6, -0.42],
			[-0.75, 0.05],
			[-1.25, 0.55]
		],
		[
			[-1.05, 0.08],
			[-0.3, 0.02],
			[-0.62, 0.82]
		],
		[
			[-0.3, 0.02],
			[-0.3, 0.82],
			[-0.62, 0.82]
		],
		[
			[-0.3, 0.02],
			[0.42, 0.02],
			[0.42, 0.82],
			[-0.3, 0.82]
		],
		[
			[0.42, 0.02],
			[0.92, 0.42],
			[0.42, 0.82]
		],
		[
			[-0.72, 0.18],
			[0.28, 0.18],
			[-0.2, 0.68]
		],
		[
			[0.45, 0.35],
			[0.9, -0.65],
			[1.22, -0.51],
			[0.77, 0.49]
		],
		[
			[0.66, -1.02],
			[1.4, -1.02],
			[1.26, -0.46],
			[0.52, -0.46]
		],
		[
			[1.4, -0.92],
			[1.98, -0.7],
			[1.3, -0.52]
		],
		[
			[-1.35, 1.14],
			[-0.2, 1.14],
			[-0.5, 1.4],
			[-1.65, 1.4]
		],
		[
			[0.2, 1.14],
			[1.4, 1.14],
			[1.1, 1.4],
			[-0.1, 1.4]
		]
	],
	// Kelinci duduk menyamping: dua telinga panjang, badan segitiga besar,
	// dada, kepala, moncong, kaki depan, kaki belakang, ekor.
	[
		[
			[0.12, -0.9],
			[-0.38, -1.9],
			[-0.06, -1.98],
			[0.44, -0.98]
		],
		[
			[0.48, -0.88],
			[0.14, -1.92],
			[0.46, -1.96],
			[0.8, -0.92]
		],
		[
			[-1.25, 1.32],
			[0.1, 1.32],
			[-0.2, -0.4]
		],
		[
			[-0.2, -0.4],
			[0.35, -0.15],
			[0.45, 1.3],
			[-0.1, 1.05]
		],
		[
			[0.05, -0.95],
			[0.8, -0.8],
			[0.62, -0.2],
			[-0.13, -0.35]
		],
		[
			[0.8, -0.8],
			[1.28, -0.52],
			[0.62, -0.2]
		],
		[
			[0.28, 0.45],
			[0.54, 0.45],
			[0.54, 1.32],
			[0.28, 1.32]
		],
		[
			[0, 1.32],
			[1.05, 1.32],
			[1.22, 1.04],
			[0.17, 1.04]
		],
		[
			[-0.95, 0.65],
			[-1.5, 1.02],
			[-1.15, 1.32]
		]
	],
	// Ikan: ekor bercabang dua segitiga, badan belah ketupat empat segitiga,
	// sirip atas, sirip bawah, sirip dada.
	[
		[
			[-0.75, 0],
			[-1.8, -0.95],
			[-1.25, 0]
		],
		[
			[-0.75, 0],
			[-1.25, 0],
			[-1.8, 0.95]
		],
		[
			[-0.75, 0],
			[0.15, -0.78],
			[0.35, 0]
		],
		[
			[0.15, -0.78],
			[1.45, 0],
			[0.35, 0]
		],
		[
			[-0.75, 0],
			[0.35, 0],
			[0.15, 0.78]
		],
		[
			[0.35, 0],
			[1.45, 0],
			[0.15, 0.78]
		],
		[
			[-0.15, -0.58],
			[0.3, -1.15],
			[0.65, -0.38]
		],
		[
			[-0.05, 0.62],
			[0.38, 1.05],
			[0.68, 0.36]
		],
		[
			[0.25, 0.02],
			[0.9, 0.02],
			[0.55, 0.5]
		]
	]
];

/** Satu figur tangram besar di tengah kanvas; seed memilih figur, arah hadap, dan putaran warna. */
const tangram: PatternModule = {
	id: 'tangram',
	name: 'Tangram',
	category: 'geometry',
	params: { size: SIZE, spread: SPREAD, angle: ANGLE },
	// Figur memenuhi thumbnail dan celahnya rapat supaya siluet terbaca kecil.
	thumbParams: { size: 0.88, spread: 0.04, angle: 0 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const angle = (Number(params.angle) * Math.PI) / 180;
		// Seed: figur, cermin kiri-kanan, dan titik awal putaran warna.
		const figure = FIGURES[Math.floor(rng() * FIGURES.length)];
		const flip = rng() < 0.5 ? -1 : 1;
		const colorOffset = Math.floor(rng() * COLORS);

		// Kotak pembatas figur menentukan pusat dan skala pasnya.
		let minX = Infinity;
		let maxX = -Infinity;
		let minY = Infinity;
		let maxY = -Infinity;
		for (const piece of figure) {
			for (const [x, y] of piece) {
				minX = Math.min(minX, x);
				maxX = Math.max(maxX, x);
				minY = Math.min(minY, y);
				maxY = Math.max(maxY, y);
			}
		}
		const centerX = (minX + maxX) / 2;
		const centerY = (minY + maxY) / 2;
		const boxW = maxX - minX;
		const boxH = maxY - minY;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		// Skala memperhitungkan kotak hasil rotasi dan pelebaran spread,
		// jadi figur utuh selalu muat dengan sisa margin (1 - size).
		const rotatedW = Math.abs(boxW * cos) + Math.abs(boxH * sin);
		const rotatedH = Math.abs(boxW * sin) + Math.abs(boxH * cos);
		const scale = (Math.min(width / rotatedW, height / rotatedH) * size) / (1 + spread * 0.9);

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < figure.length; i++) {
			const piece = figure[i];
			// Pusat keping: spread menggesernya menjauhi pusat figur sambil
			// menyusutkan keping ke pusatnya, membuka celah antar keping
			// tanpa mengacak siluet. Spread 0 = keping menempel rapat.
			let cx = 0;
			let cy = 0;
			for (const [x, y] of piece) {
				cx += x / piece.length;
				cy += y / piece.length;
			}
			const movedX = centerX + (cx - centerX) * (1 + spread * 0.9);
			const movedY = centerY + (cy - centerY) * (1 + spread * 0.9);
			const shrink = 1 - spread * 0.55;
			const points = piece
				.map(([x, y]) => {
					const localX = (movedX + (x - cx) * shrink - centerX) * flip;
					const localY = movedY + (y - cy) * shrink - centerY;
					const px = width / 2 + (localX * cos - localY * sin) * scale;
					const py = height / 2 + (localX * sin + localY * cos) * scale;
					return `${num(px)},${num(py)}`;
				})
				.join(' ');
			out += el('polygon', { points, fill: colors[(i + colorOffset) % COLORS] });
		}
		return out;
	}
};

export default tangram;
