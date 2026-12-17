import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };

const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Paper planes gliding across an empty sky, each trailing a dashed flight path. */
const paperPlanes: PatternModule = {
	id: 'paper-planes',
	name: 'Paper Planes',
	category: 'sky-weather',
	params: { density: DENSITY, curve: CURVE, spread: SPREAD },
	// Lebih sedikit pesawat di thumbnail supaya bentuk dan jejaknya terbaca.
	thumbParams: { density: 5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const curve = Number(params.curve);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Seed: palette rotation for the whole flock.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < density; i++) {
			// Posisi terstratifikasi: y berurutan per pesawat, x melompat
			// golden-ratio, jadi kawanan tersebar tanpa menumpuk di satu sudut.
			// Spread menentukan seberapa lebar kawanan memenuhi langit.
			const ty = (i + 0.5) / density + lerp(-0.35, 0.35, rng()) / density;
			const tx = (i * 0.618 + rng() * 0.12) % 1;
			const size = unit * 0.05 * lerp(0.7, 1.25, rng());
			const cx = clamp(
				width * (0.5 + (tx - 0.5) * lerp(0.5, 0.9, spread)),
				size * 1.1,
				width - size * 1.1
			);
			const cy = clamp(
				height * (0.5 + (ty - 0.5) * lerp(0.3, 0.88, spread)),
				size * 1.1,
				height - size * 1.1
			);
			// Kebanyakan meluncur ke kanan, sebagian ke kiri; sudutnya miring
			// naik atau turun sedikit seperti pesawat kertas sungguhan.
			const leftward = rng() < 0.22;
			const tilt = lerp(-0.25, 0.3, rng());
			const angle = leftward ? Math.PI - tilt : tilt;
			const cos = Math.cos(angle);
			const sin = Math.sin(angle);
			const point = (lx: number, ly: number) =>
				`${cx + (lx * cos - ly * sin) * size},${cy + (lx * sin + ly * cos) * size}`;

			const colorIndex = (i + colorOffset) % COLORS;
			// Jejak lintasan putus-putus di belakang ekor: garis lurus saat
			// curve 0, makin melengkung menyamping saat curve membesar.
			const trailLength = unit * lerp(0.3, 0.65, rng());
			const bend = curve * trailLength * 0.5 * (rng() < 0.5 ? -1 : 1);
			const tailX = cx - cos * size * 0.55;
			const tailY = cy - sin * size * 0.55;
			const startX = tailX - cos * trailLength;
			const startY = tailY - sin * trailLength;
			const ctrlX = (startX + tailX) / 2 - sin * bend;
			const ctrlY = (startY + tailY) / 2 + cos * bend;
			out += el('path', {
				d: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${tailX} ${tailY}`,
				fill: 'none',
				stroke: colors[(colorIndex + 3) % COLORS],
				'stroke-width': Math.max(1.5, unit * 0.006),
				'stroke-linecap': 'round',
				'stroke-dasharray': `${unit * 0.02} ${unit * 0.018}`,
				'stroke-opacity': 0.55
			});
			// Badan pesawat: dua sayap segitiga bertemu di lipatan tengah,
			// sayap bawah memakai warna berikutnya supaya lipatannya terbaca.
			const nose = point(1, 0);
			const notch = point(-0.38, 0);
			out += el('polygon', {
				points: `${nose} ${point(-0.9, -0.62)} ${notch}`,
				fill: colors[colorIndex]
			});
			out += el('polygon', {
				points: `${nose} ${notch} ${point(-0.9, 0.62)}`,
				fill: colors[(colorIndex + 1) % COLORS]
			});
			out += el('line', {
				x1: cx + cos * size,
				y1: cy + sin * size,
				x2: cx - cos * size * 0.38,
				y2: cy - sin * size * 0.38,
				stroke: background,
				'stroke-width': Math.max(1, unit * 0.003),
				'stroke-opacity': 0.4
			});
		}
		return out;
	}
};

export default paperPlanes;
