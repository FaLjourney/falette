import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.1, step: 0.05, default: 0.9 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
// Batas gulungan yang dibangkitkan supaya elemen tetap di bawah 3000 pada
// rasio ekstrem: 13 elemen per gulungan, dan gulungan yang sepenuhnya di
// luar kanvas dibuang sebelum digambar, jadi yang terbit selalu lebih
// sedikit dari batas ini. Batasnya cukup longgar supaya density tertinggi
// di rasio ponsel tetap menaikkan jumlah gulungan, bukan mentok di cap.
const MAX_ROLLS = 256;
const GRAINS = 6;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

// Nori digelapkan overlay hitam. Di varian gelap hasil gelapannya nyaris
// sewarna latar (kontras sekitar 1,0), jadi cincin nori tenggelam dan
// gulungan tampak seukuran nasinya saja. Overlay dikurangi secukupnya
// sampai kontras nori terhadap latar mencapai target, tetapi tidak lebih
// dari batas bawah supaya nori tetap cincin tergelap gulungan.
const NORI_ALPHA = 0.76;
const NORI_MIN_ALPHA = 0.3;
const NORI_CONTRAST = 1.6;

/** Luminansi relatif WCAG dari `#rrggbb` yang salurannya diskalakan. */
function scaledLuminance(hex: string, scale: number): number {
	const channel = (i: number) => {
		const c = (parseInt(hex.slice(i, i + 2), 16) / 255) * scale;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/**
 * Alpha overlay hitam untuk nori berwarna `main` di atas `background`.
 * Warna efektif nori adalah `main` diskalakan (1 - alpha), jadi alpha
 * dicari dengan biner pada skala itu. Di varian terang gelapan penuh
 * sudah berkontras tinggi, jadi alpha bawaan tidak berubah di sana.
 */
function noriAlpha(main: string, background: string): number {
	const bgLum = scaledLuminance(background, 1);
	const contrast = (scale: number) => {
		const lum = scaledLuminance(main, scale);
		return (Math.max(lum, bgLum) + 0.05) / (Math.min(lum, bgLum) + 0.05);
	};
	if (contrast(1 - NORI_ALPHA) >= NORI_CONTRAST) return NORI_ALPHA;
	// Sasaran luminansi di sisi terang latar; skala dicari di antara
	// gelapan penuh dan batas alpha minimum.
	const targetLum = (bgLum + 0.05) * NORI_CONTRAST - 0.05;
	let lo = 1 - NORI_ALPHA;
	let hi = 1 - NORI_MIN_ALPHA;
	if (scaledLuminance(main, hi) <= targetLum) return NORI_MIN_ALPHA;
	for (let i = 0; i < 24; i++) {
		const mid = (lo + hi) / 2;
		if (scaledLuminance(main, mid) < targetLum) lo = mid;
		else hi = mid;
	}
	// Dibulatkan ke bawah supaya alpha yang tertulis (2 desimal) tidak
	// menggelapkan nori lagi di bawah target kontras.
	return Math.floor((1 - hi) * 100) / 100;
}

/** Rows of maki rolls seen from above: dark nori, white rice, coloured filling. */
const sushiRolls: PatternModule = {
	id: 'sushi-rolls',
	name: 'Sushi Rolls',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Gulungan lebih sedikit dan lebih besar di thumbnail supaya cincin
	// nori–nasi–inti tetap terbaca pada ukuran pemilih pola.
	thumbParams: { density: 4, size: 1, spread: 0.25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Kisi baris berselang-seling (staggered) memenuhi kanvas; density
		// adalah jumlah gulungan melintasi sisi terpendek. Bila rasio kanvas
		// ekstrem membuat gulungan melebihi batas, sel diperbesar secukupnya
		// saja: pencarian biner sel terkecil yang muat di batas. Langkah
		// kasar (mis. kali 1,08) membuat sel melompat melewati kebutuhan,
		// sehingga density naik tetapi jumlah gulungan mentok dan radiusnya
		// justru membesar. Dengan sel terkecil yang muat, menaikkan density
		// tidak pernah memperbesar sel atau mengurangi gulungan.
		const gridFor = (c: number) => ({
			cols: Math.ceil(width / c) + 2,
			rows: Math.ceil(height / (c * 0.9)) + 2
		});
		let cell = unit / density;
		if (gridFor(cell).cols * gridFor(cell).rows > MAX_ROLLS) {
			let lo = cell;
			let hi = cell * 2;
			while (gridFor(hi).cols * gridFor(hi).rows > MAX_ROLLS) hi *= 2;
			for (let i = 0; i < 40; i++) {
				const mid = (lo + hi) / 2;
				if (gridFor(mid).cols * gridFor(mid).rows <= MAX_ROLLS) hi = mid;
				else lo = mid;
			}
			cell = hi;
		}
		const { cols, rows } = gridFor(cell);
		const rowStep = cell * 0.9;
		// Alpha nori per warna palet, diguard terhadap latar varian ini.
		const noriAlphas = colors.map((color) => noriAlpha(color, background));

		// Seed: fase kisi, arah selang baris, dan geseran urutan warna inti.
		const phaseX = rng() * cell * 0.5;
		const phaseY = rng() * rowStep * 0.5;
		const stagger = (rng() < 0.5 ? 1 : -1) * cell * 0.5;
		const colorOffset = Math.floor(rng() * COLORS);

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Spread menggeser gulungan dari kisi rapi dan memvariasikan
				// ukurannya; pada 0 barisannya lurus dan seragam seperti di nampan.
				const jitter = spread * cell * 0.22;
				const cx =
					(col - 0.5) * cell + phaseX + (row % 2 === 1 ? stagger : 0) + (rng() - 0.5) * 2 * jitter;
				const cy = (row - 0.5) * rowStep + phaseY + (rng() - 0.5) * 2 * jitter;
				const r = cell * 0.5 * size * (1 + (rng() - 0.5) * 2 * spread * 0.16);
				// Urutan warna diagonal supaya gulungan bertetangga tidak sewarna.
				const mainIndex = (col + row * 2 + colorOffset) % COLORS;
				const main = colors[mainIndex];
				const sideA = colors[(mainIndex + 1) % COLORS];
				const sideB = colors[(mainIndex + 3) % COLORS];

				// Semua tarikan rng gulungan ini diambil dulu (butir nasi dan
				// putaran inti), baru gulungan yang sepenuhnya di luar kanvas
				// dibuang. Urutan rng gulungan terlihat tidak berubah, jadi
				// tampilan dan seed yang terlihat sama persis; yang hilang
				// hanya elemen yang memang tidak pernah terlihat. Jangkauan
				// 1,07r + 0,5 menutup bayangan bergeser dan tepi stroke nori.
				const grains = Array.from({ length: GRAINS }, () => {
					const angle = rng() * Math.PI * 2;
					const ring = r * lerp(0.56, 0.68, rng());
					const gx = cx + Math.cos(angle) * ring;
					const gy = cy + Math.sin(angle) * ring;
					const turn = (angle * 180) / Math.PI + 90 + (rng() - 0.5) * 50;
					return { gx, gy, turn };
				});
				const turn = rng() * Math.PI * 2;
				const extent = r * 1.07 + 0.5;
				if (cx + extent < 0 || cx - extent > width || cy + extent < 0 || cy - extent > height) {
					continue;
				}

				// Bayangan lembut di bawah gulungan, memisahkannya dari latar.
				out += el('circle', {
					cx: cx + r * 0.07,
					cy: cy + r * 0.09,
					r: r * 0.98,
					fill: '#000000',
					'fill-opacity': 0.12
				});
				// Nori: warna palet digelapkan overlay hitam (alpha diguard
				// terhadap latar, lihat noriAlpha), dengan tepi warna aslinya.
				out += el('circle', {
					cx,
					cy,
					r,
					fill: main,
					stroke: main,
					'stroke-width': Math.max(1, r * 0.035),
					'stroke-opacity': 0.45
				});
				out += el('circle', { cx, cy, r, fill: '#000000', 'fill-opacity': noriAlphas[mainIndex] });
				// Nasi putih.
				out += el('circle', { cx, cy, r: r * 0.8, fill: '#ffffff' });
				// Butir nasi: elips kecil pudar mengelilingi cincin nasi.
				for (const { gx, gy, turn: grainTurn } of grains) {
					out += el('ellipse', {
						cx: gx,
						cy: gy,
						rx: r * 0.085,
						ry: r * 0.045,
						fill: '#000000',
						'fill-opacity': 0.08,
						transform: `rotate(${num(grainTurn)} ${num(gx)} ${num(gy)})`
					});
				}
				// Inti: satu potong lonjong dan dua potong bulat, berputar
				// mengikuti seed supaya tiap gulungan tidak sama persis.
				const place = (dist: number, offset: number) => ({
					x: cx + Math.cos(turn + offset) * r * dist,
					y: cy + Math.sin(turn + offset) * r * dist
				});
				const core = place(0.08, 0);
				const edge = {
					stroke: '#000000',
					'stroke-width': Math.max(0.6, r * 0.03),
					'stroke-opacity': 0.12
				};
				out += el('ellipse', {
					cx: core.x,
					cy: core.y,
					rx: r * 0.37,
					ry: r * 0.23,
					fill: main,
					...edge,
					transform: `rotate(${num((turn * 180) / Math.PI)} ${num(core.x)} ${num(core.y)})`
				});
				const a = place(0.29, 2.2);
				out += el('circle', { cx: a.x, cy: a.y, r: r * 0.185, fill: sideA, ...edge });
				const b = place(0.31, 4.1);
				out += el('circle', { cx: b.x, cy: b.y, r: r * 0.15, fill: sideB, ...edge });
			}
		}
		return out;
	}
};

export default sushiRolls;
