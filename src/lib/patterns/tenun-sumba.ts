import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.65, max: 1.2, step: 0.05, default: 1 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Kanal RGB warna `#rrggbb`. */
function rgb(hex: string): [number, number, number] {
	return [
		parseInt(hex.slice(1, 3), 16),
		parseInt(hex.slice(3, 5), 16),
		parseInt(hex.slice(5, 7), 16)
	];
}

function luminance(hex: string): number {
	const [r, g, b] = rgb(hex);
	return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Seberapa merah sebuah warna dibanding kanal hijau-birunya. */
function redness(hex: string): number {
	const [r, g, b] = rgb(hex);
	return r - (g + b) / 2;
}

/** Subpath poligon dari titik-titik kotak satuan figur (x -50..50). */
function poly(points: readonly (readonly [number, number])[]): string {
	return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join('') + 'Z';
}

/** Subpath belah ketupat kecil: mata, bintik rusa, dan motif pengisi. */
function diamond(cx: number, cy: number, rx: number, ry: number): string {
	return poly([
		[cx, cy - ry],
		[cx + rx, cy],
		[cx, cy + ry],
		[cx - rx, cy]
	]);
}

interface Roles {
	indigo: string;
	red: string;
	figure: string;
	accent: string;
	detail: string;
}

/**
 * Kuda stilasi menghadap kanan dalam kotak satuan 100x69: badan, leher,
 * dan kepala satu siluet bersudut seperti figur ikat Sumba, surai dan
 * ekor mengalir, pelana berlian di punggung, kaki jauh lebih gelap.
 */
function horseGroup(roles: Roles, mane: string, saddle: string): string {
	const farLegs =
		poly([
			[11, 8],
			[18, 8],
			[17, 33],
			[11, 33]
		]) +
		poly([
			[-19, 9],
			[-12, 9],
			[-13, 33],
			[-19, 33]
		]);
	const tail = poly([
		[-35, -16],
		[-46, -11],
		[-50, 1],
		[-47, 16],
		[-42, 21],
		[-40, 8],
		[-36, -1],
		[-33, -9]
	]);
	const body = poly([
		[-36, -15],
		[14, -17],
		[24, -20],
		[30, -29],
		[31, -35],
		[35, -30],
		[41, -26],
		[50, -17],
		[50, -12],
		[43, -11],
		[38, -7],
		[33, -3],
		[29, 3],
		[27, 9],
		[23, 11],
		[-2, 14],
		[-24, 12],
		[-33, 10],
		[-37, 2],
		[-38, -6]
	]);
	const nearLegs =
		poly([
			[19, 9],
			[26, 9],
			[25, 23],
			[26, 33],
			[19, 33],
			[19, 23]
		]) +
		poly([
			[-31, 9],
			[-23, 9],
			[-24, 20],
			[-21, 33],
			[-28, 33],
			[-30, 20]
		]);
	// Surai berundak mengikuti tepi atas leher, seperti tepi motif ikat.
	const manePath = poly([
		[15, -17],
		[20, -21],
		[19, -24],
		[24, -27],
		[24, -30],
		[30, -35],
		[36, -31],
		[29, -20],
		[23, -12]
	]);
	const blanket = poly([
		[-11, -16],
		[7, -16],
		[9, 1],
		[-13, 1]
	]);
	return (
		el('path', { d: farLegs, fill: roles.detail }) +
		el('path', { d: tail, fill: mane }) +
		el('path', { d: body, fill: roles.figure }) +
		el('path', { d: nearLegs, fill: roles.figure }) +
		el('path', { d: manePath, fill: mane }) +
		el('path', { d: blanket, fill: saddle }) +
		el('path', { d: diamond(-2, -7, 5, 6), fill: roles.figure }) +
		el('path', { d: diamond(-2, -7, 2, 2.6), fill: mane })
	);
}

/**
 * Rusa stilasi menghadap kanan dalam kotak satuan 100x81: badan lebih
 * ramping dan kaki lebih panjang dari kuda, leher tegak, tanduk bercabang
 * dua lapis, ekor pendek terangkat, dan bintik di badan (digambar terpisah
 * sewarna lajur supaya terbaca sebagai lubang motif).
 */
function deerGroup(roles: Roles, collar: string): string {
	const farLegs =
		poly([
			[9, 7],
			[14, 7],
			[13, 34],
			[9, 34]
		]) +
		poly([
			[-18, 8],
			[-13, 8],
			[-14, 34],
			[-18, 34]
		]);
	const farAntler = 'M34 -28L30 -38M32 -34L24 -38';
	const nearAntler = 'M29 -29L24 -40M26 -35L17 -38M24 -40L21 -47M25 -37L30 -43';
	const tail = poly([
		[-34, -12],
		[-43, -17],
		[-39, -3],
		[-33, -4]
	]);
	const body = poly([
		[-34, -11],
		[10, -13],
		[20, -14],
		[27, -26],
		[30, -29],
		[36, -27],
		[44, -20],
		[45, -16],
		[38, -15],
		[34, -11],
		[29, -5],
		[25, 2],
		[23, 7],
		[18, 9],
		[-18, 10],
		[-30, 7],
		[-35, -2]
	]);
	const ear = poly([
		[27, -27],
		[21, -30],
		[24, -22]
	]);
	const nearLegs =
		poly([
			[15, 8],
			[20, 8],
			[19, 34],
			[15, 34]
		]) +
		poly([
			[-27, 8],
			[-21, 8],
			[-22, 20],
			[-20, 34],
			[-25, 34],
			[-27, 20]
		]);
	const collarPath = poly([
		[19, -13],
		[27, -7],
		[24, 0],
		[16, -6]
	]);
	return (
		el('path', { d: farLegs, fill: roles.detail }) +
		el('path', {
			d: farAntler,
			fill: 'none',
			stroke: roles.detail,
			'stroke-width': 3,
			'stroke-linecap': 'round'
		}) +
		el('path', { d: tail, fill: collar }) +
		el('path', { d: body, fill: roles.figure }) +
		el('path', { d: nearLegs, fill: roles.figure }) +
		el('path', { d: ear, fill: collar }) +
		el('path', {
			d: nearAntler,
			fill: 'none',
			stroke: roles.figure,
			'stroke-width': 3.4,
			'stroke-linecap': 'round'
		}) +
		el('path', { d: collarPath, fill: collar })
	);
}

/**
 * Tenun Sumba: lajur horizontal bergantian dasar indigo dan merah — peran
 * warna dipilah dari palet (tergelap jadi indigo, paling merah jadi lajur
 * merah, terterang jadi figur) — dengan deretan kuda dan rusa stilasi
 * bergantian baris dan arah hadap, diapit garis tepi dan deret belah
 * ketupat kecil seperti bidang kain ikat.
 */
const tenunSumba: PatternModule = {
	id: 'tenun-sumba',
	name: 'Tenun Sumba',
	category: 'tiles-textiles',
	params: { layers: LAYERS, density: DENSITY, size: SIZE },
	// Lajur dan figur lebih sedikit tapi lebih besar supaya siluet kuda
	// dan tanduk rusa tetap terbaca di thumbnail pemilih.
	thumbParams: { layers: 4, density: 4, size: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(clamp(Number(params.layers), LAYERS.min, LAYERS.max));
		const density = clamp(Number(params.density), DENSITY.min, DENSITY.max);
		const size = clamp(Number(params.size), SIZE.min, SIZE.max);

		// Peran warna dari palet, bukan urutannya: kesan indigo-merah
		// berfigur terang bertahan di palet apa pun.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const middle = sorted.slice(1, 4);
		const red = middle.reduce((best, c) => (redness(c) > redness(best) ? c : best), middle[0]);
		const rest = middle.filter((c) => c !== red);
		// Warna kembar di palet bisa membuat filter di atas membuang dua
		// entri; jatuhkan ke urutan terang-gelap bila itu terjadi.
		const detail = rest.length === 2 ? rest[0] : sorted[1];
		const accent = rest.length === 2 ? rest[1] : sorted[3];
		const roles: Roles = {
			indigo: sorted[0],
			red,
			figure: sorted[4],
			accent,
			detail
		};

		// Seed: spesies baris pertama, arah hadap awal, geseran deret
		// antarbaris, dan pertukaran warna surai/pelana.
		const speciesStart = rng() < 0.5 ? 0 : 1;
		const dirStart = rng() < 0.5 ? 1 : -1;
		const rowShift = (0.25 + rng() * 0.25) * (rng() < 0.5 ? 1 : -1);
		const swap = rng() < 0.5;
		const mane = swap ? roles.detail : roles.accent;
		const saddle = swap ? roles.accent : roles.detail;

		const bandH = height / layers;
		// Kolom mengikuti rasio kanvas dan tinggi lajur supaya figur
		// berukuran sebanding di ponsel tegak maupun desktop lebar;
		// density menggesernya lebih rapat atau lebih renggang.
		const cols = Math.round(clamp((width / (bandH * 1.05)) * (density / 6), 2, 36));
		const cellW = width / cols;
		// Lebar figur dibatasi sel dan tinggi lajur (tanduk rusa paling
		// tinggi) supaya deret tak saling menimpa atau menyeberang lajur.
		const figW = Math.min(Math.min(cellW * 0.96, bandH * 1.3) * size, cellW * 1.12, bandH * 1.18);
		const s = figW / 100;

		const horse = horseGroup(roles, mane, saddle);
		const deer = deerGroup(roles, saddle);
		// ID di-hash dari isi defs-nya sendiri supaya SVG sehalaman
		// (thumbnail terang/gelap) tidak saling meminjam definisi.
		const idBase = `tenun-sumba-${hashSeed(horse + deer).toString(36)}`;

		let out = el('rect', { width, height, fill: background });
		out += el(
			'defs',
			{},
			el('g', { id: `${idBase}-kuda` }, horse) + el('g', { id: `${idBase}-rusa` }, deer)
		);

		// Bidang lajur digabung per warna jadi dua elemen path.
		let indigoBands = '';
		let redBands = '';
		for (let row = 0; row < layers; row++) {
			const band = `M0 ${num(row * bandH)}H${num(width)}V${num((row + 1) * bandH)}H0Z`;
			if (row % 2 === 0) indigoBands += band;
			else redBands += band;
		}
		out += el('path', { d: indigoBands, fill: roles.indigo });
		if (redBands) out += el('path', { d: redBands, fill: roles.red });

		// Garis tepi di tiap batas lajur plus deret belah ketupat kecil
		// di bawahnya, bergantian warna aksen dan detail.
		const stripeH = Math.max(1.5, bandH * 0.018);
		let stripes = '';
		let diamondsAccent = '';
		let diamondsDetail = '';
		const diamondStep = cellW / 2;
		const diamondR = Math.min(bandH * 0.045, diamondStep * 0.22);
		for (let row = 0; row <= layers; row++) {
			const y = row * bandH;
			stripes += `M0 ${num(y - stripeH / 2)}H${num(width)}V${num(y + stripeH / 2)}H0Z`;
		}
		for (let row = 0; row < layers; row++) {
			const cy = row * bandH + bandH * 0.13;
			const offset = row % 2 === 0 ? 0 : diamondStep / 2;
			for (let x = offset; x <= width + diamondStep; x += diamondStep) {
				const d = diamond(x, cy, diamondR, diamondR * 1.35);
				if (Math.round(x / diamondStep) % 2 === 0) diamondsAccent += d;
				else diamondsDetail += d;
			}
		}
		out += el('path', { d: stripes, fill: roles.accent });
		out += el('path', { d: diamondsAccent, fill: roles.accent });
		out += el('path', { d: diamondsDetail, fill: roles.detail });

		// Deretan figur: spesies dan arah hadap bergantian tiap baris,
		// baris ganjil bergeser sebagian sel. Mata kuda, lubang hidung,
		// mata dan bintik rusa digambar sewarna lajur di atas figur.
		let uses = '';
		let fillers = '';
		let marksIndigo = '';
		let marksRed = '';
		const fillerR = Math.min(bandH * 0.05, cellW * 0.07);
		for (let row = 0; row < layers; row++) {
			const isHorse = (row + speciesStart) % 2 === 0;
			const dir = row % 2 === 0 ? dirStart : -dirStart;
			const cy = row * bandH + bandH * 0.56;
			const shift = row % 2 === 0 ? 0 : rowShift * cellW;
			const marks: [number, number, number][] = isHorse
				? [
						[38, -22, 1.9],
						[47, -15, 1.3]
					]
				: [
						[36, -22, 1.7],
						[-18, -4, 2.2],
						[-6, -7, 2.2],
						[4, -3, 2.2],
						[-12, 2, 2]
					];
			for (let col = -1; col <= cols; col++) {
				const cx = (col + 0.5) * cellW + shift;
				uses += el('use', {
					href: `#${idBase}-${isHorse ? 'kuda' : 'rusa'}`,
					transform: `translate(${num(cx)} ${num(cy)}) scale(${num(dir * s)} ${num(s)})`
				});
				let markPath = '';
				for (const [mx, my, mr] of marks) {
					markPath += diamond(cx + dir * mx * s, cy + my * s, mr * s, mr * 1.3 * s);
				}
				if (row % 2 === 0) marksIndigo += markPath;
				else marksRed += markPath;
				// Belah ketupat pengisi di celah antarfigur.
				fillers += diamond(cx + cellW / 2, cy, fillerR, fillerR * 1.4);
			}
		}
		out += el('path', { d: fillers, fill: roles.accent, 'fill-opacity': 0.85 });
		out += uses;
		out += el('path', { d: marksIndigo, fill: roles.indigo });
		if (marksRed) out += el('path', { d: marksRed, fill: roles.red });
		return out;
	}
};

export default tenunSumba;
