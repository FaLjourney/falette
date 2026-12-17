import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.1, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Balloon {
	cx: number;
	cy: number;
	w: number;
	depth: number;
	colorOffset: number;
}

/**
 * Satu panel vertikal balon: outline balon yang dipersempit horizontal.
 * Panel bersarang (penuh, 0,68, 0,38) membentuk lima garis panel yang
 * bertemu di mahkota dan mulut balon, tanpa clip path.
 */
function gore(cx: number, halfW: number, top: number, mouthY: number, mouthHalf: number): string {
	const h = mouthY - top;
	const cy = top + h * 0.46;
	const p = (x: number, y: number) => `${num(x)} ${num(y)}`;
	return [
		`M ${p(cx, top)}`,
		`C ${p(cx + halfW * 0.82, top)}, ${p(cx + halfW, cy - h * 0.34)}, ${p(cx + halfW, cy)}`,
		`C ${p(cx + halfW, cy + h * 0.3)}, ${p(cx + mouthHalf * 1.7, mouthY - h * 0.07)}, ${p(cx + mouthHalf, mouthY)}`,
		`L ${p(cx - mouthHalf, mouthY)}`,
		`C ${p(cx - mouthHalf * 1.7, mouthY - h * 0.07)}, ${p(cx - halfW, cy + h * 0.3)}, ${p(cx - halfW, cy)}`,
		`C ${p(cx - halfW, cy - h * 0.34)}, ${p(cx - halfW * 0.82, top)}, ${p(cx, top)}`,
		'Z'
	].join(' ');
}

/** Hot air balloons with vertical gores and small baskets, far ones smaller and fainter. */
const hotAirBalloons: PatternModule = {
	id: 'hot-air-balloons',
	name: 'Hot Air Balloons',
	category: 'sky-weather',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lebih sedikit dan lebih besar di thumbnail supaya panel dan keranjang terbaca.
	thumbParams: { density: 5, size: 1.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Balon terdekat selebar ~0,36 sisi terpendek; yang jauh menyusut
		// sampai sepertiganya. Softness mengatur seberapa pudar yang jauh.
		const nearW = unit * 0.36 * size;
		const farOpacity = lerp(0.9, 0.28, softness);

		// Kedalaman berstrata supaya selalu ada balon jauh dan dekat,
		// lalu posisi dicoba beberapa kali agar tidak saling menumpuk.
		const balloons: Balloon[] = [];
		for (let i = 0; i < density; i++) {
			const depth = (i + rng()) / density;
			const w = nearW * lerp(0.3, 1, depth ** 1.15) * lerp(0.85, 1.15, rng());
			const envH = w * 1.14;
			const totalH = envH + w * 0.42;
			let best: Balloon | null = null;
			let bestScore = -Infinity;
			for (let attempt = 0; attempt < 16; attempt++) {
				const cx = lerp(w * 0.55, width - w * 0.55, rng());
				// Balon jauh melayang lebih tinggi, yang dekat lebih rendah.
				const cyFrac = 0.14 + 0.62 * (0.65 * depth + 0.35 * rng());
				const cy = clamp(
					height * cyFrac,
					envH * 0.52,
					Math.max(envH * 0.52, height - totalH + envH * 0.46)
				);
				let score = Infinity;
				for (const other of balloons) {
					const dx = (cx - other.cx) / ((w + other.w) / 2);
					const dy = (cy - other.cy) / (((w + other.w) / 2) * 1.3);
					score = Math.min(score, Math.hypot(dx, dy));
				}
				if (score > bestScore) {
					bestScore = score;
					best = { cx, cy, w, depth, colorOffset: Math.floor(rng() * COLORS) };
				}
				if (score > 0.95) break;
			}
			if (best) balloons.push(best);
		}
		// Gambar dari yang terjauh supaya balon dekat menimpa yang jauh.
		balloons.sort((a, b) => a.depth - b.depth);

		let out = el('rect', { width, height, fill: background });
		for (const balloon of balloons) {
			const { cx, cy, w, depth } = balloon;
			const envH = w * 1.14;
			const top = cy - envH * 0.46;
			const mouthY = top + envH;
			const mouthHalf = w * 0.15;
			const opacity = lerp(farOpacity, 1, depth ** 0.8);
			const color = (shift: number) => colors[(balloon.colorOffset + shift) % COLORS];

			// Tiga panel bersarang = lima garis vertikal.
			const panels: Array<[number, number]> = [
				[0.5, 0],
				[0.34, 1],
				[0.19, 2]
			];
			for (const [halfFrac, shift] of panels) {
				out += el('path', {
					d: gore(cx, w * halfFrac, top, mouthY, mouthHalf * (halfFrac / 0.5)),
					fill: color(shift),
					'fill-opacity': opacity
				});
			}
			// Bibir mulut balon.
			out += el('rect', {
				x: cx - mouthHalf,
				y: mouthY - envH * 0.015,
				width: mouthHalf * 2,
				height: Math.max(1.5, envH * 0.045),
				rx: Math.max(0.75, w * 0.015),
				fill: color(4),
				'fill-opacity': opacity
			});

			// Tali dari mulut ke keranjang trapesium kecil di bawahnya.
			const basketTop = mouthY + w * 0.17;
			const basketW = w * 0.36;
			const basketH = w * 0.25;
			const ropeWidth = Math.max(1, w * 0.014);
			for (const side of [-1, 1]) {
				out += el('line', {
					x1: cx + side * mouthHalf * 0.85,
					y1: mouthY + envH * 0.02,
					x2: cx + side * basketW * 0.46,
					y2: basketTop,
					stroke: color(4),
					'stroke-width': ropeWidth,
					'stroke-opacity': opacity,
					'stroke-linecap': 'round'
				});
			}
			const bw = (t: number) => (basketW * lerp(1, 0.76, t)) / 2;
			out += el('path', {
				d: [
					`M ${num(cx - bw(0))} ${num(basketTop)}`,
					`L ${num(cx + bw(0))} ${num(basketTop)}`,
					`L ${num(cx + bw(1))} ${num(basketTop + basketH)}`,
					`L ${num(cx - bw(1))} ${num(basketTop + basketH)}`,
					'Z'
				].join(' '),
				fill: color(3),
				'fill-opacity': opacity
			});
			// Dua garis anyaman keranjang.
			for (const t of [0.36, 0.68]) {
				out += el('line', {
					x1: cx - bw(t),
					y1: basketTop + basketH * t,
					x2: cx + bw(t),
					y2: basketTop + basketH * t,
					stroke: background,
					'stroke-width': Math.max(1, w * 0.012),
					'stroke-opacity': 0.35 * opacity
				});
			}
		}
		return out;
	}
};

export default hotAirBalloons;
