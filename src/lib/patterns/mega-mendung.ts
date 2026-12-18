import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 7, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Siluet satu awan dalam ruang satuan (x -1..1, y -1..0,62): ekor kiri
 * meruncing dan berlekuk ke dalam seperti kait, punggung bergelombang
 * dengan tiga puncak dan lembah dangkal di antaranya, kepala kanan penuh
 * membulat, perut lebih rata tetapi tetap bergelombang. Titik-titik ini
 * dihaluskan jadi kurva tertutup; pita warna di dalamnya adalah salinan
 * siluet yang sama menyusut ke pusat, jadi garis pita selalu mengikuti
 * gelombang awannya seperti kontur batik mega mendung.
 */
const OUTLINE: readonly (readonly [number, number])[] = [
	[-0.98, 0.02],
	[-0.88, -0.36],
	[-0.71, -0.29],
	[-0.51, -0.62],
	[-0.33, -0.51],
	[-0.11, -0.85],
	[0.07, -0.71],
	[0.33, -1],
	[0.53, -0.83],
	[0.75, -0.92],
	[0.93, -0.63],
	[1, -0.24],
	[0.96, 0.17],
	[0.79, 0.42],
	[0.59, 0.3],
	[0.37, 0.55],
	[0.15, 0.4],
	[-0.07, 0.62],
	[-0.29, 0.46],
	[-0.51, 0.6],
	[-0.71, 0.42],
	[-0.86, 0.34],
	[-0.84, 0.16]
];
/** Pusat penyusutan pita, kira-kira titik tengah vertikal siluet. */
const CENTER_Y = -0.18;

type Rgb = readonly [number, number, number];

function parseHex(hex: string): Rgb {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
	const part = (v: number) => Math.round(v).toString(16).padStart(2, '0');
	return `#${part(r)}${part(g)}${part(b)}`;
}

/**
 * Warna pita pada posisi `t` (0 gelap di luar, 1 terang di inti): warna
 * palet diurutkan dari paling gelap ke paling terang lalu dicampur
 * bertahap, jadi gradasinya bertingkat halus berapa pun jumlah pitanya.
 */
function bandColor(sorted: readonly Rgb[], t: number): string {
	const pos = t * (sorted.length - 1);
	const lo = Math.floor(pos);
	const hi = Math.min(sorted.length - 1, lo + 1);
	const f = pos - lo;
	return toHex([
		lerp(sorted[lo][0], sorted[hi][0], f),
		lerp(sorted[lo][1], sorted[hi][1], f),
		lerp(sorted[lo][2], sorted[hi][2], f)
	]);
}

/**
 * Kurva tertutup halus (Catmull-Rom jadi Bézier kubik) lewat semua titik.
 * Mengembalikan null bila kurvanya seluruhnya di luar kanvas: kotak
 * pembatas titik-titiknya beserta titik kontrol Bézier (yang mengurung
 * kurva) ditambah setengah lebar stroke dan kelonggaran pembulatan
 * `num()` tidak menyentuh kanvas, jadi path-nya memang tak terlihat dan
 * tak perlu ditulis.
 */
function smoothClosed(
	points: readonly (readonly [number, number])[],
	width: number,
	height: number,
	strokeWidth: number
): string | null {
	const n = points.length;
	const segments: string[] = [];
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	for (let i = 0; i < n; i++) {
		const p0 = points[(i - 1 + n) % n];
		const p1 = points[i];
		const p2 = points[(i + 1) % n];
		const p3 = points[(i + 2) % n];
		const c1x = p1[0] + (p2[0] - p0[0]) / 6;
		const c1y = p1[1] + (p2[1] - p0[1]) / 6;
		const c2x = p2[0] - (p3[0] - p1[0]) / 6;
		const c2y = p2[1] - (p3[1] - p1[1]) / 6;
		minX = Math.min(minX, c1x, c2x, p2[0]);
		maxX = Math.max(maxX, c1x, c2x, p2[0]);
		minY = Math.min(minY, c1y, c2y, p2[1]);
		maxY = Math.max(maxY, c1y, c2y, p2[1]);
		segments.push(`C${num(c1x)} ${num(c1y)} ${num(c2x)} ${num(c2y)} ${num(p2[0])} ${num(p2[1])}`);
	}
	const pad = strokeWidth / 2 + 0.01;
	if (maxX + pad < 0 || minX - pad > width || maxY + pad < 0 || minY - pad > height) {
		return null;
	}
	return `M${num(points[0][0])} ${num(points[0][1])}${segments.join('')}Z`;
}

/**
 * Batik mega mendung Cirebon: awan stilasi datar memanjang tersusun
 * berbaris selang-seling arah seperti pengulangan kain, tiap awan berlapis
 * pita warna bertingkat dari gelap di tepi ke terang di inti.
 */
