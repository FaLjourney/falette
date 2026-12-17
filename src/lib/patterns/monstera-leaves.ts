import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.05, default: 1 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Pt {
	x: number;
	y: number;
}

/** Belahan daun: posisi sepanjang tulang daun (0 ujung, 1 pangkal) dan kedalamannya. */
interface Split {
	t: number;
	/** Sisa lebar daun di titik terdalam belahan, sebagai pecahan setengah lebar. */
	depth: number;
	/** Setengah lebar celah belahan, dalam satuan t. */
	gap: number;
	/** Geseran titik terdalam ke arah ujung daun, sebagai pecahan panjang. */
	slant: number;
}

interface Hole {
	x: number;
	y: number;
	rx: number;
	ry: number;
	tilt: number;
}

/**
 * Profil setengah lebar daun monstera: ujung runcing, terlebar sedikit di
 * atas tengah, lalu menyempit ke pangkal berbentuk hati.
 */
const PROFILE: readonly (readonly [number, number])[] = [
	[0, 0.02],
	[0.08, 0.38],
	[0.2, 0.72],
	[0.35, 0.95],
	[0.5, 1],
	[0.65, 0.97],
	[0.8, 0.86],
	[0.92, 0.66],
	[1, 0.38]
];

function profile(t: number): number {
	const tt = clamp(t, 0, 1);
	for (let i = 1; i < PROFILE.length; i++) {
		const [t1, v1] = PROFILE[i];
		if (tt <= t1) {
			const [t0, v0] = PROFILE[i - 1];
			const k = (tt - t0) / (t1 - t0);
			// Interpolasi kosinus supaya tepi lobus membulat, bukan bersudut.
			return lerp(v0, v1, (1 - Math.cos(k * Math.PI)) / 2);
		}
	}
	return PROFILE[PROFILE.length - 1][1];
}

/** Kurva mulus Catmull-Rom lewat titik-titik tepi lobus, sebagai perintah path. */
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
 * Daun monstera besar dilihat dari atas, saling tumpang tindih: belahan
 * dalam dari tepi hampir ke tulang daun dan lubang elips di kedua sisi
 * tulang daun (evenodd, jadi daun di bawahnya terlihat lewat lubang).
 */
