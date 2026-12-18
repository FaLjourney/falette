import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 18, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Badan memakai empat warna pertama bergiliran; warna kelima khusus
// kelopak dan tangkai, jadi kelimanya selalu muncul di kepadatan minimum.
const BODY_SEQUENCE = [0, 2, 1, 3];
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Pt {
	x: number;
	y: number;
}

/**
 * Profil setengah lebar cabai sepanjang badannya (0 pangkal, 1 ujung):
 * bahu lebar dekat pangkal, lalu meruncing panjang sampai ujung tajam.
 */
const PROFILE: readonly (readonly [number, number])[] = [
	[0, 0.62],
	[0.07, 0.92],
	[0.16, 1],
	[0.32, 0.88],
	[0.52, 0.68],
	[0.72, 0.46],
	[0.87, 0.26],
	[0.96, 0.1],
	[1, 0]
];

function profile(t: number): number {
	const tt = clamp(t, 0, 1);
	for (let i = 1; i < PROFILE.length; i++) {
		const [t1, v1] = PROFILE[i];
		if (tt <= t1) {
			const [t0, v0] = PROFILE[i - 1];
			const k = (tt - t0) / (t1 - t0);
			// Interpolasi kosinus supaya bahu dan ujungnya mulus.
			return lerp(v0, v1, (1 - Math.cos(k * Math.PI)) / 2);
		}
	}
	return PROFILE[PROFILE.length - 1][1];
}

/** Kurva mulus Catmull-Rom lewat titik-titik, sebagai perintah path lanjutan. */
function smoothRun(pts: Pt[]): string {
	if (pts.length < 2) return '';
	if (pts.length === 2) return `L${num(pts[1].x)} ${num(pts[1].y)}`;
	let d = '';
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		const c1x = p1.x + (p2.x - p0.x) / 6;
		const c1y = p1.y + (p2.y - p0.y) / 6;
		const c2x = p2.x - (p3.x - p1.x) / 6;
		const c2y = p2.y - (p3.y - p1.y) / 6;
		d += `C${num(c1x)} ${num(c1y)} ${num(c2x)} ${num(c2y)} ${num(p2.x)} ${num(p2.y)}`;
	}
	return d;
}

/**
 * Cabai utuh tersebar berputar acak dan saling tumpang tindih: badan
 * ramping melengkung yang meruncing ke ujung tajam, kelopak bergerigi
 * memeluk bahunya, tangkai melengkung keluar dari kelopak, dan sorotan
 * mengilap mengikuti lengkung badannya. Curve mengatur seberapa kuat
 * badan (dan kait tangkainya) melengkung, dari hampir lurus sampai
 * berbentuk C.
 */
