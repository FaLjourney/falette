import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.25, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;

// Lapangan dalam satuan lokal: lebar ganda 100, panjang 216,7 (proporsi
// 23,77 × 10,97 m). Garis tunggal di y=±37,5, garis servis di x=±58,3.
const HALF_LENGTH = 108.35;
const HALF_WIDTH = 50;
const SINGLES = 37.5;
const SERVICE = 58.3;
const APRON_X = 128;
const APRON_Y = 71;

/** Lapangan tenis dari atas: bidang warna, garis tegas, net tengah, bola tersebar. */
const tennisCourt: PatternModule = {
	id: 'tennis-court',
	name: 'Tennis Court',
	category: 'geometry',
	params: { size: SIZE, spread: SPREAD, drift: DRIFT },
	thumbParams: { size: 1.05, spread: 0.65, drift: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const drift = Number(params.drift);

		// Seed: arah & besar kemiringan, geseran pusat, diagonal kotak servis
		// yang diwarnai, lalu posisi/ukuran tiap bola.
		const tiltSign = rng() < 0.5 ? -1 : 1;
		const tilt = tiltSign * (0.35 + rng() * 0.65) * drift * 26;
		const offsetX = (rng() * 2 - 1) * drift * Math.min(width, height) * 0.07;
		const offsetY = (rng() * 2 - 1) * drift * Math.min(width, height) * 0.07;
		const flipDiagonal = rng() < 0.5;

		// Sumbu panjang lapangan mengikuti sisi panjang kanvas agar terbaca
		// di ponsel (tegak) maupun desktop (mendatar); drift memiringkannya.
		const portrait = height > width;
		const fit = portrait
			? Math.min(width / (APRON_Y * 2), height / (APRON_X * 2))
			: Math.min(width / (APRON_X * 2), height / (APRON_Y * 2));
		const scale = fit * size;
		const angle = (portrait ? 90 : 0) + tilt;
		const cx = width / 2 + offsetX;
		const cy = height / 2 + offsetY;
		const transform =
			`translate(${num(cx)} ${num(cy)}) rotate(${num(angle)}) ` + `scale(${scale.toFixed(4)})`;

		let court = '';
		// Bayangan bidang luar, lalu apron (area lari) dan permukaan main.
		court += el('rect', {
			x: -APRON_X + 5,
			y: -APRON_Y + 5,
			width: APRON_X * 2,
			height: APRON_Y * 2,
			rx: 7,
			fill: colors[3],
			'fill-opacity': 0.28
		});
		court += el('rect', {
			x: -APRON_X,
			y: -APRON_Y,
			width: APRON_X * 2,
			height: APRON_Y * 2,
			rx: 7,
			fill: colors[0]
		});
		court += el('rect', {
			x: -HALF_LENGTH,
			y: -HALF_WIDTH,
			width: HALF_LENGTH * 2,
			height: HALF_WIDTH * 2,
			fill: colors[1]
		});
		// Lorong ganda di kedua sisi.
		for (const side of [-1, 1]) {
			court += el('rect', {
				x: -HALF_LENGTH,
				y: side < 0 ? -HALF_WIDTH : SINGLES,
				width: HALF_LENGTH * 2,
				height: HALF_WIDTH - SINGLES,
				fill: colors[2]
			});
		}
		// Dua kotak servis diagonal diberi bidang aksen tembus pandang.
		for (const side of [-1, 1]) {
			const top = side < 0 !== flipDiagonal;
			court += el('rect', {
				x: side < 0 ? -SERVICE : 0,
				y: top ? -SINGLES : 0,
				width: SERVICE,
				height: SINGLES,
				fill: colors[2],
				'fill-opacity': 0.55
			});
		}

		// Garis putih tegas memakai warna latar agar kontras di kedua varian.
		const line = { stroke: background, 'stroke-width': 2.3, fill: 'none' };
		court += el('rect', {
			x: -HALF_LENGTH,
			y: -HALF_WIDTH,
			width: HALF_LENGTH * 2,
			height: HALF_WIDTH * 2,
			...line
		});
		for (const side of [-1, 1]) {
			court += el('line', {
				x1: -HALF_LENGTH,
				y1: side * SINGLES,
				x2: HALF_LENGTH,
				y2: side * SINGLES,
				...line
			});
			court += el('line', {
				x1: side * SERVICE,
				y1: -SINGLES,
				x2: side * SERVICE,
				y2: SINGLES,
				...line
			});
			// Tanda tengah pada garis belakang.
			court += el('line', {
				x1: side * HALF_LENGTH,
				y1: 0,
				x2: side * (HALF_LENGTH - 7),
				y2: 0,
				...line
			});
		}
		court += el('line', { x1: -SERVICE, y1: 0, x2: SERVICE, y2: 0, ...line });

		// Net di tengah: pita gelap melampaui garis ganda, anyaman tipis,
		// pita atas terang, dan tiang di kedua ujung.
		court += el('rect', { x: -3, y: -59, width: 6, height: 118, fill: colors[3] });
		for (let y = -52; y <= 52; y += 8) {
			court += el('line', {
				x1: -3,
				y1: y,
				x2: 3,
				y2: y,
				stroke: background,
				'stroke-width': 0.8,
				'stroke-opacity': 0.45
			});
		}
		court += el('line', {
			x1: 0,
			y1: -59,
			x2: 0,
			y2: 59,
			stroke: background,
			'stroke-width': 1.6
		});
		for (const side of [-1, 1]) {
			court += el('circle', {
				cx: 0,
				cy: side * 59,
				r: 3.4,
				fill: colors[3],
				stroke: background,
				'stroke-width': 1.4
			});
		}

		// Bola tersebar: spread mengatur jumlah sekaligus jangkauan sebarnya.
		const ballCount = Math.round(3 + spread * 17);
		const reach = 0.4 + spread * 0.6;
		for (let i = 0; i < ballCount; i++) {
			const bx = (rng() * 2 - 1) * (APRON_X - 10) * reach;
			const by = (rng() * 2 - 1) * (APRON_Y - 10) * reach;
			const r = 4.4 + rng() * 2.4;
			court += el('circle', {
				cx: bx,
				cy: by,
				r,
				fill: colors[4],
				stroke: background,
				'stroke-width': 1.3
			});
			const seam =
				`M ${num(bx - r * 0.72)} ${num(by - r * 0.72)} ` +
				`Q ${num(bx + r * 0.25)} ${num(by)} ${num(bx - r * 0.72)} ${num(by + r * 0.72)}`;
			court += el('path', {
				d: seam,
				fill: 'none',
				stroke: background,
				'stroke-width': 1.1
			});
		}

		return el('rect', { width, height, fill: background }) + el('g', { transform }, court);
	}
};

export default tennisCourt;