const monsteraLeaves: PatternModule = {
	id: 'monstera-leaves',
	name: 'Monstera Leaves',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	// Daun lebih sedikit dan lebih besar di thumbnail supaya belahan dan
	// lubangnya terbaca pada ukuran kecil.
	thumbParams: { density: 5, size: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const drift = Number(params.drift);
		// Seed: rotasi palet supaya daun terdepan tidak selalu warna pertama.
		const colorOffset = Math.floor(rng() * COLORS);

		// Daun disebar pada kisi berjitter yang menutupi kanvas; drift
		// menggeser posisi dan memutar daun menjauhi arah radialnya.
		const cols = Math.max(1, Math.ceil(Math.sqrt(density * (width / height))));
		const rows = Math.ceil(density / cols);
		const cellW = width / cols;
		const cellH = height / rows;
		const baseLength = Math.sqrt(cellW * cellH) * 1.65 * size;

		interface Leaf {
			cx: number;
			cy: number;
			angle: number;
			length: number;
			bend: number;
			color: string;
			splits: [Split[], Split[]];
			holes: Hole[];
		}
		const leaves: Leaf[] = [];

		const makeSplits = (): Split[] => {
			const count = 4 + Math.floor(rng() * 3);
			const splits: Split[] = [];
			for (let i = 0; i < count; i++) {
				splits.push({
					t: lerp(0.16, 0.86, (i + 0.5) / count) + (rng() * 2 - 1) * 0.02,
					depth: 0.1 + rng() * 0.14,
					gap: 0.01 + rng() * 0.008,
					slant: 0.02 + rng() * 0.025
				});
			}
			return splits;
		};

		for (let i = 0; i < density; i++) {
			const col = i % cols;
			const row = Math.floor(i / cols);
			const jitter = 0.08 + drift * 0.38;
			const cx = (col + 0.5) * cellW + (rng() * 2 - 1) * jitter * cellW;
			const cy = (row + 0.5) * cellH + (rng() * 2 - 1) * jitter * cellH;
			// Ujung daun menunjuk keluar dari tengah kanvas, seperti tanaman
			// dilihat dari atas; drift memutarnya makin acak.
			const outward = (Math.atan2(cy - height / 2, cx - width / 2) * 180) / Math.PI + 90;
			const angle = outward + (rng() * 2 - 1) * (10 + drift * 65);
			const length = baseLength * lerp(0.8, 1.25, rng());
			const bend = (rng() * 2 - 1) * 0.3;
			const splits: [Split[], Split[]] = [makeSplits(), makeSplits()];
			// Lubang elips berderet di kedua sisi tulang daun.
			const holes: Hole[] = [];
			const leafWidth = length * 0.84;
			for (const side of [1, -1]) {
				const count = 3 + Math.floor(rng() * 3);
				for (let h = 0; h < count; h++) {
					const t = lerp(0.24, 0.78, count === 1 ? 0.5 : h / (count - 1));
					const hole: Hole = {
						x: side * (0.13 + rng() * 0.07) * leafWidth,
						y: (t + (rng() * 2 - 1) * 0.02 - 0.5) * length,
						rx: (0.028 + rng() * 0.017) * leafWidth,
						ry: (0.045 + rng() * 0.04) * length,
						tilt: side * (6 + rng() * 10)
					};
					if (rng() >= 0.15) holes.push(hole);
				}
			}
			leaves.push({
				cx,
				cy,
				angle,
				length,
				bend,
				color: colors[(colorOffset + i) % COLORS],
				splits,
				holes
			});
		}

		// Daun terbesar digambar dulu (paling belakang, paling pudar).
		leaves.sort((a, b) => b.length - a.length);

		let out = el('rect', { width, height, fill: background });
		leaves.forEach((leaf, index) => {
			const L = leaf.length;
			const W = L * 0.84;
			const opacity = leaves.length === 1 ? 1 : lerp(0.55, 1, index / (leaves.length - 1));
			const outer = (side: number, t: number): Pt => ({
				x: (side * profile(t) * W) / 2,
				y: (t - 0.5) * L
			});
			const samples = (side: number, from: number, to: number): Pt[] => {
				const n = Math.max(2, Math.ceil(Math.abs(to - from) / 0.045));
				const pts: Pt[] = [];
				for (let s = 1; s <= n; s++) pts.push(outer(side, lerp(from, to, s / n)));
				return pts;
			};

			// Garis luar daun: turun sisi kanan melewati belahan, lekuk
			// pangkal berbentuk hati, lalu naik sisi kiri.
			let d = `M0 ${num(-L / 2)}`;
			let cur: Pt = { x: 0, y: -L / 2 };
			let curT = 0;
			for (const split of leaf.splits[0]) {
				d += smoothRun([cur, ...samples(1, curT, split.t - split.gap)]);
				const innerX = (profile(split.t) * W * split.depth) / 2;
				d += `L${num(innerX)} ${num((split.t - split.slant - 0.5) * L)}`;
				cur = outer(1, split.t + split.gap);
				curT = split.t + split.gap;
				d += `L${num(cur.x)} ${num(cur.y)}`;
			}
			d += smoothRun([cur, ...samples(1, curT, 1)]);
			d += `Q${num(W * 0.16)} ${num(L * 0.53)} 0 ${num(L * 0.435)}`;
			cur = outer(-1, 1);
			curT = 1;
			d += `Q${num(-W * 0.16)} ${num(L * 0.53)} ${num(cur.x)} ${num(cur.y)}`;
			for (const split of [...leaf.splits[1]].reverse()) {
				d += smoothRun([cur, ...samples(-1, curT, split.t + split.gap)]);
				const innerX = (-profile(split.t) * W * split.depth) / 2;
				d += `L${num(innerX)} ${num((split.t - split.slant - 0.5) * L)}`;
				cur = outer(-1, split.t - split.gap);
				curT = split.t - split.gap;
				d += `L${num(cur.x)} ${num(cur.y)}`;
			}
			d += smoothRun([cur, ...samples(-1, curT, 0.02)]);
			d += 'Z';

			// Lubang sebagai subpath elips; evenodd membuatnya tembus.
			for (const hole of leaf.holes) {
				const rad = (hole.tilt * Math.PI) / 180;
				const topX = hole.x + Math.sin(rad) * hole.ry;
				const topY = hole.y - Math.cos(rad) * hole.ry;
				const botX = hole.x - Math.sin(rad) * hole.ry;
				const botY = hole.y + Math.cos(rad) * hole.ry;
				d +=
					`M${num(topX)} ${num(topY)}` +
					`A${num(hole.rx)} ${num(hole.ry)} ${num(hole.tilt)} 1 1 ${num(botX)} ${num(botY)}` +
					`A${num(hole.rx)} ${num(hole.ry)} ${num(hole.tilt)} 1 1 ${num(topX)} ${num(topY)}Z`;
			}

			// Tangkai melengkung keluar dari pangkal, digambar sebelum daun.
			const stem =
				`M0 ${num(L * 0.42)}` +
				`C${num(leaf.bend * W * 0.2)} ${num(L * 0.62)} ` +
				`${num(leaf.bend * W * 0.7)} ${num(L * 0.78)} ` +
				`${num(leaf.bend * W)} ${num(L * 0.92)}`;

			// Tulang daun dan urat ke tiap lobus, sewarna latar supaya
			// terbaca sebagai celah cahaya di atas daun.
			let veins = `M0 ${num(-L * 0.46)}Q${num(W * 0.01)} 0 0 ${num(L * 0.43)}`;
			leaf.splits.forEach((sideSplits, sideIndex) => {
				const side = sideIndex === 0 ? 1 : -1;
				const bounds = [0.08, ...sideSplits.map((s) => s.t), 0.94];
				for (let b = 0; b < bounds.length - 1; b++) {
					const t = (bounds[b] + bounds[b + 1]) / 2;
					const endX = side * ((profile(t) * W) / 2 - W * 0.04);
					if (Math.abs(endX) - W * 0.2 < W * 0.08) continue;
					veins +=
						`M${num(side * W * 0.2)} ${num((t - 0.49) * L)}` +
						`Q${num(side * W * 0.32)} ${num((t - 0.51) * L)} ` +
						`${num(endX)} ${num((t - 0.545) * L)}`;
				}
			});

			const children =
				el('path', {
					d: stem,
					fill: 'none',
					stroke: leaf.color,
					'stroke-width': Math.max(1.5, L * 0.028),
					'stroke-linecap': 'round',
					'stroke-opacity': opacity
				}) +
				el('path', {
					d,
					fill: leaf.color,
					'fill-rule': 'evenodd',
					'fill-opacity': opacity
				}) +
				el('path', {
					d: veins,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1, L * 0.007),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.28
				});
			out += el(
				'g',
				{
					transform: `translate(${num(leaf.cx)} ${num(leaf.cy)}) rotate(${num(leaf.angle)})`
				},
				children
			);
		});
		return out;
	}
};

export default monsteraLeaves;