const megaMendung: PatternModule = {
	id: 'mega-mendung',
	name: 'Mega Mendung',
	category: 'tiles-textiles',
	params: { layers: LAYERS, size: SIZE, spread: SPREAD },
	// Awan lebih besar dan lebih rapat di thumbnail supaya gelombang
	// pita warnanya terbaca kecil.
	thumbParams: { size: 1.25, spread: 0.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.max(2, Math.round(Number(params.layers)));
		const size = Number(params.size);
		const spread = Number(params.spread);

		// Gradasi selalu gelap ke terang, apa pun urutan warna paletnya.
		const sorted = colors
			.map(parseHex)
			.sort(
				(a, b) =>
					0.2126 * a[0] +
					0.7152 * a[1] +
					0.0722 * a[2] -
					(0.2126 * b[0] + 0.7152 * b[1] + 0.0722 * b[2])
			);
		const outline = bandColor(sorted, 0);

		// Ukuran awan dari sisi terpendek, tetapi dibatasi luas kanvas
		// supaya jumlah awan (dan elemen) tetap wajar di kanvas ekstrem.
		const unit = Math.max(Math.min(width, height), Math.sqrt(width * height) / 2.6);
		let cloudW = unit * 0.54 * size;
		// Spread: jarak antar-awan; 0 rapat seperti kain penuh, 1 renggang
		// dengan banyak latar kosong di antara awan.
		let cellW = cloudW * lerp(1.08, 1.62, spread);
		let cellH = cloudW * 0.42 * lerp(1.2, 2, spread);
		// Pengaman kanvas ekstrem: awan diperbesar sampai jumlahnya muat,
		// jadi elemen tetap jauh di bawah batas pada parameter maksimum.
		while ((Math.ceil(width / cellW) + 2) * (Math.ceil(height / cellH) + 2) > 240) {
			cloudW *= 1.2;
			cellW *= 1.2;
			cellH *= 1.2;
		}
		const cols = Math.ceil(width / cellW) + 2;
		const rows = Math.ceil(height / cellH) + 2;
		// Seed: fase pengulangan dan arah hadap baris pertama.
		const phaseX = (rng() - 0.5) * cellW * 0.6;
		const phaseY = (rng() - 0.5) * cellH * 0.6;
		const firstFlip = rng() < 0.5 ? 1 : -1;
		const startX = (width - (cols - 1) * cellW) / 2 + phaseX;
		const startY = (height - (rows - 1) * cellH) / 2 + phaseY;

		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			// Baris bergeser setengah sel dan awannya berbalik arah,
			// seperti motif kain yang diulang selang-seling.
			const flip = row % 2 === 0 ? firstFlip : -firstFlip;
			const rowOffset = row % 2 === 0 ? 0 : cellW / 2;
			for (let col = 0; col < cols; col++) {
				// Seed per awan: skala, geseran kecil, dan gelombang
				// siluetnya sendiri supaya tidak ada dua awan yang sama.
				const scale = lerp(0.94, 1.06, rng());
				const cx = startX + col * cellW + rowOffset + (rng() - 0.5) * cellW * 0.06;
				const cy = startY + row * cellH + (rng() - 0.5) * cellH * 0.08;
				const halfW = (cloudW / 2) * scale;
				const halfH = cloudW * 0.26 * scale;
				const jittered = OUTLINE.map(
					([x, y]) =>
						[x + (rng() - 0.5) * 0.04, y + (rng() - 0.5) * 0.06] as readonly [number, number]
				);
				// Tebal pita sama di semua arah: siluet menyusut sejauh
				// satu tebal pita tiap lapisan, inti tersisa tetap
				// berbentuk awan kecil memanjang.
				const band = (halfH * 0.94) / layers;
				const stroke = Math.max(0.6, band * 0.09);
				for (let layer = 0; layer < layers; layer++) {
					const inset = layer * band;
					const sx = 1 - inset / halfW;
					const sy = 1 - inset / halfH;
					const points = jittered.map(
						([x, y]) =>
							[
								cx + flip * x * sx * halfW,
								cy + (CENTER_Y + (y - CENTER_Y) * sy) * halfH
							] as readonly [number, number]
					);
					// Culling per path, sesudah semua undian rng awan ini
					// (skala, geseran, jitter di atas), jadi urutan rng dan
					// tampilan tiap seed tidak berubah; hanya path yang
					// seluruhnya di luar kanvas yang tidak ditulis.
					const d = smoothClosed(points, width, height, stroke);
					if (d === null) continue;
					out += el('path', {
						d,
						// Inti berhenti sebelum warna terterang supaya tidak jadi
						// celah putih panjang di tengah awan.
						fill: bandColor(sorted, layers === 1 ? 0 : (layer / (layers - 1)) * 0.9),
						stroke: outline,
						'stroke-width': stroke,
						'stroke-linejoin': 'round'
					});
				}
			}
		}
		return out;
	}
};

export default megaMendung;
