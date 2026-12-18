import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 6 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.2, step: 0.05, default: 1 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.01,
	max: 0.09,
	step: 0.005,
	default: 0.035
};

const COLORS = 5;

/**
 * Subpath poligon dengan tepi berundak: tiap sisi miring diganti tangga
 * mendatar-menurun (perintah H/V), meniru tepi motif ikat yang terbentuk
 * dari benang lungsi dan pakan, bukan garis diagonal mulus.
 */
function steppedPath(
	points: readonly (readonly [number, number])[],
	step: number,
	maxSteps: number
): string {
	let d = `M${num(points[0][0])} ${num(points[0][1])}`;
	for (let i = 0; i < points.length; i++) {
		const [x1, y1] = points[i];
		const [x2, y2] = points[(i + 1) % points.length];
		const n = Math.min(
			maxSteps,
			Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / step))
		);
		// Arah langkah pertama bergantian per kuadran supaya undakan di
		// sisi seberang adalah cerminnya, bukan putaran pinwheel.
		const horizontalFirst = x2 - x1 > 0 === y2 - y1 > 0;
		for (let k = 1; k <= n; k++) {
			const xk = x1 + ((x2 - x1) * k) / n;
			const yk = y1 + ((y2 - y1) * k) / n;
			// Ujung sisi terakhir adalah titik awal; penutup Z melengkapi
			// undakan terakhir ke sana.
			const last = k === n && i === points.length - 1;
			if (horizontalFirst) {
				d += `H${num(xk)}`;
				if (!last) d += `V${num(yk)}`;
			} else {
				d += `V${num(yk)}`;
				if (!last) d += `H${num(xk)}`;
			}
		}
	}
	return `${d}Z`;
}

/**
 * Bintang delapan khatam: dua bujur sangkar bertumpuk, satu diputar 45
 * derajat, sehingga lekuk antar-ujungnya di 0,765 jari-jari luar.
 */
function starPoints(r: number): [number, number][] {
	const points: [number, number][] = [];
	for (let k = 0; k < 16; k++) {
		const angle = (k * Math.PI) / 8 - Math.PI / 2;
		const radius = k % 2 === 0 ? r : r * 0.765;
		points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
	}
	return points;
}

/** Belah ketupat berundak untuk kelopak bunga dan titik aksen. */
function diamondPath(cx: number, cy: number, r: number, step: number, maxSteps = 2): string {
	return steppedPath(
		[
			[cx, cy - r],
			[cx + r, cy],
			[cx, cy + r],
			[cx - r, cy]
		],
		step,
		maxSteps
	);
}

/** Subpath lingkaran kecil untuk inti motif. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)} ${num(cy)} A${num(r)} ${num(r)} 0 1 0 ${num(cx + r)} ${num(cy)} ` +
		`A${num(r)} ${num(r)} 0 1 0 ${num(cx - r)} ${num(cy)} Z`
	);
}

/**
 * Gringsing Tenganan, ikat ganda Bali: bintang delapan berlapis tersusun
 * dalam grid presisi, bunga kecil empat kelopak di titik temu antar-
 * bintang, dan titik belah ketupat di tengah tiap sisi sel. Semua tepi
 * motif berundak mengikuti benang tenun, di atas anyaman latar yang halus.
 */
