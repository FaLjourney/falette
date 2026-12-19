import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Lantern {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	/** Setengah lebar mulut datar di kutub atas/bawah lampion. */
	mouth: number;
	depth: number;
	hanging: boolean;
	colorIndex: number;
}

/**
 * Badan lampion kertas: hampir bulat/oval dengan kutub atas dan bawah
 * datar (tempat tutup), sisi menggembung penuh di tengah.
 */
function bodyPath(cx: number, cy: number, rx: number, ry: number, mouth: number): string {
	const p = (x: number, y: number) => `${num(x)} ${num(y)}`;
	const top = cy - ry;
	const bottom = cy + ry;
	return [
		`M ${p(cx - mouth, top)}`,
		`C ${p(cx - rx * 0.94, top + ry * 0.1)}, ${p(cx - rx, cy - ry * 0.48)}, ${p(cx - rx, cy)}`,
		`C ${p(cx - rx, cy + ry * 0.48)}, ${p(cx - rx * 0.94, bottom - ry * 0.1)}, ${p(cx - mouth, bottom)}`,
		`L ${p(cx + mouth, bottom)}`,
		`C ${p(cx + rx * 0.94, bottom - ry * 0.1)}, ${p(cx + rx, cy + ry * 0.48)}, ${p(cx + rx, cy)}`,
		`C ${p(cx + rx, cy - ry * 0.48)}, ${p(cx + rx * 0.94, top + ry * 0.1)}, ${p(cx + mouth, top)}`,
		'Z'
	].join(' ');
}

/**
 * Rusuk vertikal: kurva meridian dari mulut atas ke mulut bawah yang
 * menggembung mengikuti badan. Kontrol kuadratik digeser dua kali lipat
 * supaya titik tengah kurva tepat di fraksi `f` lebar badan.
 */
function ribPath(cx: number, cy: number, rx: number, ry: number, mouth: number, f: number): string {
	const controlX = cx + f * (2 * rx - mouth);
	return (
		`M ${num(cx + f * mouth)} ${num(cy - ry)} ` +
		`Q ${num(controlX)} ${num(cy)} ${num(cx + f * mouth)} ${num(cy + ry)}`
	);
}

