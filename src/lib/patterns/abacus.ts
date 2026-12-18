import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 12, step: 1, default: 10 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.4, step: 0.05, default: 1 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah bingkai dan manik. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Sempoa satu bingkai kayu memenuhi kanvas: batang-batang horizontal
 * bertumpuk, tiap batang memikul manik lensa berwarna yang meluncur
 * terbelah dua kelompok oleh satu celah kosong. Jumlah manik kelompok
 * kiri tiap batang adalah digit dari seed, jadi tumpukan batangnya
 * terbaca sebagai bilangan. Warna tergelap jadi bingkai dan batang,
 * empat warna lain berputar per kolom manik seperti sempoa mainan.
 */
const abacus: PatternModule = {
	id: 'abacus',
	name: 'Abacus',
	category: 'geometry',
	params: { layers: LAYERS, density: DENSITY, size: SIZE },
	// Batang dan manik lebih sedikit serta lebih besar supaya celah
	// pembelah kelompok tetap terbaca di thumbnail pemilih.
	thumbParams: { layers: 5, density: 7, size: 1.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		// Seed: titik awal putaran warna kolom dan digit tiap batang.
		const colorOffset = Math.floor(rng() * (COLORS - 1));
		const digits: number[] = [];
		for (let r = 0; r < layers; r++) digits.push(Math.floor(rng() * (density + 1)));

		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const wood = sorted[0];
		const beadColors = sorted.slice(1);

		const unit = Math.min(width, height);
		const margin = unit * 0.055;
		const frame = clamp(unit * 0.038, 6, 64);
		const innerX = margin + frame;
		const innerY = margin + frame;
		const innerW = width - innerX * 2;
		const innerH = height - innerY * 2;
		const rowPitch = innerH / layers;
		// Satu celah selebar hampir satu manik memisahkan dua kelompok,
		// jadi slot manik dihitung dari density + celah itu.
		const gap = 0.95;
		const slot = innerW / (density + gap);
		// Manik lensa tegak: lebar mengikuti slot, tinggi mengikuti jarak
		// batang, masing-masing dibatasi proporsi lawannya supaya tidak
		// jadi garis tipis di kanvas sangat memanjang. Size membesarkan
		// keduanya sampai menyentuh batas slot/batangnya.
		const beadRx = Math.min(Math.min(slot * 0.42, rowPitch * 0.34) * size, slot * 0.48);
		const beadRy = Math.min(Math.min(rowPitch * 0.42, slot * 0.85) * size, rowPitch * 0.48);
		const rodW = clamp(unit * 0.006, 1.5, 7);

		let out = el('rect', { width, height, fill: background });
		// Bayangan lembut bingkai, lalu bingkai kayu dan papan dalamnya.
		out += el('rect', {
			x: margin + frame * 0.22,
			y: margin + frame * 0.3,
			width: width - margin * 2,
			height: height - margin * 2,
			rx: frame * 0.7,
			fill: wood,
			'fill-opacity': 0.16
		});
		out += el('rect', {
			x: margin,
			y: margin,
			width: width - margin * 2,
			height: height - margin * 2,
			rx: frame * 0.7,
			fill: wood
		});
		out += el('rect', {
			x: innerX,
			y: innerY,
			width: innerW,
			height: innerH,
			rx: frame * 0.35,
			fill: background
		});
		// Serat kayu: dua garis putus halus mengikuti bingkai atas-bawah.
		for (const y of [margin + frame / 2, height - margin - frame / 2]) {
			out += el('line', {
				x1: margin + frame * 0.9,
				y1: y,
				x2: width - margin - frame * 0.9,
				y2: y,
				stroke: background,
				'stroke-width': clamp(frame * 0.07, 1, 3),
				'stroke-dasharray': `${clamp(frame * 1.6, 8, 42)} ${clamp(frame * 0.9, 5, 24)}`,
				'stroke-opacity': 0.22,
				'stroke-linecap': 'round'
			});
		}
		// Pasak sudut bingkai.
		for (const cx of [margin + frame / 2, width - margin - frame / 2]) {
			for (const cy of [margin + frame / 2, height - margin - frame / 2]) {
				out += el('circle', {
					cx,
					cy,
					r: clamp(frame * 0.16, 2, 9),
					fill: background,
					'fill-opacity': 0.75
				});
			}
		}

		for (let r = 0; r < layers; r++) {
			const cy = innerY + rowPitch * (r + 0.5);
			// Batang horizontal tempat manik meluncur, ujungnya masuk bingkai.
			out += el('line', {
				x1: margin + frame * 0.35,
				y1: cy,
				x2: width - margin - frame * 0.35,
				y2: cy,
				stroke: wood,
				'stroke-width': rodW,
				'stroke-linecap': 'round',
				'stroke-opacity': 0.55
			});
			const left = digits[r];
			for (let i = 0; i < density; i++) {
				// Manik sesudah digit digeser melewati celah kelompok.
				const cx = innerX + slot * (i + 0.5 + (i >= left ? gap : 0));
				const fill = beadColors[(i + colorOffset) % (COLORS - 1)];
				// Badan lensa manik: dua busur bertemu di ujung atas-bawah.
				out += el('path', {
					d:
						`M${num(cx)} ${num(cy - beadRy)} Q${num(cx + beadRx * 1.55)} ${num(cy)} ` +
						`${num(cx)} ${num(cy + beadRy)} Q${num(cx - beadRx * 1.55)} ${num(cy)} ` +
						`${num(cx)} ${num(cy - beadRy)} Z`,
					fill,
					stroke: wood,
					'stroke-width': clamp(beadRx * 0.09, 0.8, 2.5),
					'stroke-opacity': 0.35,
					'stroke-linejoin': 'round'
				});
				// Kilau kecil di bahu kiri atas manik.
				out += el('ellipse', {
					cx: cx - beadRx * 0.34,
					cy: cy - beadRy * 0.42,
					rx: Math.max(0.8, beadRx * 0.2),
					ry: Math.max(1.2, beadRy * 0.17),
					fill: background,
					'fill-opacity': 0.55,
					transform: `rotate(-18 ${num(cx - beadRx * 0.34)} ${num(cy - beadRy * 0.42)})`
				});
			}
		}
		return out;
	}
};

export default abacus;
