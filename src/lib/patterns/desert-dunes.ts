import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 4 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const ANGLE: NumberParamDef = { type: 'number', min: -35, max: 35, step: 5, default: 20 };

const COLORS = 5;
/** Titik contoh sepanjang punggungan; cukup rapat agar lengkungnya mulus di wallpaper besar. */
const SAMPLES = 72;

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

type Pt = [number, number];

/** Luminansi relatif kasar, untuk memilah bidang terang dan bidang bayang dari palet apa pun. */
function luminance(hex: string): number {
	const n = parseInt(hex.slice(1), 16);
	return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
}

/** Path tertutup dari titik-titik berurutan. */
function closedPath(pts: Pt[]): string {
	return `M${pts.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
}

/**
 * Punggung bukit pasir tajam: tiap bukit dua bidang datar kontras yang
 * bertemu di garis punggungan melengkung — bidang bayang curam tepat di
 * bawah punggungan, bidang terang landai di bawahnya. Bidang bayang
 * mengembang di satu ruas lalu menyempit sampai hampir hilang di ujungnya,
 * jadi punggungannya tidak terbaca sebagai lapisan mulus sewarna.
 */
const desertDunes: PatternModule = {
	id: 'desert-dunes',
	name: 'Desert Dunes',
	category: 'landscape',
	params: { layers: LAYERS, curve: CURVE, angle: ANGLE },
	// Bukit lebih sedikit dan lebih miring di thumbnail supaya punggungannya terbaca.
	thumbParams: { layers: 3, curve: 0.7, angle: 25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const curve = Number(params.curve);
		const angle = Number(params.angle);
		const unit = Math.min(width, height);

		// Palet diurutkan gelap ke terang: bidang bayang selalu mengambil
		// separuh gelap, bidang terang separuh terang, di varian mana pun.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));

		// Seed: arah lengkung S bersama, lalu slot tiap bukit. Jumlah undian
		// tetap (slot maksimum) supaya mengubah layers tidak mengacak bukit
		// belakang dan depan; bukit tambahan menyisip di tengah.
		const bowSign = rng() < 0.5 ? -1 : 1;
		const slots = Array.from({ length: LAYERS.max }, () => ({
			phase: lerp(-0.6, 0.6, rng()),
			freq: lerp(0.75, 1.15, rng()),
			amp: lerp(0.7, 1.15, rng()),
			jitter: lerp(-0.012, 0.012, rng()),
			bumpStart: lerp(-0.15, 0.4, rng()),
			bumpWidth: lerp(0.5, 0.95, rng())
		}));
		const slotFor = (i: number) => slots[i === 0 ? 0 : i === layers - 1 ? 1 : i + 1];

		// Kemiringan punggungan dan amplitudo lengkungnya, diskalakan ke sisi
		// pendek supaya sudut yang sama terasa mirip di potret dan lanskap.
		const tiltHalf = Math.tan((angle * Math.PI) / 180) * unit * 0.38;
		const bowAmp = curve * unit * 0.1;

		const bases = Array.from({ length: layers }, (_, i) => {
			const t = layers === 1 ? 1 : i / (layers - 1);
			return height * (lerp(0.34, 0.79, t ** 0.95) + slotFor(i).jitter);
		});

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < layers; i++) {
			const t = layers === 1 ? 1 : i / (layers - 1);
			const slot = slotFor(i);
			const base = bases[i];
			const gap = (i + 1 < layers ? bases[i + 1] : height * 1.02) - base;

			const crest: Pt[] = [];
			const shadowEdge: Pt[] = [];
			for (let s = 0; s <= SAMPLES; s++) {
				const u = lerp(-0.03, 1.03, s / SAMPLES);
				const x = u * width;
				const y =
					base +
					tiltHalf * (2 * u - 1) +
					bowSign * bowAmp * slot.amp * Math.sin(Math.PI * slot.freq * (2 * u - 1) + slot.phase);
				crest.push([x, y]);
				// Bidang bayang mengembang di ruas seed-nya lalu menyempit ke
				// garis tipis di kedua ujung, bukan pita selebar tetap.
				const local = (u - slot.bumpStart) / slot.bumpWidth;
				const bump = local > 0 && local < 1 ? Math.sin(Math.PI * local) ** 1.5 : 0;
				shadowEdge.push([x, y + gap * (0.08 + 0.5 * bump)]);
			}

			// Bukit belakang lebih pucat, bukit depan lebih pekat; pasangan
			// terang/bayang selalu terpaut dua tingkat luminansi.
			const lit = sorted[Math.round(lerp(COLORS - 1, 2, t))];
			const shadow = sorted[Math.round(lerp(2, 0, t))];

			// Bidang terang digambar sebagai siluet penuh sampai bawah, lalu
			// bidang bayang menimpanya: tepi keduanya bertemu tanpa celah.
			const bottom = height * 1.03;
			out += el('path', {
				d: closedPath([...crest, [crest[SAMPLES][0], bottom], [crest[0][0], bottom]]),
				fill: lit
			});
			out += el('path', { d: closedPath([...crest, ...shadowEdge.reverse()]), fill: shadow });
		}
		return out;
	}
};

export default desertDunes;
