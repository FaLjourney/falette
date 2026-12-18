import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.1, default: 1 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Kite {
	cx: number;
	cy: number;
	h: number;
	depth: number;
	tilt: number;
	dir: number;
	phase: number;
	tailFrac: number;
	colorOffset: number;
}

/** Diamond kites tilted by the wind, ribbon tails curving down behind them. */
const kites: PatternModule = {
	id: 'kites',
	name: 'Kites',
	category: 'landscape',
	params: { density: DENSITY, size: SIZE, curve: CURVE },
	// Lebih sedikit dan lebih besar di thumbnail supaya belah ketupat dan pita ekor terbaca.
	thumbParams: { density: 5, size: 1.25, curve: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const curve = Number(params.curve);
		const unit = Math.min(width, height);
		// Layang terdekat setinggi ~0,3 sisi terpendek (dibatasi tinggi kanvas
		// supaya ekornya muat); yang jauh menyusut sampai sepertiganya.
		const nearH = Math.min(unit * 0.3, height * 0.26) * size;

		// Kedalaman berstrata supaya selalu ada layang jauh dan dekat,
		// lalu posisi dicoba beberapa kali agar tidak saling menumpuk.
		const placed: Kite[] = [];
		for (let i = 0; i < density; i++) {
			const depth = (i + rng()) / density;
			const h = nearH * lerp(0.34, 1, depth ** 1.1) * lerp(0.85, 1.15, rng());
			const tailFrac = lerp(1.25, 1.65, rng());
			let best: Kite | null = null;
			let bestScore = -Infinity;
			for (let attempt = 0; attempt < 16; attempt++) {
				const cx = lerp(h * 0.5, width - h * 0.5, rng());
				// Layang jauh melayang lebih tinggi, yang dekat lebih rendah;
				// cy dibatasi agar ujung ekor tetap di dalam kanvas.
				const cyFrac = 0.1 + 0.55 * (0.65 * depth + 0.35 * rng());
				const cyMax = height - h * (0.62 + tailFrac * 0.92);
				const cy = clamp(height * cyFrac, h * 0.45, Math.max(h * 0.45, cyMax));
				let score = Infinity;
				for (const other of placed) {
					const dx = (cx - other.cx) / ((h + other.h) / 2);
					const dy = (cy - other.cy) / (((h + other.h) / 2) * 1.5);
					score = Math.min(score, Math.hypot(dx, dy));
				}
				if (score > bestScore) {
					bestScore = score;
					best = {
						cx,
						cy,
						h,
						depth,
						tilt: lerp(-0.22, 0.22, rng()),
						dir: rng() < 0.5 ? -1 : 1,
						phase: rng() * Math.PI * 2,
						tailFrac,
						colorOffset: Math.floor(rng() * COLORS)
					};
				}
				if (score > 0.9) break;
			}
			if (best) placed.push(best);
		}
		// Gambar dari yang terjauh supaya layang dekat menimpa yang jauh.
		placed.sort((a, b) => a.depth - b.depth);

		let out = el('rect', { width, height, fill: background });
		for (const kite of placed) {
			const { cx, cy, h, depth } = kite;
			const opacity = lerp(0.55, 1, depth ** 0.8);
			const color = (shift: number) => colors[(kite.colorOffset + shift) % COLORS];
			const cos = Math.cos(kite.tilt);
			const sin = Math.sin(kite.tilt);
			// Titik lokal belah ketupat diputar sebesar tilt angin.
			const pt = (x: number, y: number): [number, number] => [
				cx + x * cos - y * sin,
				cy + x * sin + y * cos
			];
			const top = pt(0, -h * 0.4);
			const left = pt(-h * 0.32, -h * 0.05);
			const right = pt(h * 0.32, -h * 0.05);
			const bottom = pt(0, h * 0.6);
			const hub = pt(0, -h * 0.05);
			const poly = (points: Array<[number, number]>) =>
				points.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

			// Ekor dulu (di belakang badan): benang melengkung ke bawah.
			// Curve 0 = hampir lurus turun, curve 1 = menyapu jauh ke samping
			// dengan gelombang; arah sapuan mengikuti dir tiap layang.
			const tailLen = h * kite.tailFrac;
			const tailPoint = (t: number): [number, number] => {
				const sweep = kite.dir * curve * tailLen * 0.42 * t ** 1.35;
				const wave = Math.sin(t * 5.2 + kite.phase) * tailLen * (0.015 + 0.075 * curve) * t;
				return [bottom[0] + sweep + wave, bottom[1] + tailLen * t * (1 - 0.16 * curve * t)];
			};
			const steps = 28;
			let d = '';
			for (let s = 0; s <= steps; s++) {
				const [x, y] = tailPoint(s / steps);
				d += `${s === 0 ? 'M' : 'L'} ${num(x)} ${num(y)} `;
			}
			out += el('path', {
				d: d.trim(),
				fill: 'none',
				stroke: color(4),
				'stroke-width': Math.max(1, h * 0.014),
				'stroke-opacity': opacity,
				'stroke-linecap': 'round'
			});
			// Pita bowtie di sepanjang ekor, tegak lurus arah benang,
			// warna bergantian supaya ekor terbaca dari jauh.
			for (let b = 0; b < 5; b++) {
				const t = 0.16 + b * 0.2;
				const [x, y] = tailPoint(t);
				const [nx, ny] = tailPoint(Math.min(1, t + 0.03));
				const angle = Math.atan2(ny - y, nx - x) + Math.PI / 2;
				const bow = h * lerp(0.11, 0.075, t);
				const ux = Math.cos(angle);
				const uy = Math.sin(angle);
				const vx = -uy;
				const vy = ux;
				const tip = (su: number, sv: number): [number, number] => [
					x + ux * bow * su + vx * bow * 0.42 * sv,
					y + uy * bow * su + vy * bow * 0.42 * sv
				];
				const tri = (side: number) => {
					const [ax, ay] = tip(side, 1);
					const [bx, by] = tip(side, -1);
					return `M ${num(x)} ${num(y)} L ${num(ax)} ${num(ay)} L ${num(bx)} ${num(by)} Z`;
				};
				out += el('path', {
					d: `${tri(1)} ${tri(-1)}`,
					fill: color(b % 2 === 0 ? 4 : 1),
					'fill-opacity': opacity
				});
			}

			// Empat panel belah ketupat bertemu di hub rangka.
			const panels: Array<[Array<[number, number]>, number]> = [
				[[top, left, hub], 0],
				[[top, hub, right], 1],
				[[left, bottom, hub], 2],
				[[hub, bottom, right], 3]
			];
			for (const [points, shift] of panels) {
				out += el('polygon', {
					points: poly(points),
					fill: color(shift),
					'fill-opacity': opacity
				});
			}
			// Rangka silang tipis warna latar di atas panel.
			out += el('path', {
				d:
					`M ${num(top[0])} ${num(top[1])} L ${num(bottom[0])} ${num(bottom[1])} ` +
					`M ${num(left[0])} ${num(left[1])} L ${num(right[0])} ${num(right[1])}`,
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(1, h * 0.016),
				'stroke-opacity': 0.55 * opacity,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default kites;
