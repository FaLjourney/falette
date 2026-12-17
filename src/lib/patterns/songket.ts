import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.35, max: 0.85, step: 0.05, default: 0.58 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.012,
	max: 0.06,
	step: 0.004,
	default: 0.028
};

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Subpath belah ketupat lonjong tegak: jari-jari mendatar `rx`, tegak `ry`. */
function diamondPath(cx: number, cy: number, rx: number, ry: number): string {
	return (
		`M${num(cx)} ${num(cy - ry)} L${num(cx + rx)} ${num(cy)} ` +
		`L${num(cx)} ${num(cy + ry)} L${num(cx - rx)} ${num(cy)} Z`
	);
}

/** Terang warna `#rrggbb` untuk memilah peran bidang dan benang. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Songket: belah ketupat kecil benang emas bertabur sebagai sulaman di
 * atas bidang warna dalam, dibingkai pita tepi berantai ketupat seperti
 * tepi kain. Motifnya kecil dan berjarak — mewah tanpa ramai — bukan
 * ubin besar bersilang garis seperti argyle.
 */
const songket: PatternModule = {
	id: 'songket',
	name: 'Songket',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Motif lebih sedikit, besar, dan tebal di thumbnail supaya taburan
	// ketupatnya tetap terbaca kecil.
	thumbParams: { density: 4, size: 0.68, thickness: 0.04 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = clamp(Number(params.density), DENSITY.min, DENSITY.max);
		const size = clamp(Number(params.size), SIZE.min, SIZE.max);
		const thickness = clamp(Number(params.thickness), THICKNESS.min, THICKNESS.max);
		const unit = Math.min(width, height);

		// Peran warna dipilah dari terang-gelapnya, bukan urutan palet:
		// bidang selalu yang terdalam dan benang yang terterang, jadi
		// kesan kain dalam berbenang emas bertahan di palet apa pun.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const field = sorted[0];
		const bandGround = sorted[1];
		const innerFill = sorted[2];
		const accent = sorted[3];
		const thread = sorted[4];

		// Bingkai kain: sisa latar tipis di luar, lalu pita tepi, lalu bidang.
		const margin = unit * 0.022;
		const band = unit * 0.058;
		const fieldX = margin + band;
		const fieldY = margin + band;
		const fieldW = Math.max(1, width - fieldX * 2);
		const fieldH = Math.max(1, height - fieldY * 2);

		// Seed: seberapa banyak motif utama yang jadi bunga besar, dan
		// fase papan catur motif kecil pengisi celah.
		const bungaRate = 0.18 + rng() * 0.22;
		const phase = rng() < 0.5 ? 0 : 1;

		// Kisi motif utama di dalam bidang. Sel dibatasi luas bidang
		// supaya jumlah motif tetap wajar pada kanvas sangat lonjong.
		const cell = Math.max(Math.min(fieldW, fieldH) / density, Math.sqrt((fieldW * fieldH) / 220));
		const cols = Math.max(1, Math.round(fieldW / cell));
		const rows = Math.max(1, Math.round(fieldH / cell));
		const cellW = fieldW / cols;
		const cellH = fieldH / rows;
		const cellMin = Math.min(cellW, cellH);
		const stroke = Math.max(0.6, cellMin * thickness);
		// Ketupat lonjong tegak, dibatasi agar ujungnya tak masuk pita tepi.
		const rx = Math.min((cellMin * size) / 2, cellW * 0.44);
		const ry = Math.min(rx * 1.32, cellH * 0.44);

		// Semua motif digabung per lapisan jadi segelintir elemen path,
		// jadi jumlah elemen tetap kecil pada parameter maksimum.
		let secondaryOutlines = '';
		let secondaryCenters = '';
		let mainFills = '';
		let bungaFills = '';
		let mainOutlines = '';
		let innerOutlines = '';
		let satellites = '';
		let centers = '';

		// Motif kecil pengisi celah di titik temu empat motif utama,
		// berselang-seling seperti tabur bunga kecil di antara bunga besar.
		const secRx = rx * 0.34;
		const secRy = ry * 0.34;
		for (let row = 1; row < rows; row++) {
			for (let col = 1; col < cols; col++) {
				if ((col + row + phase) % 2 === 1) continue;
				const cx = fieldX + col * cellW;
				const cy = fieldY + row * cellH;
				secondaryOutlines += diamondPath(cx, cy, secRx, secRy);
				secondaryCenters += diamondPath(cx, cy, secRx * 0.32, secRy * 0.32);
			}
		}

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Geseran sangat kecil dari seed: sulaman tangan, bukan cetakan,
				// tapi kisi tenunnya tetap terasa teratur.
				const cx = fieldX + (col + 0.5) * cellW + (rng() - 0.5) * cellMin * 0.04;
				const cy = fieldY + (row + 0.5) * cellH + (rng() - 0.5) * cellMin * 0.04;
				const bunga = rng() < bungaRate;
				mainFills += diamondPath(cx, cy, rx, ry);
				mainOutlines += diamondPath(cx, cy, rx, ry);
				innerOutlines += diamondPath(cx, cy, rx * 0.62, ry * 0.62);
				if (bunga) bungaFills += diamondPath(cx, cy, rx * 0.62, ry * 0.62);
				centers += diamondPath(cx, cy, rx * 0.2, ry * 0.2);
				// Empat titik sulam kecil di diagonal luar ketupat.
				const satR = Math.max(0.8, cellMin * 0.022);
				const satX = rx * 0.92;
				const satY = ry * 0.72;
				for (const sx of [-1, 1]) {
					for (const sy of [-1, 1]) {
						satellites += diamondPath(cx + sx * satX, cy + sy * satY, satR, satR * 1.32);
					}
				}
			}
		}

		// Rantai ketupat kecil mengelilingi pita tepi, memanjang searah
		// sisinya, dengan ketupat sudut yang lebih besar. Jaraknya
		// dibatasi supaya rantai tak membengkak di kanvas sangat lonjong.
		const bandCx = margin + band / 2;
		const bandCy = margin + band / 2;
		const bandRight = width - bandCx;
		const bandBottom = height - bandCy;
		const perimeter = 2 * (bandRight - bandCx + (bandBottom - bandCy));
		const spacing = Math.max(band * 0.95, perimeter / 220);
		const chainRx = band * 0.3;
		const chainRy = band * 0.2;
		let chain = '';
		let chainDots = '';
		const dotR = Math.max(0.7, band * 0.055);
		const along = (length: number) => Math.max(1, Math.floor(length / spacing));
		const topCount = along(bandRight - bandCx);
		const sideCount = along(bandBottom - bandCy);
		for (let i = 0; i < topCount; i++) {
			const x = bandCx + ((i + 0.5) / topCount) * (bandRight - bandCx);
			chain += diamondPath(x, bandCy, chainRx, chainRy);
			chain += diamondPath(x, bandBottom, chainRx, chainRy);
			chainDots += diamondPath(x + (bandRight - bandCx) / topCount / 2, bandCy, dotR, dotR);
			chainDots += diamondPath(x + (bandRight - bandCx) / topCount / 2, bandBottom, dotR, dotR);
		}
		for (let i = 0; i < sideCount; i++) {
			const y = bandCy + ((i + 0.5) / sideCount) * (bandBottom - bandCy);
			chain += diamondPath(bandCx, y, chainRy, chainRx);
			chain += diamondPath(bandRight, y, chainRy, chainRx);
			chainDots += diamondPath(bandCx, y + (bandBottom - bandCy) / sideCount / 2, dotR, dotR);
			chainDots += diamondPath(bandRight, y + (bandBottom - bandCy) / sideCount / 2, dotR, dotR);
		}
		for (const cx of [bandCx, bandRight]) {
			for (const cy of [bandCy, bandBottom]) {
				chain += diamondPath(cx, cy, band * 0.34, band * 0.34);
			}
		}

		const lineStroke = Math.max(0.6, band * thickness * 1.7);
		const frame = (inset: number, strokeColor: string, strokeWidth: number) =>
			el('rect', {
				x: inset,
				y: inset,
				width: Math.max(1, width - inset * 2),
				height: Math.max(1, height - inset * 2),
				fill: 'none',
				stroke: strokeColor,
				'stroke-width': strokeWidth
			});

		let out = el('rect', { width, height, fill: background });
		out += el('rect', {
			x: margin,
			y: margin,
			width: Math.max(1, width - margin * 2),
			height: Math.max(1, height - margin * 2),
			fill: bandGround
		});
		out += el('rect', { x: fieldX, y: fieldY, width: fieldW, height: fieldH, fill: field });
		// Motif celah digambar sebelum motif utama supaya tak menimpa sulaman besar.
		if (secondaryOutlines) {
			out += el('path', {
				d: secondaryOutlines,
				fill: 'none',
				stroke: accent,
				'stroke-width': stroke * 0.55,
				'stroke-linejoin': 'round'
			});
			out += el('path', { d: secondaryCenters, fill: thread });
		}
		// Isian tipis di dalam ketupat utama memberi kedalaman anyaman,
		// bunga besar dapat isian warna tengah yang lebih terasa.
		out += el('path', { d: mainFills, fill: bandGround, 'fill-opacity': 0.4 });
		if (bungaFills) out += el('path', { d: bungaFills, fill: innerFill, 'fill-opacity': 0.55 });
		out += el('path', {
			d: mainOutlines,
			fill: 'none',
			stroke: thread,
			'stroke-width': stroke,
			'stroke-linejoin': 'round'
		});
		out += el('path', {
			d: innerOutlines,
			fill: 'none',
			stroke: accent,
			'stroke-width': stroke * 0.55,
			'stroke-linejoin': 'round'
		});
		out += el('path', { d: satellites, fill: accent });
		out += el('path', { d: centers, fill: thread });
		// Pita tepi di atas segalanya: dua garis benang dan rantai ketupatnya.
		out += frame(margin + band * 0.13, thread, lineStroke);
		out += frame(margin + band * 0.87, accent, lineStroke * 0.7);
		out += el('path', { d: chainDots, fill: accent });
		out += el('path', { d: chain, fill: thread });
		return out;
	}
};

export default songket;