/** Paper lanterns glowing from within, some hanging on strings, some drifting up far away. */
const lanterns: PatternModule = {
	id: 'lanterns',
	name: 'Lanterns',
	category: 'landscape',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lebih sedikit dan lebih besar di thumbnail supaya rusuk dan cahayanya terbaca.
	thumbParams: { density: 5, size: 1.25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Seed: rotasi peran warna, jadi tiap seed beda warna lampionnya.
		const offset = Math.floor(rng() * COLORS);

		// Lampion terdekat selebar ~0,22 sisi terpendek; yang jauh menyusut
		// sampai sepertiganya dan memudar. Softness melebarkan halo cahaya,
		// membuat kertas makin tembus cahaya, dan rusuk makin samar.
		const nearRx = unit * 0.11 * size;
		const farOpacity = lerp(0.88, 0.38, softness);
		const haloScale = lerp(1.3, 2.1, softness);
		const haloOpacity = lerp(0.1, 0.34, softness);
		const paperOpacity = lerp(1, 0.82, softness);
		const ribOpacity = lerp(0.34, 0.16, softness);

		let out = el('rect', { width, height, fill: background });

		// Gradien halo (warna badan memudar ke transparan) dan inti cahaya
		// di dalam kertas (warna lain yang menyala dari tengah) per warna.
		let defs = '';
		for (let i = 0; i < COLORS; i++) {
			const haloStops =
				el('stop', { offset: '0%', 'stop-color': colors[i], 'stop-opacity': 0.55 }) +
				el('stop', { offset: '55%', 'stop-color': colors[i], 'stop-opacity': 0.18 }) +
				el('stop', { offset: '100%', 'stop-color': colors[i], 'stop-opacity': 0 });
			defs += el('radialGradient', { id: `lanterns-halo-${i}` }, haloStops);
			const coreColor = colors[(i + 2) % COLORS];
			const coreStops =
				el('stop', { offset: '0%', 'stop-color': coreColor, 'stop-opacity': 0.9 }) +
				el('stop', { offset: '60%', 'stop-color': coreColor, 'stop-opacity': 0.38 }) +
				el('stop', { offset: '100%', 'stop-color': coreColor, 'stop-opacity': 0 });
			defs += el('radialGradient', { id: `lanterns-core-${i}` }, coreStops);
		}
		out += el('defs', {}, defs);

		// Bara kecil yang ikut naik, jarang dan redup supaya tetap tenang.
		const embers = Math.round(density * 2);
		for (let i = 0; i < embers; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * lerp(0.002, 0.005, rng() ** 2),
				fill: colors[(offset + i) % COLORS],
				'fill-opacity': lerp(0.1, 0.3, rng()) * lerp(0.7, 1, softness)
			});
		}

		// Kedalaman berstrata supaya selalu ada lampion jauh dan dekat,
		// lalu posisi dicoba beberapa kali agar badan tidak saling menumpuk.
		const lanternList: Lantern[] = [];
		for (let i = 0; i < density; i++) {
			const depth = (i + rng()) / density;
			const rx = nearRx * lerp(0.32, 1, depth ** 1.1) * lerp(0.88, 1.12, rng());
			const ry = rx * lerp(0.8, 1.04, rng());
			const mouth = rx * lerp(0.32, 0.44, rng());
			// Yang jauh melayang naik bebas; yang dekat kebanyakan menggantung.
			const hanging = depth > 0.38 && rng() < 0.8;
			let best: Lantern | null = null;
			let bestScore = -Infinity;
			for (let attempt = 0; attempt < 20; attempt++) {
				const cx = lerp(rx * 1.05, Math.max(rx * 1.05, width - rx * 1.05), rng());
				// Yang jauh lebih tinggi (sudah naik), yang dekat lebih rendah.
				// Rentang 0,10–0,84: yang jauh tetap di sekitar seperempat
				// atas, yang dekat kini mencapai sepertiga bawah. Clamp di
				// bawah menyisakan 1,7 ry dari pusat, cukup untuk badan,
				// tutup, dan rumbai (total ±1,55 ry) tanpa terkliping.
				const cyFrac = 0.1 + 0.74 * (0.68 * depth + 0.32 * rng());
				const minCy = hanging ? ry + height * 0.08 : ry * 1.05;
				const cy = clamp(height * cyFrac, minCy, Math.max(minCy, height - ry * 1.7));
				let score = Infinity;
				for (const other of lanternList) {
					const dx = (cx - other.cx) / (rx + other.rx);
					const dy = (cy - other.cy) / (ry + other.ry);
					score = Math.min(score, Math.hypot(dx, dy));
				}
				if (score > bestScore) {
					bestScore = score;
					best = {
						cx,
						cy,
						rx,
						ry,
						mouth,
						depth,
						hanging,
						colorIndex: (offset + i) % COLORS
					};
				}
				if (score > 1.08) break;
			}
			if (best) lanternList.push(best);
		}
		// Gambar dari yang terjauh supaya lampion dekat menimpa yang jauh.
		lanternList.sort((a, b) => a.depth - b.depth);

		for (const lantern of lanternList) {
			const { cx, cy, rx, ry, mouth, depth, hanging, colorIndex } = lantern;
			const alpha = lerp(farOpacity, 1, depth ** 0.8);
			const body = colors[colorIndex];
			const cap = colors[(colorIndex + 3) % COLORS];
			const string = colors[(colorIndex + 4) % COLORS];
			const top = cy - ry;
			const bottom = cy + ry;
			const capH = Math.max(2, ry * 0.1);

			// Halo cahaya yang tumpah ke udara di sekeliling lampion.
			out += el('ellipse', {
				cx,
				cy,
				rx: rx * haloScale,
				ry: ry * haloScale,
				fill: `url(#lanterns-halo-${colorIndex})`,
				'fill-opacity': haloOpacity * alpha
			});

			// Tali gantungan lurus ke tepi atas, dengan manik kecil di tutup.
			if (hanging) {
				out += el('line', {
					x1: cx,
					y1: 0,
					x2: cx,
					y2: top - capH * 0.4,
					stroke: string,
					'stroke-width': Math.max(1, rx * 0.02),
					'stroke-opacity': 0.55 * alpha
				});
				out += el('circle', {
					cx,
					cy: top - capH * 0.75,
					r: Math.max(1.2, rx * 0.055),
					fill: cap,
					'fill-opacity': alpha
				});
			}

			// Kertas lampion, lalu cahaya dari dalam yang menyala di
			// sepertiga bawah tempat apinya berada.
			out += el('path', {
				d: bodyPath(cx, cy, rx, ry, mouth),
				fill: body,
				'fill-opacity': paperOpacity * alpha
			});
			out += el('ellipse', {
				cx,
				cy: cy + ry * 0.16,
				rx: rx * 0.66,
				ry: ry * 0.66,
				fill: `url(#lanterns-core-${colorIndex})`,
				'fill-opacity': lerp(0.55, 0.9, softness) * alpha
			});

			// Rusuk vertikal rangka bambu di balik kertas.
			for (const f of [-0.82, -0.55, -0.28, 0, 0.28, 0.55, 0.82]) {
				out += el('path', {
					d: ribPath(cx, cy, rx, ry, mouth, f),
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(0.7, rx * 0.02),
					'stroke-linecap': 'round',
					'stroke-opacity': ribOpacity * alpha
				});
			}

			// Tutup datar di kedua kutub.
			for (const capY of [top - capH / 2, bottom - capH / 2]) {
				out += el('rect', {
					x: cx - mouth * 1.08,
					y: capY,
					width: mouth * 2.16,
					height: capH,
					rx: capH * 0.35,
					fill: cap,
					'fill-opacity': alpha
				});
			}

			if (hanging) {
				// Rumbai benang di bawah tutup bawah.
				const tasselTop = bottom + capH * 0.5;
				const tasselLen = ry * 0.5;
				for (let s = -2; s <= 2; s++) {
					out += el('line', {
						x1: cx + s * mouth * 0.16,
						y1: tasselTop,
						x2: cx + s * mouth * 0.3,
						y2: tasselTop + tasselLen * lerp(1, 0.82, Math.abs(s) / 2),
						stroke: cap,
						'stroke-width': Math.max(0.8, rx * 0.018),
						'stroke-linecap': 'round',
						'stroke-opacity': 0.75 * alpha
					});
				}
			} else {
				// Mulut bawah lampion melayang: lubang gelap tempat udara
				// panas masuk, digambar sebagai elips latar yang samar.
				out += el('ellipse', {
					cx,
					cy: bottom + capH * 0.3,
					rx: mouth * 0.82,
					ry: Math.max(1.2, ry * 0.07),
					fill: background,
					'fill-opacity': 0.4 * alpha
				});
			}
		}
		return out;
	}
};

export default lanterns;
