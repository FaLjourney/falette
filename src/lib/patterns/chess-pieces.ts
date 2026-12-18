import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

// Kerapatan: jumlah lajur (file) papan; jumlah baris (rank) mengikuti
// rasio aspek kanvas supaya petaknya tetap wajar di ponsel maupun desktop.
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 10, step: 1, default: 7 };
// Ukuran bidak relatif terhadap lebar petak tempatnya berdiri.
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.4, step: 0.05, default: 1 };
// Sebaran: fraksi lajur tiap baris yang terisi bidak; sisanya petak kosong
// seperti posisi tengah permainan.
const SPREAD: NumberParamDef = { type: 'number', min: 0.4, max: 1, step: 0.05, default: 0.72 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, untuk memilah pasukan gelap dan terang. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

type PieceKind = 'king' | 'queen' | 'knight' | 'rook' | 'bishop' | 'pawn';

const KINDS: readonly PieceKind[] = ['king', 'queen', 'knight', 'rook', 'bishop', 'pawn'];
/** Urutan bidak sesudah keenam jenis pertama terwakili; pion tetap minoritas. */
const EXTRA: readonly PieceKind[] = [
	'knight',
	'rook',
	'bishop',
	'pawn',
	'queen',
	'king',
	'pawn',
	'bishop',
	'knight',
	'rook'
];

/**
 * Tinggi bidak sebagai kelipatan lebar petak efektif dan setengah lebar
 * alasnya dalam satuan tinggi bidak: raja tertinggi, pion terpendek,
 * seperti hierarki bidak catur sungguhan.
 */
const SPECS: Record<PieceKind, { height: number; base: number }> = {
	king: { height: 1.35, base: 0.27 },
	queen: { height: 1.28, base: 0.26 },
	knight: { height: 1.1, base: 0.3 },
	rook: { height: 1.05, base: 0.32 },
	bishop: { height: 1.15, base: 0.28 },
	pawn: { height: 0.82, base: 0.3 }
};

/** Satu lingkaran sebagai subpath, untuk kepala pion dan bola mahkota. */
function circlePath(cx: number, cy: number, r: number): string {
	return (
		`M${num(cx - r)},${num(cy)}a${num(r)},${num(r)} 0 1,0 ${num(2 * r)},0` +
		`a${num(r)},${num(r)} 0 1,0 ${num(-2 * r)},0Z`
	);
}

/**
 * Siluet satu bidak plus garis detail dan pita alasnya. Koordinat lokal:
 * x dalam satuan tinggi bidak (0 di tengah), t 0 di alas sampai 1 di puncak.
 * `dir` mencerminkan kuda supaya menghadap ke tengah papan; bidak lain
 * simetris sehingga tidak terpengaruh.
 */
function piecePaths(
	kind: PieceKind,
	cx: number,
	baseY: number,
	h: number,
	dir: number
): { body: string; detail: string; collar: string } {
	const X = (x: number) => num(cx + dir * x * h);
	const Y = (t: number) => num(baseY - t * h);
	const P = (x: number, t: number) => `${X(x)},${Y(t)}`;
	const ball = (x: number, t: number, r: number) =>
		circlePath(cx + dir * x * h, baseY - t * h, r * h);
	const b = SPECS[kind].base;
	const collar =
		`M${P(-b + 0.02, 0.015)}L${P(b - 0.02, 0.015)}` +
		`L${P(b - 0.045, 0.095)}L${P(-b + 0.045, 0.095)}Z`;
	// Alas dan batang bersama bidak berputar (semua kecuali benteng/kuda):
	// plinth lebar, kerah, lalu batang menyempit ke bahu.
	const stem =
		`M${P(-b, 0)}L${P(b, 0)}L${P(b - 0.03, 0.08)}L${P(0.17, 0.12)}` +
		`L${P(0.21, 0.18)}L${P(0.15, 0.24)}`;
	const stemMirror = `L${P(-0.15, 0.24)}L${P(-0.21, 0.18)}L${P(-0.17, 0.12)}L${P(-b + 0.03, 0.08)}Z`;

	switch (kind) {
		case 'king':
			return {
				body:
					stem +
					`C${P(0.14, 0.42)} ${P(0.13, 0.52)} ${P(0.19, 0.62)}L${P(0.16, 0.7)}` +
					`C${P(0.17, 0.76)} ${P(0.16, 0.8)} ${P(0.05, 0.84)}` +
					// Salib mahkota raja.
					`L${P(0.05, 0.9)}L${P(0.13, 0.9)}L${P(0.13, 0.95)}L${P(0.05, 0.95)}` +
					`L${P(0.05, 1)}L${P(-0.05, 1)}L${P(-0.05, 0.95)}L${P(-0.13, 0.95)}` +
					`L${P(-0.13, 0.9)}L${P(-0.05, 0.9)}L${P(-0.05, 0.84)}` +
					`C${P(-0.16, 0.8)} ${P(-0.17, 0.76)} ${P(-0.16, 0.7)}L${P(-0.19, 0.62)}` +
					`C${P(-0.13, 0.52)} ${P(-0.14, 0.42)} ${P(-0.15, 0.24)}` +
					stemMirror,
				detail:
					`M${P(-0.14, 0.66)}Q${P(0, 0.6)} ${P(0.14, 0.66)}` +
					`M${P(0, 0.3)}L${P(0, 0.54)}M${P(-0.12, 0.2)}L${P(0.12, 0.2)}`,
				collar
			};
		case 'queen':
			return {
				body:
					stem +
					`C${P(0.15, 0.45)} ${P(0.2, 0.58)} ${P(0.25, 0.9)}` +
					// Mahkota runcing lima titik.
					`L${P(0.16, 0.8)}L${P(0.12, 0.96)}L${P(0.05, 0.82)}L${P(0, 0.98)}` +
					`L${P(-0.05, 0.82)}L${P(-0.12, 0.96)}L${P(-0.16, 0.8)}L${P(-0.25, 0.9)}` +
					`C${P(-0.2, 0.58)} ${P(-0.15, 0.45)} ${P(-0.15, 0.24)}` +
					stemMirror +
					ball(0.25, 0.93, 0.038) +
					ball(0.12, 0.99, 0.038) +
					ball(0, 1.01, 0.04) +
					ball(-0.12, 0.99, 0.038) +
					ball(-0.25, 0.93, 0.038),
				detail:
					`M${P(-0.16, 0.72)}Q${P(0, 0.62)} ${P(0.16, 0.72)}` +
					`M${P(-0.1, 0.5)}L${P(-0.1, 0.55)}M${P(0, 0.46)}L${P(0, 0.51)}` +
					`M${P(0.1, 0.5)}L${P(0.1, 0.55)}`,
				collar
			};
		case 'bishop':
			return {
				body:
					stem +
					`C${P(0.16, 0.4)} ${P(0.2, 0.5)} ${P(0.19, 0.6)}` +
					// Mitra runcing gajah dengan bola kecil di puncaknya.
					`C${P(0.18, 0.76)} ${P(0.1, 0.9)} ${P(0, 0.96)}` +
					`C${P(-0.1, 0.9)} ${P(-0.18, 0.76)} ${P(-0.19, 0.6)}` +
					`C${P(-0.2, 0.5)} ${P(-0.16, 0.4)} ${P(-0.15, 0.24)}` +
					stemMirror +
					ball(0, 0.99, 0.045),
				// Belahan diagonal khas mitra gajah.
				detail:
					`M${P(-0.1, 0.83)}L${P(0.11, 0.62)}` +
					`M${P(-0.15, 0.32)}Q${P(0, 0.27)} ${P(0.15, 0.32)}`,
				collar
			};
		case 'pawn':
			return {
				body:
					stem +
					`C${P(0.13, 0.38)} ${P(0.13, 0.46)} ${P(0.16, 0.52)}L${P(-0.16, 0.52)}` +
					`C${P(-0.13, 0.46)} ${P(-0.13, 0.38)} ${P(-0.15, 0.24)}` +
					stemMirror +
					ball(0, 0.74, 0.22),
				detail: `M${P(-0.13, 0.36)}Q${P(0, 0.31)} ${P(0.13, 0.36)}`,
				collar
			};
		case 'rook':
			return {
				body:
					`M${P(-b, 0)}L${P(b, 0)}L${P(b - 0.03, 0.08)}L${P(0.21, 0.12)}L${P(0.19, 0.2)}` +
					`C${P(0.2, 0.4)} ${P(0.21, 0.58)} ${P(0.25, 0.7)}L${P(0.3, 0.76)}` +
					// Benteng bergerigi tiga merlon.
					`L${P(0.3, 1)}L${P(0.18, 1)}L${P(0.18, 0.88)}L${P(0.06, 0.88)}L${P(0.06, 1)}` +
					`L${P(-0.06, 1)}L${P(-0.06, 0.88)}L${P(-0.18, 0.88)}L${P(-0.18, 1)}` +
					`L${P(-0.3, 1)}L${P(-0.3, 0.76)}L${P(-0.25, 0.7)}` +
					`C${P(-0.21, 0.58)} ${P(-0.2, 0.4)} ${P(-0.19, 0.2)}` +
					`L${P(-0.21, 0.12)}L${P(-b + 0.03, 0.08)}Z`,
				detail:
					`M${P(-0.24, 0.7)}L${P(0.24, 0.7)}` +
					`M${P(-0.07, 0.22)}L${P(-0.07, 0.42)}Q${P(0, 0.5)} ${P(0.07, 0.42)}L${P(0.07, 0.22)}`,
				collar
			};
		case 'knight':
			return {
				body:
					`M${P(-b, 0)}L${P(b, 0)}L${P(b - 0.03, 0.08)}L${P(0.19, 0.12)}` +
					// Dada, rahang, moncong, dahi, dan telinga kuda.
					`C${P(0.15, 0.26)} ${P(0.15, 0.36)} ${P(0.2, 0.47)}L${P(0.31, 0.57)}` +
					`L${P(0.29, 0.68)}C${P(0.2, 0.76)} ${P(0.12, 0.83)} ${P(0.05, 0.9)}` +
					`L${P(0.03, 1)}L${P(-0.05, 0.89)}` +
					// Surai bergelombang turun ke punggung.
					`C${P(-0.14, 0.86)} ${P(-0.2, 0.78)} ${P(-0.19, 0.68)}` +
					`C${P(-0.26, 0.6)} ${P(-0.24, 0.5)} ${P(-0.27, 0.4)}` +
					`C${P(-0.22, 0.3)} ${P(-0.21, 0.2)} ${P(-0.23, 0.12)}L${P(-b + 0.03, 0.08)}Z`,
				detail:
					`M${P(0.06, 0.8)}L${P(0.1, 0.8)}M${P(0.22, 0.63)}L${P(0.25, 0.63)}` +
					`M${P(-0.12, 0.84)}C${P(-0.18, 0.7)} ${P(-0.15, 0.55)} ${P(-0.2, 0.38)}` +
					`M${P(0.18, 0.5)}C${P(0.1, 0.44)} ${P(0.08, 0.36)} ${P(0.1, 0.28)}`,
				collar
			};
	}
}

/** Acak urutan salinan daftar hanya dengan rng seed (Fisher–Yates). */
function shuffled<T>(items: readonly T[], rng: () => number): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * Dua pasukan bidak catur berderet di papan kotak-kotak miring perspektif:
 * papan menyempit ke horizon, baris belakang lebih kecil dan rapat, baris
 * depan besar menimpa baris di belakangnya. Pasukan jauh dan dekat memakai
 * warna tergelap dan terterang palet (seed menentukan siapa di jauh), garis
 * tepi serta detailnya warna lawannya supaya siluet tetap terbaca di petak
 * terang maupun gelap; tiga warna tengah berputar sebagai pita alas bidak
 * dan petak papan. Jenis bidak dibagikan dari baris terdepan, jadi keenam
 * jenis — raja bersalib, ratu bermahkota runcing, kuda berprofil, benteng
 * bergerigi, gajah bermitra belah, pion berkepala bulat — selalu terwakili
 * oleh bidak terbesar, bukan pion semua.
 */
const chessPieces: PatternModule = {
	id: 'chess-pieces',
	name: 'Chess Pieces',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Lajur lebih sedikit dan barisan lebih penuh supaya keenam siluet
	// tetap dikenali di thumbnail pemilih.
	thumbParams: { density: 5, size: 1.05, spread: 0.8 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = clamp(Math.round(Number(params.density)), DENSITY.min, DENSITY.max);
		const size = Number(params.size);
		const spread = Number(params.spread);

		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const dark = sorted[0];
		const light = sorted[COLORS - 1];

		const cols = density;
		const ranks = clamp(Math.round(cols * Math.sqrt(height / width) * 0.75), 4, 12);
		const perRank = clamp(Math.round(cols * spread), 2, cols);

		// Seed: geseran tengah papan, pasukan mana yang jauh, urutan jenis
		// bidak, dan lajur terisi tiap baris.
		const centerX = width * (0.5 + (rng() - 0.5) * 0.05);
		const farIsDark = rng() < 0.5;
		const kindOrder = shuffled(KINDS, rng);
		const filled: number[][] = [];
		for (let rank = 0; rank < ranks; rank++) {
			const files = shuffled(
				Array.from({ length: cols }, (_, i) => i),
				rng
			)
				.slice(0, perRank)
				.sort((a, b) => a - b);
			filled.push(files);
		}
		// Jenis dibagikan dari baris terdepan: enam bidak pertama (terbesar)
		// mencakup keenam jenis, sisanya mengikuti urutan EXTRA berulang.
		const kindOf = new Map<string, PieceKind>();
		let assigned = 0;
		for (let rank = ranks - 1; rank >= 0; rank--) {
			for (const file of filled[rank]) {
				kindOf.set(
					`${rank},${file}`,
					assigned < KINDS.length
						? kindOrder[assigned]
						: EXTRA[(assigned - KINDS.length) % EXTRA.length]
				);
				assigned++;
			}
		}

		// Pemetaan papan perspektif: v 0 di horizon sampai ranks di tepi
		// dekat; baris dekat lebih tinggi dan papan melebar ke bawah.
		const yTop = height * 0.18;
		const yBottom = height * 0.995;
		const signedPow = (t: number, p: number) => Math.sign(t) * Math.abs(t) ** p;
		const rowY = (v: number) => yTop + (yBottom - yTop) * signedPow(v / ranks, 1.55);
		const halfW = (v: number) => width * (0.23 + 0.33 * signedPow(v / ranks, 1.15));
		const point = (u: number, v: number): [number, number] => [
			centerX + (u / cols - 0.5) * 2 * halfW(v),
			rowY(v)
		];
		const polygon = (corners: readonly (readonly [number, number])[]) =>
			corners.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

		let out = el('rect', { width, height, fill: background });
		// Lingkaran samar di horizon, latar baris terjauh.
		out += el('circle', {
			cx: centerX,
			cy: height * 0.17,
			r: Math.min(width, height) * 0.16,
			fill: sorted[3],
			'fill-opacity': 0.16
		});
		// Bingkai papan sedikit lebih besar dari petak terluar.
		out += el('polygon', {
			points: polygon([
				point(-0.22, -0.18),
				point(cols + 0.22, -0.18),
				point(cols + 0.22, ranks + 0.18),
				point(-0.22, ranks + 0.18)
			]),
			fill: dark,
			'fill-opacity': 0.9
		});
		for (let rank = 0; rank < ranks; rank++) {
			for (let file = 0; file < cols; file++) {
				out += el('polygon', {
					points: polygon([
						point(file, rank),
						point(file + 1, rank),
						point(file + 1, rank + 1),
						point(file, rank + 1)
					]),
					fill: (file + rank) % 2 === 0 ? light : sorted[1],
					'fill-opacity': (file + rank) % 2 === 0 ? 0.68 : 0.62,
					stroke: background,
					'stroke-width': 1,
					'stroke-opacity': 0.25
				});
			}
		}

		// Bidak digambar dari baris terjauh supaya baris dekat menimpanya.
		let drawn = 0;
		for (let rank = 0; rank < ranks; rank++) {
			const vBase = rank + 0.8;
			const baseY = rowY(vBase);
			const cellW = (2 * halfW(vBase)) / cols;
			const rowDepth = rowY(rank + 1) - rowY(rank);
			// Petak efektif memadukan lebar lajur dan kedalaman baris:
			// baris jauh menyusut lebih dari sekadar lebar papannya.
			const eff = cellW * clamp(Math.sqrt(rowDepth / cellW), 0.72, 1.18);
			for (const file of filled[rank]) {
				const kind = kindOf.get(`${rank},${file}`) ?? 'pawn';
				const spec = SPECS[kind];
				const cx = point(file + 0.5, vBase)[0];
				// Tinggi dibatasi lebar petak dan kanvas supaya bidak besar
				// tidak menelan tetangganya atau terpotong di rasio ekstrem.
				const h = Math.min(
					eff * spec.height * size,
					(cellW * 0.86) / (2 * spec.base),
					height * 0.58
				);
				const isFar = rank < ranks / 2;
				const isDarkTeam =
					ranks % 2 === 1 && rank === Math.floor(ranks / 2)
						? (file % 2 === 0) === farIsDark
						: isFar === farIsDark;
				const fill = isDarkTeam ? dark : light;
				const ink = isDarkTeam ? light : dark;
				const dir = file < (cols - 1) / 2 ? 1 : -1;
				const { body, detail, collar } = piecePaths(kind, cx, baseY, h, dir);

				out += el('ellipse', {
					cx,
					cy: baseY + Math.max(2, rowDepth * 0.16) * 0.35,
					rx: spec.base * h * 1.15,
					ry: Math.max(2, rowDepth * 0.16),
					fill: dark,
					'fill-opacity': 0.18
				});
				out += el('path', {
					d: body,
					fill,
					stroke: ink,
					'stroke-width': clamp(h * 0.02, 1.1, 4.5),
					'stroke-linejoin': 'round'
				});
				out += el('path', { d: collar, fill: sorted[1 + (drawn % 3)] });
				out += el('path', {
					d: detail,
					fill: 'none',
					stroke: ink,
					'stroke-width': clamp(h * 0.03, 1.2, 5),
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
				drawn++;
			}
		}
		return out;
	}
};

export default chessPieces;