const chiliPeppers: PatternModule = {
	id: 'chili-peppers',
	name: 'Chili Peppers',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, curve: CURVE },
	// Cabai lebih sedikit dan sedikit lebih besar di thumbnail supaya
	// ujung runcing, kelopak, dan tangkainya terbaca pada ukuran kecil.
	thumbParams: { density: 6, size: 1.1, curve: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const curve = Number(params.curve);
		const colorOffset = Math.floor(rng() * BODY_SEQUENCE.length);

		// Cabai disebar pada kisi berjitter yang menutupi kanvas; baris
		// terakhir yang tak penuh dipusatkan supaya tak ada sudut kosong.
		const cols = clamp(Math.round(Math.sqrt(density * (width / height))), 1, density);
		const rows = Math.ceil(density / cols);
		const rowCounts = Array.from({ length: rows }, (_, row) => {
			const base = Math.floor(density / rows);
			return base + (row < density % rows ? 1 : 0);
		});
		const maxCols = Math.max(...rowCounts);
		const cellW = width / maxCols;
		const cellH = height / rows;
		const cell = Math.sqrt(cellW * cellH);
		const baseLength = cell * 1.55 * size;

		interface Pepper {
			x: number;
			y: number;
			angle: number;
			flip: number;
			length: number;
			halfWidth: number;
			bend: number;
			color: string;
		}
		const peppers: Pepper[] = [];
		let index = 0;
		for (let row = 0; row < rows; row++) {
			const count = rowCounts[row];
			for (let col = 0; col < count; col++, index++) {
				const length = baseLength * lerp(0.82, 1.18, rng());
				peppers.push({
					x:
						((col + 0.5 + (maxCols - count) / 2) / maxCols) * width + (rng() * 2 - 1) * 0.3 * cellW,
					y: ((row + 0.5) / rows) * height + (rng() * 2 - 1) * 0.3 * cellH,
					angle: rng() * 360,
					flip: rng() < 0.5 ? 1 : -1,
					length,
					// Sebagian cabai lebih gemuk, sebagian lebih ramping.
					halfWidth: length * lerp(0.095, 0.12, rng()),
					// Curve jadi lengkung dasar; tiap cabai menyimpang sedikit
					// darinya supaya sebarannya tak seragam mekanis.
					bend: (0.04 + curve * 0.6) * lerp(0.8, 1.15, rng()),
					color: colors[BODY_SEQUENCE[(index + colorOffset) % BODY_SEQUENCE.length]]
				});
			}
		}
		// Cabai pendek digambar dulu, yang panjang di depan, supaya
		// tumpukannya terasa berlapis.
		peppers.sort((a, b) => a.length - b.length);

		let out = el('rect', { width, height, fill: background });

		// Biji cabai lepas yang terselip di sela-sela cabai utuh.
		const seedCount = density * 2;
		for (let i = 0; i < seedCount; i++) {
			const sx = rng() * width;
			const sy = rng() * height;
			out += el('ellipse', {
				cx: sx,
				cy: sy,
				rx: Math.max(1.2, cell * 0.02 * size),
				ry: Math.max(1.8, cell * 0.032 * size),
				transform: `rotate(${num(rng() * 360)} ${num(sx)} ${num(sy)})`,
				fill: colors[Math.floor(rng() * COLORS)],
				'fill-opacity': 0.3
			});
		}

		for (const pepper of peppers) {
			const L = pepper.length;
			const bend = pepper.bend;
			// Tulang cabai: dari pangkal (t=0) ke ujung (t=1), menyimpang
			// menyamping makin kuat ke arah ujung.
			const spine = (t: number): Pt => ({
				x: bend * L * (t * t - 1 / 3),
				y: (t - 0.5) * L
			});
			// Titik pada badan: geser dari tulang searah normalnya sejauh
			// pecahan `across` dari setengah lebar setempat.
			const bodyPoint = (t: number, across: number): Pt => {
				const c = spine(t);
				const dx = 2 * bend * t;
				const norm = Math.hypot(1, dx);
				const offset = (across * pepper.halfWidth * profile(t)) / norm;
				return { x: c.x + offset, y: c.y - offset * dx };
			};

			// Garis luar: turun sisi kanan sampai ujung tajam, lalu naik
			// sisi kiri kembali ke pangkal.
			const samples = [0, 0.06, 0.14, 0.24, 0.36, 0.48, 0.6, 0.72, 0.83, 0.91, 0.97, 1];
			const outline: Pt[] = [
				...samples.map((t) => bodyPoint(t, 1)),
				...samples
					.slice(0, -1)
					.reverse()
					.map((t) => bodyPoint(t, -1))
			];
			const body = `M${num(outline[0].x)} ${num(outline[0].y)}${smoothRun(outline)}Z`;

			// Alur memanjang halus di kedua sisi tulang, mengikuti lengkung.
			let ridges = '';
			for (const across of [-0.4, 0.4]) {
				const pts = [0.16, 0.3, 0.45, 0.6, 0.74, 0.84].map((t) => bodyPoint(t, across));
				ridges += `M${num(pts[0].x)} ${num(pts[0].y)}${smoothRun(pts)}`;
			}
			// Sorotan mengilap di sisi dalam lengkung, dekat bahu.
			const shinePts = [0.1, 0.22, 0.36, 0.5, 0.62].map((t) => bodyPoint(t, -0.55));
			const shine = `M${num(shinePts[0].x)} ${num(shinePts[0].y)}${smoothRun(shinePts)}`;

			// Kelopak: kubah di pangkal dengan lima gerigi runcing yang
			// memeluk bahu cabai, gerigi tengah paling panjang.
			const base = spine(0);
			const calyxHalf = pepper.halfWidth * profile(0) * 1.25;
			const sepalTips: Pt[] = [0.8, 0.42, 0, -0.42, -0.8].map((fx, i) => ({
				x: base.x + fx * calyxHalf,
				y: base.y + L * [0.04, 0.055, 0.065, 0.055, 0.04][i]
			}));
			let calyx =
				`M${num(base.x - calyxHalf)} ${num(base.y + L * 0.01)}` +
				`Q${num(base.x - calyxHalf * 0.7)} ${num(base.y - L * 0.045)} ` +
				`${num(base.x)} ${num(base.y - L * 0.05)}` +
				`Q${num(base.x + calyxHalf * 0.7)} ${num(base.y - L * 0.045)} ` +
				`${num(base.x + calyxHalf)} ${num(base.y + L * 0.01)}`;
			sepalTips.forEach((tip, i) => {
				calyx += `L${num(tip.x)} ${num(tip.y)}`;
				if (i < sepalTips.length - 1) {
					const notchX = (tip.x + sepalTips[i + 1].x) / 2;
					calyx += `L${num(notchX)} ${num(base.y + L * 0.028)}`;
				}
			});
			calyx += 'Z';
			// Urat kelopak menuju tiap gerigi.
			let calyxVeins = '';
			for (const tip of sepalTips) {
				calyxVeins +=
					`M${num(base.x)} ${num(base.y - L * 0.04)}` +
					`Q${num((base.x + tip.x) / 2)} ${num(base.y + L * 0.02)} ` +
					`${num(tip.x)} ${num(tip.y - L * 0.012)}`;
			}

			// Tangkai melengkung keluar dari kelopak; kaitnya makin kuat
			// mengikuti curve.
			const stemReach = L * (0.07 + curve * 0.1);
			const stem =
				`M${num(base.x)} ${num(base.y - L * 0.03)}` +
				`C${num(base.x + L * 0.01)} ${num(base.y - L * 0.12)} ` +
				`${num(base.x + stemReach)} ${num(base.y - L * 0.17)} ` +
				`${num(base.x + stemReach + L * 0.05)} ${num(base.y - L * 0.11)}`;

			const children =
				el('path', {
					d: stem,
					fill: 'none',
					stroke: colors[4],
					'stroke-width': Math.max(1.5, L * 0.03),
					'stroke-linecap': 'round'
				}) +
				el('path', {
					d: body,
					fill: pepper.color,
					stroke: background,
					'stroke-width': Math.max(0.8, L * 0.012),
					'stroke-opacity': 0.4
				}) +
				el('path', {
					d: ridges,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1, L * 0.008),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.13
				}) +
				el('path', {
					d: shine,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1.2, L * 0.02),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.16
				}) +
				el('path', { d: calyx, fill: colors[4] }) +
				el('path', {
					d: calyxVeins,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(0.8, L * 0.007),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.12
				});
			out += el(
				'g',
				{
					transform:
						`translate(${num(pepper.x)} ${num(pepper.y)}) ` +
						`rotate(${num(pepper.angle)}) scale(${pepper.flip} 1)`
				},
				children
			);
		}
		return out;
	}
};

export default chiliPeppers;