const gringsing: PatternModule = {
	id: 'gringsing',
	name: 'Gringsing',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Bintang lebih besar dan garis lebih tebal di thumbnail supaya delapan
	// ujung dan bunga selanya tetap terbaca kecil.
	thumbParams: { density: 4, size: 1.05, thickness: 0.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.max(1, Number(params.density));
		const size = Number(params.size);
		const thickness = Number(params.thickness);
		// Sel dibatasi dari luas kanvas supaya motif tetap wajar pada
		// ukuran ekstrem (mis. sangat tinggi), bukan hanya dari lebar.
		const cell = Math.max(width / density, Math.sqrt((width * height) / 240));
		const cols = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / cell) + 1;
		const startX = (width - (cols - 1) * cell) / 2;
		const startY = (height - (rows - 1) * cell) / 2;
		const radius = cell * 0.44 * size;
		const stroke = Math.max(0.5, cell * thickness);
		// Undakan tepi mengikuti ketebalan garis: garis tebal, undakan kasar
		// seperti benang besar; garis tipis, undakan halus.
		const step = Math.max(1.2, cell * (0.02 + thickness * 0.45));

		// Seed: rotasi peran warna, fase papan catur antar-bintang, dan
		// bentuk inti bintang (belah ketupat atau bintang kecil).
		const offset = Math.floor(rng() * COLORS);
		const phase = rng() < 0.5 ? 0 : 1;
		const diamondCore = rng() < 0.5;
		const pick = (i: number) => colors[(i + offset) % COLORS];
		const starA = pick(0);
		const starB = pick(1);
		const line = pick(2);
		const flower = pick(3);
		const accent = pick(4);

		// Anyaman latar: garis lungsi-pakan sangat tipis sewarna garis,
		// digabung jadi satu path supaya elemen tetap segelintir.
		const weave = Math.max(5, cell / 11, Math.max(width, height) / 260);
		let ground = '';
		for (let x = weave / 2; x < width; x += weave) {
			ground += `M${num(x)} 0V${num(height)}`;
		}
		for (let y = weave / 2; y < height; y += weave) {
			ground += `M0 ${num(y)}H${num(width)}`;
		}

		// Motif didefinisikan sekali di defs pada titik asal — bintang dua
		// varian papan catur dan bunga sela — lalu tiap sel cukup satu
		// <use> bertransformasi. ID di-hash dari isi defs-nya sendiri,
		// jadi SVG sehalaman seperti thumbnail terang/gelap tidak saling
		// meminjam definisi yang berbeda.
		const outerD = steppedPath(starPoints(radius), step, 4);
		const innerD = steppedPath(starPoints(radius * 0.7), step, 3);
		const coreD = diamondCore
			? diamondPath(0, 0, radius * 0.34, step, 4)
			: steppedPath(starPoints(radius * 0.4), step, 3);
		const dotD =
			diamondPath(cell / 2, 0, cell * 0.038, step) + diamondPath(0, cell / 2, cell * 0.038, step);
		const starMotif = (outer: string, inner: string) =>
			el('path', {
				d: outerD,
				fill: outer,
				stroke: line,
				'stroke-width': stroke,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: innerD,
				fill: inner,
				stroke: line,
				'stroke-width': stroke * 0.55,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: coreD,
				fill: accent,
				stroke: line,
				'stroke-width': stroke * 0.55,
				'stroke-linejoin': 'miter'
			}) +
			el('path', { d: circlePath(0, 0, radius * 0.11), fill: background }) +
			el('path', {
				d: dotD,
				fill: accent,
				stroke: line,
				'stroke-width': stroke * 0.4,
				'stroke-linejoin': 'miter'
			});

		const petalScale = Math.min(size, 1.1);
		let petalD = '';
		for (const [dx, dy] of [
			[0, -1],
			[1, 0],
			[0, 1],
			[-1, 0]
		] as const) {
			petalD += diamondPath(
				dx * cell * 0.115 * petalScale,
				dy * cell * 0.115 * petalScale,
				cell * 0.075 * petalScale,
				step
			);
		}
		const flowerMotif =
			el('path', {
				d: petalD,
				fill: flower,
				stroke: line,
				'stroke-width': stroke * 0.5,
				'stroke-linejoin': 'miter'
			}) +
			el('path', {
				d: circlePath(0, 0, cell * 0.045),
				fill: accent,
				stroke: line,
				'stroke-width': stroke * 0.4
			});

		const motifA = starMotif(starA, starB);
		const motifB = starMotif(starB, starA);
		const idBase = `gringsing-${hashSeed(motifA + motifB + flowerMotif).toString(36)}`;
		const defs =
			el('g', { id: `${idBase}-a` }, motifA) +
			el('g', { id: `${idBase}-b` }, motifB) +
			el('g', { id: `${idBase}-f` }, flowerMotif);
		// Posisi dibulatkan ke piksel utuh: selisihnya di bawah setengah
		// piksel, tapi transform-nya jauh lebih pendek.
		const use = (variant: string, x: number, y: number) =>
			el('use', {
				href: `#${idBase}-${variant}`,
				transform: `translate(${Math.round(x)} ${Math.round(y)})`
			});

		let out = el('rect', { width, height, fill: background });
		out += el('defs', {}, defs);
		out += el('path', {
			d: ground,
			fill: 'none',
			stroke: line,
			'stroke-width': Math.max(0.4, cell * 0.006),
			opacity: 0.1
		});
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Bintang tetangga menukar warna luar-dalam seperti papan
				// catur kain, grid-nya sendiri tetap presisi.
				const variant = (col + row + phase) % 2 === 1 ? 'b' : 'a';
				out += use(variant, startX + col * cell, startY + row * cell);
			}
		}
		// Bunga digambar terakhir supaya tetap utuh di sela bintang saat
		// ukuran motif besar dan ujungnya saling mendekat.
		for (let row = 0; row <= rows; row++) {
			for (let col = 0; col <= cols; col++) {
				out += use('f', startX + (col - 0.5) * cell, startY + (row - 0.5) * cell);
			}
		}
		return out;
	}
};

export default gringsing;
