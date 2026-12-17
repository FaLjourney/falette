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
 * Tanda geometris abstrak per sektor, digambar dari primitif (bukan glyph
 * font zodiak) supaya hasilnya sama di semua perangkat. Koordinat lokal:
 * pusat tanda di (0, 0), `s` setengah ukuran tanda.
 */
function sign(index: number, s: number, stroke: string, width: number, accent: string): string {
	const line = { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' };
	const dot = (x: number, y: number, r: number, fill = accent) =>
		el('circle', { cx: x, cy: y, r, fill });
	const seg = (x1: number, y1: number, x2: number, y2: number) =>
		el('line', { x1, y1, x2, y2, ...line });
	switch (index % SECTORS) {
		case 0: // Lingkaran bertitik pusat.
			return el('circle', { cx: 0, cy: 0, r: s * 0.85, ...line }) + dot(0, 0, s * 0.28);
		case 1: // Segitiga.
			return el('polygon', {
				points: `0,${f(-s)} ${f(s * 0.9)},${f(s * 0.75)} ${f(-s * 0.9)},${f(s * 0.75)}`,
				...line,
				'stroke-linejoin': 'round'
			});
		case 2: // Belah ketupat.
			return el('polygon', {
				points: `0,${f(-s)} ${f(s * 0.7)},0 0,${f(s)} ${f(-s * 0.7)},0`,
				...line,
				'stroke-linejoin': 'round'
			});
		case 3: // Persegi.
			return el('rect', { x: -s * 0.75, y: -s * 0.75, width: s * 1.5, height: s * 1.5, ...line });
		case 4: // Salib tegak.
			return seg(0, -s, 0, s) + seg(-s, 0, s, 0);
		case 5: // Salib miring.
			return seg(-s * 0.8, -s * 0.8, s * 0.8, s * 0.8) + seg(s * 0.8, -s * 0.8, -s * 0.8, s * 0.8);
		case 6: // Setengah lingkaran terbuka ke bawah.
			return el('path', {
				d: `M ${f(-s)} ${f(s * 0.45)} A ${f(s)} ${f(s)} 0 0 1 ${f(s)} ${f(s * 0.45)}`,
				...line
			});
		case 7: // Tiga titik segitiga.
			return (
				dot(0, -s * 0.65, s * 0.3) +
				dot(-s * 0.7, s * 0.55, s * 0.3) +
				dot(s * 0.7, s * 0.55, s * 0.3)
			);
		case 8: // Chevron tunggal.
			return el('polyline', {
				points: `${f(-s)},${f(s * 0.55)} 0,${f(-s * 0.65)} ${f(s)},${f(s * 0.55)}`,
				...line,
				'stroke-linejoin': 'round'
			});
		case 9: // Dua garis sejajar.
			return seg(-s, -s * 0.45, s, -s * 0.45) + seg(-s, s * 0.45, s, s * 0.45);
		case 10: // Bulan sabit dari dua busur.
			return el('path', {
				d:
					`M ${f(s * 0.55)} ${f(-s)} A ${f(s * 1.05)} ${f(s * 1.05)} 0 1 0 ${f(s * 0.55)} ${f(s)} ` +
					`A ${f(s * 0.8)} ${f(s * 0.8)} 0 1 1 ${f(s * 0.55)} ${f(-s)} Z`,
				fill: accent,
				'fill-opacity': 0.85
			});
		default: // Bintang empat penjuru.
			return el('polygon', {
				points:
					`0,${f(-s)} ${f(s * 0.28)},${f(-s * 0.28)} ${f(s)},0 ${f(s * 0.28)},${f(s * 0.28)} ` +
					`0,${f(s)} ${f(-s * 0.28)},${f(s * 0.28)} ${f(-s)},0 ${f(-s * 0.28)},${f(-s * 0.28)}`,
				fill: accent,
				'fill-opacity': 0.85
			});
	}
}

/**
 * Roda zodiak: cincin tetap pembagian derajat mengelilingi 12 sektor
 * bertanda geometris abstrak, dengan cincin-cincin dalam opsional.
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
		for (let d = 0; d < 360; d += 5) {
			const major = d % 30 === 0;
			out += radial(
				radius * 1.02,
				radius * (major ? 1.1 : 1.055),
				d,
				major ? 0.9 : 0.45,
				major ? stroke : stroke * 0.7
			);
			if (major) {
				const [mx, my] = pt(radius * 1.145, d);
				const m = radius * 0.016 * thickness;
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
			// Tanda abstrak di tengah sektor, tegak mengikuti arah tangen.
			const mid = a0 + 15;
			const [sx, sy] = pt(radius * 0.9, mid);
			out += el(
				'g',
				{ transform: `translate(${f(sx)} ${f(sy)}) rotate(${f(mid)})` },
				sign(i, radius * 0.052, line, stroke * 0.9, accent)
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
