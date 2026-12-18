import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 14, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.65, max: 1.35, step: 0.05, default: 1 };
const ANGLE: NumberParamDef = { type: 'number', min: 0, max: 60, step: 2, default: 36 };

const COLORS = 5;
/** Batas batu supaya elemen SVG tetap jauh di bawah 3000 di rasio ekstrem. */
const MAX_TILES = 420;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah muka dan mata batu. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Posisi mata dadu 0–6 dalam kotak satuan (-1..1), seperti muka domino asli. */
const PIPS: readonly (readonly (readonly [number, number])[])[] = [
	[],
	[[0, 0]],
	[
		[-1, -1],
		[1, 1]
	],
	[
		[-1, -1],
		[0, 0],
		[1, 1]
	],
	[
		[-1, -1],
		[1, -1],
		[-1, 1],
		[1, 1]
	],
	[
		[-1, -1],
		[1, -1],
		[0, 0],
		[-1, 1],
		[1, 1]
	],
	[
		[-1, -1],
		[1, -1],
		[-1, 0],
		[1, 0],
		[-1, 1],
		[1, 1]
	]
];

/** Satu lingkaran mata sebagai subpath, jadi semua mata sebatu satu elemen. */
function pipPath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)},${num(cy)}a${num(r)},${num(r)} 0 1,0 ${num(2 * r)},0` +
		`a${num(r)},${num(r)} 0 1,0 ${num(-2 * r)},0Z`
	);
}

/**
 * Batu domino berderet yang jatuh berurutan: tiap baris punya muka gelombang
 * jatuh sendiri — batu di belakangnya sudah rebah pada sudut penuh dan
 * bersandar ke tetangganya, tiga batu di muka gelombang sedang miring
 * bergradasi, sisanya masih tegak menunggu giliran. Arah jatuh berselang
 * tiap baris seperti ular, jadi geraknya mengalir ke bawah. Muka batu ivory
 * (warna terterang atau latar, mana yang lebih terang) dengan mata titik dua
 * sisi dan garis tengah warna tergelap; empat warna palet lain berputar
 * sebagai strip alas tiap batu (warna tergelap tidak ikut strip supaya mata
 * titik bawah tidak tenggelam di atasnya).
 */
const dominoes: PatternModule = {
	id: 'dominoes',
	name: 'Dominoes',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, angle: ANGLE },
	// Batu lebih sedikit dan lebih besar supaya mata titik dan gradasi
	// sudut jatuhnya tetap terbaca di thumbnail.
	thumbParams: { density: 5, size: 1.1, angle: 42 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const angle = Number(params.angle);
		// Seed: arah jatuh baris pertama dan titik awal putaran warna alas.
		const firstDir = rng() < 0.5 ? 1 : -1;
		const colorOffset = Math.floor(rng() * COLORS);

		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const ink = sorted[0];
		const face =
			luminance(background) > luminance(sorted[COLORS - 1]) ? background : sorted[COLORS - 1];

		// Jarak antar batu mengikuti sisi terpendek kanvas, jadi batu berukuran
		// sama wajar di ponsel tegak maupun desktop lebar; density mengatur
		// berapa batu melintasi sisi pendek itu.
		let pitch = Math.min(width, height) / density;
		let tileW = pitch * 0.58;
		let tileH = tileW * 2 * size;
		let rowPitch = tileH * 1.28;
		let cols = Math.max(2, Math.round(width / pitch));
		let rows = Math.max(1, Math.round(height / rowPitch));
		// Kanvas sangat memanjang: besarkan batu sampai jumlahnya muat,
		// bukan menumpuk ribuan elemen kecil. Diulang karena pembulatan
		// kolom/baris bisa menyisakan kelebihan sesudah sekali tumbuh.
		while (cols * rows > MAX_TILES) {
			const grow = Math.max(1.05, Math.sqrt((cols * rows) / MAX_TILES));
			pitch *= grow;
			tileW *= grow;
			tileH *= grow;
			rowPitch *= grow;
			cols = Math.max(2, Math.round(width / pitch));
			rows = Math.max(1, Math.round(height / rowPitch));
		}
		// Pitch aktual membagi kanvas rata, jadi semua baris utuh di dalam
		// bingkai (tidak ada batu terpotong setengah di tepi atas/bawah).
		const pitchX = width / cols;
		const pitchY = height / rows;
		const startX = pitchX / 2;
		const strokeW = clamp(tileW * 0.045, 1, 3);
		const pipR = Math.max(1.2, tileW * 0.085);
		const stripH = tileW * 0.17;

		let out = el('rect', { width, height, fill: background });

		// Garis tanah tiap baris: alas tempat batu berdiri dan rebah.
		const bases: number[] = [];
		for (let r = 0; r < rows; r++) {
			const base = (r + 1) * pitchY - (pitchY - tileH) * 0.45;
			bases.push(base);
			out += el('rect', {
				x: 0,
				y: base + tileW * 0.07,
				width,
				height: clamp(tileW * 0.035, 1, 3),
				fill: ink,
				'fill-opacity': 0.16
			});
		}

		for (let r = 0; r < rows; r++) {
			const dir = r % 2 === 0 ? firstDir : -firstDir;
			const base = bases[r];
			// Muka gelombang jatuh baris ini (dalam satuan batu dari sisi
			// asal jatuhnya), selalu di tengah baris supaya tiap baris
			// menampilkan batu tegak, miring, dan rebah sekaligus; seed
			// menggeser titik berhentinya.
			const front = cols * (0.3 + rng() * 0.4);

			// Urutan gambar: yang tegak dulu, yang rebah terakhir, supaya batu
			// yang bersandar menimpa tetangga yang disandarinya.
			const order = Array.from({ length: cols }, (_, i) => i).sort((a, b) => {
				const ta = clamp((front - a) / 3, 0, 1);
				const tb = clamp((front - b) / 3, 0, 1);
				return ta - tb;
			});

			// Nilai mata ditarik dalam urutan kolom tetap sebelum menggambar,
			// jadi seed tidak bergantung pada urutan gambar.
			const values: (readonly [number, number])[] = [];
			for (let i = 0; i < cols; i++) {
				let top = Math.floor(rng() * 7);
				const bottom = Math.floor(rng() * 7);
				if (top === 0 && bottom === 0) top = 1 + Math.floor(rng() * 6);
				values.push([top, bottom]);
			}

			for (const i of order) {
				// i dihitung dari sisi asal jatuh; kolom gambarnya dicerminkan
				// bila baris ini jatuh ke kiri.
				const col = dir === 1 ? i : cols - 1 - i;
				const cx = startX + col * pitchX;
				const x = cx - tileW / 2;
				const y = base - tileH;
				// Gradasi jatuh: 0 tegak di depan muka gelombang, penuh di
				// belakangnya, tiga batu transisi di antaranya (smoothstep).
				const t = clamp((front - i) / 3, 0, 1);
				const tilt = angle * t * t * (3 - 2 * t) * dir;
				const pivotX = dir === 1 ? x + tileW : x;
				const transform = `rotate(${num(tilt)} ${num(pivotX)} ${num(base)})`;
				const accent = sorted[1 + ((i + r + colorOffset) % (COLORS - 1))];

				out += el('rect', {
					x: x + tileW * 0.09,
					y: y + tileW * 0.09,
					width: tileW,
					height: tileH,
					rx: tileW * 0.12,
					fill: '#000000',
					'fill-opacity': 0.13,
					transform
				});
				out += el('rect', {
					x,
					y,
					width: tileW,
					height: tileH,
					rx: tileW * 0.12,
					fill: face,
					stroke: ink,
					'stroke-width': strokeW,
					'stroke-opacity': 0.6,
					transform
				});
				out += el('rect', {
					x: x + tileW * 0.07,
					y: base - stripH - tileW * 0.06,
					width: tileW * 0.86,
					height: stripH,
					rx: stripH / 2,
					fill: accent,
					transform
				});
				out += el('line', {
					x1: x + tileW * 0.15,
					y1: y + tileH / 2,
					x2: x + tileW * 0.85,
					y2: y + tileH / 2,
					stroke: ink,
					'stroke-width': clamp(tileW * 0.035, 1, 2.5),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.55,
					transform
				});
				// Mata dua sisi plus pin tengah khas domino, satu path.
				let pips = pipPath(cx, y + tileH / 2, pipR * 0.55);
				for (let half = 0; half < 2; half++) {
					const halfCy = y + tileH * (half === 0 ? 0.25 : 0.75);
					for (const [px, py] of PIPS[values[i][half]]) {
						pips += pipPath(cx + px * tileW * 0.23, halfCy + py * tileH * 0.145, pipR);
					}
				}
				out += el('path', { d: pips, fill: ink, transform });
			}
		}
		return out;
	}
};

export default dominoes;
