import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 4, step: 1, default: 3 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 2.5, step: 0.25, default: 1.25 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
const SECTORS = 12;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
/** Format koordinat path: 2 desimal, tanpa `-0.00`. */
const f = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

/**
 * Tanda zodiak sungguhan (Aries sampai Pisces) yang disederhanakan jadi
 * primitif geometri — garis, busur, lingkaran — bukan glyph font, supaya
 * ekspornya sama di semua perangkat. Koordinat lokal: pusat tanda di
 * (0, 0), `s` setengah ukuran tanda, atas = -y. Pasangan yang mirip
 * dibedakan ujungnya: Virgo berakhir lingkaran di bawah, Scorpio panah
 * ke atas; Gemini garis lurus, Pisces busur berhadapan.
 */
function sign(index: number, s: number, stroke: string, width: number, accent: string): string {
	const line = { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' };
	const c = (v: number) => f(v * s);
	const dot = (x: number, y: number, r: number) =>
		el('circle', { cx: x * s, cy: y * s, r: r * s, fill: accent });
	const seg = (x1: number, y1: number, x2: number, y2: number) =>
		el('line', { x1: x1 * s, y1: y1 * s, x2: x2 * s, y2: y2 * s, ...line });
	const circ = (x: number, y: number, r: number) =>
		el('circle', { cx: x * s, cy: y * s, r: r * s, ...line });
	const path = (d: string) => el('path', { d, ...line, 'stroke-linejoin': 'round' });
	const poly = (pts: [number, number][]) =>
		el('polyline', {
			points: pts.map(([x, y]) => `${c(x)},${c(y)}`).join(' '),
			...line,
			'stroke-linejoin': 'round'
		});
	// Dua lengkung "m" bersama Virgo dan Scorpio.
	const humps =
		seg(-0.85, -0.55, -0.85, 0.9) +
		seg(-0.3, -0.55, -0.3, 0.9) +
		path(`M ${c(-0.85)} ${c(-0.55)} A ${c(0.275)} ${c(0.275)} 0 0 1 ${c(-0.3)} ${c(-0.55)}`) +
		path(`M ${c(-0.3)} ${c(-0.55)} A ${c(0.275)} ${c(0.275)} 0 0 1 ${c(0.25)} ${c(-0.55)}`);
	switch (index % SECTORS) {
		case 0: // Aries: batang tengah, tanduk melengkung keluar ke bawah.
			return (
				seg(0, -0.2, 0, 0.95) +
				path(
					`M ${c(0)} ${c(-0.2)} C ${c(-0.35)} ${c(-0.9)}, ${c(-1)} ${c(-0.85)}, ${c(-0.95)} ${c(-0.2)} ` +
						`C ${c(-0.93)} ${c(0.12)}, ${c(-0.72)} ${c(0.22)}, ${c(-0.58)} ${c(0.08)}`
				) +
				path(
					`M ${c(0)} ${c(-0.2)} C ${c(0.35)} ${c(-0.9)}, ${c(1)} ${c(-0.85)}, ${c(0.95)} ${c(-0.2)} ` +
						`C ${c(0.93)} ${c(0.12)}, ${c(0.72)} ${c(0.22)}, ${c(0.58)} ${c(0.08)}`
				)
			);
		case 1: // Taurus: lingkaran kepala, busur tanduk di atasnya.
			return (
				path(`M ${c(-0.95)} ${c(-0.95)} A ${c(1.15)} ${c(1.15)} 0 0 0 ${c(0.95)} ${c(-0.95)}`) +
				circ(0, 0.38, 0.52)
			);
		case 2: // Gemini: dua garis tegak lurus dengan tutup atas-bawah.
			return (
				seg(-0.5, -0.8, -0.5, 0.8) +
				seg(0.5, -0.8, 0.5, 0.8) +
				path(`M ${c(-0.9)} ${c(-0.72)} Q 0 ${c(-1)} ${c(0.9)} ${c(-0.72)}`) +
				path(`M ${c(-0.9)} ${c(0.72)} Q 0 ${c(1)} ${c(0.9)} ${c(0.72)}`)
			);
		case 3: // Cancer: dua lingkaran diagonal bertitik, ekor mendatar.
			return (
				circ(-0.42, -0.38, 0.36) +
				dot(-0.42, -0.38, 0.12) +
				seg(-0.05, -0.38, 0.9, -0.38) +
				circ(0.42, 0.38, 0.36) +
				dot(0.42, 0.38, 0.12) +
				seg(0.05, 0.38, -0.9, 0.38)
			);
		case 4: // Leo: lingkaran bawah-kiri, ekor melengkung naik berkait.
			return (
				circ(-0.38, 0.42, 0.5) +
				path(
					`M ${c(0.02)} ${c(0.18)} C ${c(0.55)} ${c(-0.05)}, ${c(0.3)} ${c(-0.75)}, ${c(0.68)} ${c(-0.92)} ` +
						`C ${c(0.98)} ${c(-0.98)}, ${c(0.95)} ${c(-0.62)}, ${c(0.7)} ${c(-0.6)}`
				)
			);
		case 5: // Virgo: lengkung "m", kaki ketiga berakhir lingkaran bersilang.
			return (
				humps + seg(0.25, -0.55, 0.25, 0.15) + circ(0.57, 0.5, 0.36) + seg(0.32, 0.82, 0.85, 0.18)
			);
		case 6: // Libra: kubah timbangan di atas garis alas.
			return (
				path(
					`M ${c(-0.95)} ${c(0.15)} H ${c(-0.38)} C ${c(-0.38)} ${c(-0.9)}, ${c(0.38)} ${c(-0.9)}, ` +
						`${c(0.38)} ${c(0.15)} H ${c(0.95)}`
				) + seg(-0.95, 0.75, 0.95, 0.75)
			);
		case 7: // Scorpio: lengkung "m", ekor naik jadi panah.
			return (
				humps +
				seg(0.25, -0.55, 0.25, 0.9) +
				seg(0.25, 0.9, 0.9, -0.7) +
				poly([
					[0.45, -0.7],
					[0.9, -0.7],
					[0.9, -0.25]
				])
			);
		case 8: // Sagittarius: panah diagonal dengan palang melintang.
			return (
				seg(-0.85, 0.85, 0.85, -0.85) +
				seg(0.25, -0.85, 0.85, -0.85) +
				seg(0.85, -0.85, 0.85, -0.25) +
				seg(-0.28, -0.42, 0.42, 0.28)
			);
		case 9: // Capricorn: lekuk V tajam, ekor lingkaran terpisah di bawah-kanan.
			return (
				poly([
					[-0.9, -0.9],
					[-0.25, 0.45],
					[0.3, -0.75]
				]) +
				seg(0.3, -0.75, 0.55, 0.07) +
				circ(0.55, 0.45, 0.38)
			);
		case 10: // Aquarius: dua gelombang zigzag sejajar.
			return (
				poly([
					[-0.95, -0.2],
					[-0.48, -0.62],
					[0, -0.2],
					[0.48, -0.62],
					[0.95, -0.2]
				]) +
				poly([
					[-0.95, 0.55],
					[-0.48, 0.13],
					[0, 0.55],
					[0.48, 0.13],
					[0.95, 0.55]
				])
			);
		default: // Pisces: dua busur berhadapan diikat garis mendatar.
			return (
				path(
					`M ${c(-0.4)} ${c(-0.9)} C ${c(-0.95)} ${c(-0.45)}, ${c(-0.95)} ${c(0.45)}, ${c(-0.4)} ${c(0.9)}`
				) +
				path(
					`M ${c(0.4)} ${c(-0.9)} C ${c(0.95)} ${c(-0.45)}, ${c(0.95)} ${c(0.45)}, ${c(0.4)} ${c(0.9)}`
				) +
				seg(-0.85, 0, 0.85, 0)
			);
	}
}

/**
 * Roda zodiak: cincin tetap pembagian derajat mengelilingi 12 sektor
 * bertanda zodiak geometris, dengan cincin-cincin dalam opsional.
 * `drift` memutar roda sektor terhadap skala derajat yang diam.
 */
const zodiacWheel: PatternModule = {
	id: 'zodiac-wheel',
	name: 'Zodiac Wheel',
	category: 'math',
	params: { layers: LAYERS, thickness: THICKNESS, drift: DRIFT },
	// Cincin lebih sedikit dan garis lebih tebal supaya roda terbaca kecil.
	thumbParams: { layers: 2, thickness: 2, drift: 0.2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const thickness = Number(params.thickness);
		const drift = Number(params.drift);
		const unit = Math.min(width, height);
		const cx = width / 2;
		const cy = height / 2;
		const radius = unit * 0.44;
		const stroke = Math.max(0.75, unit * 0.0035 * thickness);
		// Seed: rotasi palet sektor dan kerapatan bintang latar.
		const colorOffset = Math.floor(rng() * 3);
		const starRate = lerp(0.5, 1, rng());
		const line = colors[3];
		const accent = colors[4];
		const pt = (r: number, deg: number): [number, number] => {
			const rad = ((deg - 90) * Math.PI) / 180;
			return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
		};
		/** Path sektor cincin (annular sector) dari sudut a0 ke a1 derajat. */
		const band = (rOuter: number, rInner: number, a0: number, a1: number) => {
			const [x0, y0] = pt(rOuter, a0);
			const [x1, y1] = pt(rOuter, a1);
			const [x2, y2] = pt(rInner, a1);
			const [x3, y3] = pt(rInner, a0);
			const large = a1 - a0 > 180 ? 1 : 0;
			return (
				`M ${f(x0)} ${f(y0)} A ${f(rOuter)} ${f(rOuter)} 0 ${large} 1 ${f(x1)} ${f(y1)} ` +
				`L ${f(x2)} ${f(y2)} A ${f(rInner)} ${f(rInner)} 0 ${large} 0 ${f(x3)} ${f(y3)} Z`
			);
		};
		const ring = (r: number, opacity: number, w = stroke) =>
			el('circle', {
				cx,
				cy,
				r,
				fill: 'none',
				stroke: line,
				'stroke-width': w,
				'stroke-opacity': opacity
			});
		const radial = (r0: number, r1: number, deg: number, opacity: number, w = stroke) => {
			const [x1, y1] = pt(r0, deg);
			const [x2, y2] = pt(r1, deg);
			return el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke: line,
				'stroke-width': w,
				'stroke-opacity': opacity,
				'stroke-linecap': 'round'
			});
		};

		let out = el('rect', { width, height, fill: background });

		// Bintang latar samar di luar roda; posisi dari seed.
		const stars = Math.round(70 * starRate);
		for (let i = 0; i < stars; i++) {
			const x = rng() * width;
			const y = rng() * height;
			if (Math.hypot(x - cx, y - cy) < radius * 1.12) continue;
			out += el('circle', {
				cx: x,
				cy: y,
				r: unit * lerp(0.0016, 0.004, rng()),
				fill: accent,
				'fill-opacity': lerp(0.25, 0.7, rng())
			});
		}

		// Skala derajat tetap: garis tiap 5°, lebih panjang tiap 30° (batas
		// sektor) dan penanda belah ketupat kecil pada tiap batas sektor.
		// Skala dimampatkan ke dalam roda: penanda terluar di 1.095 radius
		// + setengah tingginya (maks 0.0225 radius saat thickness 2.5)
		// = 1.1175 radius = 0.4917 unit, jadi utuh di dalam bingkai pada
		// ukuran dan thickness berapa pun. Ukuran penanda hanya sebagian
		// mengikuti thickness supaya tetap terbaca saat garis tipis.
		for (let d = 0; d < 360; d += 5) {
			const major = d % 30 === 0;
			out += radial(
				radius * 1.015,
				radius * (major ? 1.065 : 1.04),
				d,
				major ? 0.9 : 0.45,
				major ? stroke : stroke * 0.7
			);
			if (major) {
				const [mx, my] = pt(radius * 1.095, d);
				const m = radius * (0.01 + 0.005 * thickness);
				out += el('polygon', {
					points: `${f(mx)},${f(my - m)} ${f(mx + m * 0.65)},${f(my)} ${f(mx)},${f(my + m)} ${f(mx - m * 0.65)},${f(my)}`,
					fill: accent,
					'fill-opacity': 0.9
				});
			}
		}
		out += ring(radius, 0.95, stroke * 1.3);

		// Cincin utama 12 sektor; drift memutarnya terhadap skala derajat.
		const spin = drift * 90;
		const rMainInner = radius * 0.8;
		for (let i = 0; i < SECTORS; i++) {
			const a0 = spin + i * 30;
			out += el('path', {
				d: band(radius, rMainInner, a0, a0 + 30),
				fill: colors[(i + colorOffset) % 3],
				'fill-opacity': lerp(0.16, 0.34, rng())
			});
			out += radial(rMainInner, radius, a0, 0.85);
			// Tanda zodiak di tengah sektor, tegak mengikuti arah tangen.
			// s = 0.06 radius: diameter tanda 0.12 radius, masih di dalam
			// pita sektor selebar 0.2 radius termasuk tebal garisnya.
			const mid = a0 + 15;
			const [sx, sy] = pt(radius * 0.9, mid);
			out += el(
				'g',
				{ transform: `translate(${f(sx)} ${f(sy)}) rotate(${f(mid)})` },
				sign(i, radius * 0.06, line, stroke * 0.9, accent)
			);
		}
		out += ring(rMainInner, 0.95, stroke * 1.15);

		// Cincin dalam berlawanan arah putar; tiap layer menambah satu cincin
		// pada slot tetapnya, jadi roda makin rapat ke pusat.
		const counter = -drift * 55;
		let innerEdge = rMainInner;
		if (layers >= 2) {
			// Cincin pembagian 36 (tiap 10°) dengan titik aksen tiap sektor.
			innerEdge = radius * 0.62;
			for (let i = 0; i < 36; i++) {
				const major = i % 3 === 0;
				out += radial(innerEdge, rMainInner, counter + i * 10, major ? 0.65 : 0.35, stroke * 0.75);
				if (major) {
					const [dx, dy] = pt(radius * 0.71, counter + i * 10 + 15);
					out += el('circle', {
						cx: dx,
						cy: dy,
						r: radius * 0.014 * thickness,
						fill: accent,
						'fill-opacity': 0.85
					});
				}
			}
			out += ring(innerEdge, 0.9);
		}
		if (layers >= 3) {
			// Cincin 24 sub-sektor berselang warna, bergeser setengah sektor.
			const rOuter = innerEdge;
			innerEdge = radius * 0.46;
			for (let i = 0; i < 24; i++) {
				const a0 = counter + 7.5 + i * 15;
				out += el('path', {
					d: band(rOuter, innerEdge, a0, a0 + 15),
					fill: colors[(i + colorOffset) % 3],
					'fill-opacity': i % 2 === 0 ? 0.3 : 0.12
				});
				out += radial(innerEdge, rOuter, a0, 0.5, stroke * 0.75);
			}
			out += ring(innerEdge, 0.9);
		}
		if (layers >= 4) {
			// Cincin titik: 12 titik besar dihubungi busur putus-putus.
			const rOuter = innerEdge;
			innerEdge = radius * 0.32;
			out += el('circle', {
				cx,
				cy,
				r: radius * 0.39,
				fill: 'none',
				stroke: accent,
				'stroke-width': stroke * 0.8,
				'stroke-opacity': 0.6,
				'stroke-dasharray': `${f(radius * 0.03)} ${f(radius * 0.022)}`
			});
			for (let i = 0; i < SECTORS; i++) {
				const [dx, dy] = pt(radius * 0.39, counter + i * 30 + 15);
				out += el('circle', {
					cx: dx,
					cy: dy,
					r: radius * 0.02 * thickness,
					fill: colors[(i + colorOffset) % 3],
					'fill-opacity': 0.9
				});
				out += radial(innerEdge, rOuter, counter + i * 30, 0.45, stroke * 0.75);
			}
			out += ring(innerEdge, 0.9);
		}

		// Pusat: cakram dengan bintang 12 penjuru dan titik tengah; ikut
		// berputar searah drift, lebih lambat dari cincin utama.
		const rCenter = innerEdge;
		out += el('circle', {
			cx,
			cy,
			r: rCenter,
			fill: colors[colorOffset % 3],
			'fill-opacity': 0.14
		});
		const starPoints: string[] = [];
		for (let i = 0; i < SECTORS * 2; i++) {
			const r = i % 2 === 0 ? rCenter * 0.78 : rCenter * 0.34;
			const [px, py] = pt(r, drift * 45 + i * 15);
			starPoints.push(`${f(px)},${f(py)}`);
		}
		out += el('polygon', {
			points: starPoints.join(' '),
			fill: 'none',
			stroke: line,
			'stroke-width': stroke * 0.85,
			'stroke-opacity': 0.75,
			'stroke-linejoin': 'round'
		});
		out += ring(rCenter * 0.52, 0.55, stroke * 0.8);
		out += el('circle', { cx, cy, r: Math.max(2, radius * 0.028 * thickness), fill: accent });
		return out;
	}
};

export default zodiacWheel;
