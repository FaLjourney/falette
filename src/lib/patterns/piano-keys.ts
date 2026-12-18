import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 7, max: 28, step: 1, default: 14 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.45, max: 0.95, step: 0.05, default: 0.75 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah tuts putih dan hitam. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Tuts piano dilihat dari atas: tuts putih panjang, tuts hitam pendek
 * berkelompok dua-tiga (sesudah C-D dan F-G-A, tidak ada sesudah E dan B),
 * dengan panel atas ala synth dan lampu indikator warna palet.
 */
const pianoKeys: PatternModule = {
	id: 'piano-keys',
	name: 'Piano Keys',
	category: 'retro-digital',
	params: { density: DENSITY, height: HEIGHT, drift: DRIFT },
	// Tuts lebih sedikit dan keyboard lebih tinggi supaya kelompok
	// dua-tiga tuts hitamnya tetap terbaca di thumbnail.
	thumbParams: { density: 10, height: 0.85, drift: 0.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const drift = Number(params.drift);
		// Seed: nada awal di tepi kiri dan rotasi warna panel.
		const startNote = Math.floor(rng() * 7);
		const colorOffset = Math.floor(rng() * COLORS);

		// Tuts putih mengambil warna paling terang (latar ikut dipertimbangkan,
		// jadi varian terang dapat tuts putih sungguhan), tuts hitam warna
		// palet paling gelap; tiga warna tengah jadi panel, felt, dan aksen.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const blackFill = sorted[0];
		const whiteFill =
			luminance(background) > luminance(sorted[COLORS - 1]) ? background : sorted[COLORS - 1];
		const mids = sorted.slice(1, COLORS - 1);
		const panelFill = mids[colorOffset % mids.length];
		const feltFill = mids[(colorOffset + 1) % mids.length];
		const accentFill = mids[(colorOffset + 2) % mids.length];

		const totalH = height * Number(params.height);
		const top = (height - totalH) / 2;
		const panelH = totalH * 0.15;
		const frontH = totalH * 0.04;
		const whiteTop = top + panelH;
		const whiteLen = totalH - panelH - frontH;
		const keyW = width / density;
		const gap = clamp(keyW * 0.045, 1, 4);

		let out = el('rect', { width, height, fill: background });

		// Panel atas: badan synth, pelat nama di tengah, lampu indikator
		// satu per warna palet di kiri, dan celah speaker di kanan.
		out += el('rect', { x: 0, y: top, width, height: panelH, fill: panelFill });
		out += el('rect', {
			x: 0,
			y: top,
			width,
			height: Math.max(1.5, panelH * 0.05),
			fill: blackFill,
			'fill-opacity': 0.35
		});
		const plateW = width * 0.18;
		const plateH = panelH * 0.36;
		out += el('rect', {
			x: (width - plateW) / 2,
			y: top + (panelH - plateH) / 2,
			width: plateW,
			height: plateH,
			rx: plateH / 2,
			fill: whiteFill,
			'fill-opacity': 0.9
		});
		out += el('circle', {
			cx: width / 2,
			cy: top + panelH / 2,
			r: Math.max(1.5, plateH * 0.16),
			fill: accentFill
		});
		const dotR = clamp(Math.min(panelH * 0.09, width * 0.012), 1.5, 6);
		for (let i = 0; i < COLORS; i++) {
			out += el('circle', {
				cx: width * 0.05 + i * dotR * 3.4,
				cy: top + panelH / 2,
				r: dotR,
				fill: colors[(i + colorOffset) % COLORS],
				'fill-opacity': 0.55 + rng() * 0.45
			});
		}
		for (let i = 0; i < 4; i++) {
			out += el('rect', {
				x: width * 0.83,
				y: top + panelH * (0.24 + i * 0.17),
				width: width * 0.12,
				height: Math.max(1, panelH * 0.045),
				fill: blackFill,
				'fill-opacity': 0.35
			});
		}
		// Garis felt di pangkal tuts, khas piano.
		out += el('rect', {
			x: 0,
			y: whiteTop - Math.max(2, totalH * 0.012),
			width,
			height: Math.max(2, totalH * 0.012),
			fill: feltFill
		});

		// Alas gelap di bawah tuts putih: celah antar tuts menampakkannya
		// sebagai garis pemisah. Bayangan hitam netral, bukan warna palet
		// tergelap, karena palet pastel tidak punya warna gelap dan di
		// varian terang tuts putihnya sendiri sewarna latar — tanpa alas
		// dan garis tepi ini badan keyboard bawah tampak kosong dan tuts
		// yang ditekan melayang.
		out += el('rect', {
			x: 0,
			y: whiteTop,
			width,
			height: whiteLen,
			fill: '#000000',
			'fill-opacity': 0.16
		});

		// Tuts putih, digeser drift selebar sebagian tuts sehingga tepi
		// kiri/kanan terpotong seperti keyboard sungguhan yang lebih lebar
		// dari bingkai. Garis tepi tiap tuts berjalan sepanjang tuts,
		// jadi tuts terbaca utuh sampai rel depan di kedua varian.
		// Sebagian kecil tuts "ditekan": berwarna aksen.
		const keyStroke = clamp(keyW * 0.035, 1, 3);
		for (let i = -1; i <= density; i++) {
			const x = (i - drift) * keyW;
			const isPressed = rng() < 0.09;
			out += el('rect', {
				x: x + gap / 2,
				y: whiteTop,
				width: keyW - gap,
				height: whiteLen,
				fill: whiteFill,
				stroke: '#000000',
				'stroke-width': keyStroke,
				'stroke-opacity': 0.28
			});
			if (isPressed) {
				out += el('rect', {
					x: x + gap / 2,
					y: whiteTop,
					width: keyW - gap,
					height: whiteLen,
					fill: accentFill,
					'fill-opacity': 0.4
				});
			}
		}
		// Teduh tipis di muka tuts putih supaya bidangnya beda dari latar
		// halaman, lalu bayangan muka depan di ujung bawahnya.
		out += el('rect', {
			x: 0,
			y: whiteTop,
			width,
			height: whiteLen,
			fill: '#000000',
			'fill-opacity': 0.05
		});
		out += el('rect', {
			x: 0,
			y: whiteTop + whiteLen * 0.965,
			width,
			height: whiteLen * 0.035,
			fill: '#000000',
			'fill-opacity': 0.14
		});

		// Tuts hitam di batas antar tuts putih, kecuali sesudah E (2) dan
		// B (6) — dari situlah kelompok dua dan tiga yang khas terbentuk.
		const blackW = keyW * 0.62;
		const blackLen = whiteLen * 0.62;
		for (let i = -1; i < density; i++) {
			const note = (((startNote + i) % 7) + 7) % 7;
			const isPressed = rng() < 0.07;
			if (note === 2 || note === 6) continue;
			const cx = (i + 1 - drift) * keyW;
			out += el('rect', {
				x: cx - blackW / 2 + gap,
				y: whiteTop + gap,
				width: blackW,
				height: blackLen,
				rx: blackW * 0.1,
				fill: blackFill,
				'fill-opacity': 0.18
			});
			out += el('rect', {
				x: cx - blackW / 2,
				y: whiteTop,
				width: blackW,
				height: blackLen,
				rx: blackW * 0.1,
				fill: isPressed ? accentFill : blackFill
			});
			// Sisi miring tuts hitam menangkap cahaya.
			out += el('rect', {
				x: cx - blackW / 2 + blackW * 0.12,
				y: whiteTop + blackLen * 0.04,
				width: blackW * 0.16,
				height: blackLen * 0.88,
				rx: blackW * 0.08,
				fill: whiteFill,
				'fill-opacity': 0.18
			});
		}

		// Rel depan di bawah tuts putih menutup badan keyboard.
		out += el('rect', { x: 0, y: whiteTop + whiteLen, width, height: frontH, fill: panelFill });
		out += el('rect', {
			x: 0,
			y: whiteTop + whiteLen,
			width,
			height: frontH,
			fill: blackFill,
			'fill-opacity': 0.25
		});
		return out;
	}
};

export default pianoKeys;
