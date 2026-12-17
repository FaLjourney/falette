import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.1, default: 1 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Pt {
	x: number;
	y: number;
}

/** Jalur tertutup mulus lewat titik-titiknya (Catmull-Rom ke Bézier kubik). */
function smoothClosed(points: Pt[]): string {
	const n = points.length;
	let d = `M${num(points[0].x)} ${num(points[0].y)}`;
	for (let i = 0; i < n; i++) {
		const p0 = points[(i - 1 + n) % n];
		const p1 = points[i];
		const p2 = points[(i + 1) % n];
		const p3 = points[(i + 2) % n];
		const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
		const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
		d += `C${num(c1.x)} ${num(c1.y)} ${num(c2.x)} ${num(c2.y)} ${num(p2.x)} ${num(p2.y)}`;
	}
	return `${d}Z`;
}

/** Koi seen from above, circling the pond in two rings over thin ripples. */
const koiPond: PatternModule = {
	id: 'koi-pond',
	name: 'Koi Pond',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, curve: CURVE },
	// Koi lebih sedikit dan lebih besar di thumbnail supaya bercaknya terbaca.
	thumbParams: { density: 5, size: 1.2, curve: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const count = Math.round(Number(params.density));
		const size = Number(params.size);
		const curve = Number(params.curve);
		const unit = Math.min(width, height);
		// Seed: pusat kolam, arah putaran, dan geseran warna rombongan.
		const cx = width * (0.5 + (rng() - 0.5) * 0.06);
		const cy = height * (0.5 + (rng() - 0.5) * 0.06);
		const spin = rng() < 0.5 ? 1 : -1;
		const colorOffset = Math.floor(rng() * COLORS);
		const startAngle = rng() * Math.PI * 2;
		// Makin ramai makin kecil ikannya, supaya cincinnya tidak bertumpuk.
		const crowd = clamp(Math.sqrt(7 / count), 0.6, 1.1);

		interface Fish {
			x: number;
			y: number;
			heading: number;
			length: number;
			bendSign: number;
			colorIndex: number;
		}
		const fish: Fish[] = [];
		// Cincin luar searah jarum putaran, cincin dalam berlawanan, seperti
		// koi yang saling menyalip mengelilingi kolam.
		const outerCount = count > 6 ? Math.ceil(count * 0.62) : count;
		const rings = [
			{ n: outerCount, scale: 1, dir: spin },
			{ n: count - outerCount, scale: 0.52, dir: -spin }
		];
		for (const ring of rings) {
			for (let k = 0; k < ring.n; k++) {
				const angle = startAngle + ring.dir * ((k / ring.n) * Math.PI * 2) + (rng() - 0.5) * 0.24;
				const rx = width * 0.315 * ring.scale * lerp(0.94, 1.06, rng());
				const ry = height * 0.315 * ring.scale * lerp(0.94, 1.06, rng());
				// Arah hadap menyinggung elips cincinnya, ditambah goyangan kecil.
				const heading =
					Math.atan2(ring.dir * Math.cos(angle) * ry, -ring.dir * Math.sin(angle) * rx) +
					(rng() - 0.5) * 0.3;
				fish.push({
					x: cx + Math.cos(angle) * rx,
					y: cy + Math.sin(angle) * ry,
					heading,
					length: unit * 0.38 * size * crowd * ring.scale ** 0.35 * lerp(0.82, 1.12, rng()),
					bendSign: rng() < 0.5 ? 1 : -1,
					colorIndex: (fish.length + colorOffset) % COLORS
				});
			}
		}

		let out = el('rect', { width, height, fill: background });
		// Kedalaman air: bercak elips sangat pudar di bawah segalanya.
		for (let i = 0; i < 6; i++) {
			const ex = width * rng();
			const ey = height * rng();
			const erx = unit * lerp(0.14, 0.32, rng());
			out += el('ellipse', {
				cx: ex,
				cy: ey,
				rx: erx,
				ry: erx * lerp(0.45, 0.7, rng()),
				fill: colors[(i + colorOffset) % COLORS],
				'fill-opacity': 0.07,
				transform: `rotate(${num(rng() * 180)} ${num(ex)} ${num(ey)})`
			});
		}
		// Riak bebas: lingkaran tipis sepusat yang memudar ke luar.
		const ripple = (x: number, y: number, base: number, colorIndex: number) => {
			let s = '';
			for (let k = 0; k < 3; k++) {
				s += el('circle', {
					cx: x,
					cy: y,
					r: base * (1 + k * 0.85),
					fill: 'none',
					stroke: colors[(colorIndex + k) % COLORS],
					'stroke-width': Math.max(0.8, unit * 0.0035),
					'stroke-opacity': 0.45 - k * 0.14
				});
			}
			return s;
		};
		for (let i = 0; i < 3; i++) {
			out += ripple(
				width * lerp(0.12, 0.88, rng()),
				height * lerp(0.12, 0.88, rng()),
				unit * lerp(0.035, 0.06, rng()),
				Math.floor(rng() * COLORS)
			);
		}
		// Riak di belakang ekor tiap koi, digambar sebelum ikannya.
		for (const f of fish) {
			const tailX = f.x - Math.cos(f.heading) * f.length * 0.62;
			const tailY = f.y - Math.sin(f.heading) * f.length * 0.62;
			out += ripple(tailX, tailY, f.length * 0.16, f.colorIndex + 1);
		}

		for (const f of fish) {
			const L = f.length;
			const W = L * 0.3;
			const bend = curve * L * 0.38 * f.bendSign;
			const body = colors[f.colorIndex];
			const patch = colors[(f.colorIndex + 2) % COLORS];
			const fin = colors[(f.colorIndex + 1) % COLORS];
			const cos = Math.cos(f.heading);
			const sin = Math.sin(f.heading);
			// Koordinat lokal ikan: x ke arah kepala, y ke samping; diputar
			// sekali ke koordinat kanvas untuk semua bagian tubuhnya.
			const toGlobal = (p: Pt): Pt => ({
				x: f.x + p.x * cos - p.y * sin,
				y: f.y + p.x * sin + p.y * cos
			});
			// Tulang punggung melengkung: t=0 kepala, t=1 pangkal ekor.
			const spine = (t: number): Pt => ({
				x: (0.5 - t) * L,
				y: bend * Math.sin(Math.PI * t)
			});
			const normal = (t: number): Pt => {
				const dx = -L;
				const dy = bend * Math.PI * Math.cos(Math.PI * t);
				const len = Math.hypot(dx, dy);
				return { x: -dy / len, y: dx / len };
			};
			// Lebar tubuh: kepala membulat cepat, terlebar di sepertiga depan,
			// lalu meruncing ke pangkal ekor.
			const halfWidth = (t: number) =>
				(W / 2) * Math.sin(Math.PI * t ** 0.78) ** 0.6 * (1 - 0.22 * t);
			const sidePoint = (t: number, side: number, scale = 1): Pt => {
				const s = spine(t);
				const n = normal(t);
				const d = halfWidth(t) * side * scale;
				return { x: s.x + n.x * d, y: s.y + n.y * d };
			};
			const pathFrom = (points: Pt[]) => smoothClosed(points.map(toGlobal));

			// Sirip ekor bercabang, tembus cahaya, di belakang tubuh.
			const peduncle = spine(1);
			const backLen = Math.hypot(L, bend * Math.PI);
			const back = { x: -L / backLen, y: (-bend * Math.PI) / backLen };
			const perp = { x: -back.y, y: back.x };
			const tailTip = (side: number): Pt => ({
				x: peduncle.x + back.x * L * 0.3 + perp.x * W * 0.44 * side,
				y: peduncle.y + back.y * L * 0.3 + perp.y * W * 0.44 * side
			});
			const notch = {
				x: peduncle.x + back.x * L * 0.19,
				y: peduncle.y + back.y * L * 0.19
			};
			out += el('path', {
				d: pathFrom([peduncle, tailTip(1), notch, tailTip(-1)]),
				fill: fin,
				'fill-opacity': 0.6
			});
			// Sirip dada sepasang, menyapu ke belakang di sisi kepala.
			for (const side of [1, -1]) {
				const base = sidePoint(0.22, side, 0.75);
				const tip = { x: base.x - L * 0.17, y: base.y + side * W * 0.62 };
				const rear = sidePoint(0.4, side, 0.8);
				out += el('path', {
					d: pathFrom([base, tip, rear]),
					fill: fin,
					'fill-opacity': 0.55
				});
			}
			// Tubuh: sisi kiri kepala-ke-ekor, lalu sisi kanan kembali.
			const steps = 16;
			const left: Pt[] = [];
			const right: Pt[] = [];
			for (let i = 0; i < steps; i++) {
				const t = i / (steps - 1);
				left.push(sidePoint(t, 1));
				right.push(sidePoint(t, -1));
			}
			out += el('path', {
				d: pathFrom([...left, ...right.slice(1, -1).reverse()]),
				fill: body
			});
			// Bercak khas koi: gumpalan tak beraturan di dalam garis tubuh,
			// memanjang mengikuti arah renang.
			const patches = 2 + Math.floor(rng() * 3);
			for (let i = 0; i < patches; i++) {
				const t = lerp(0.14, 0.86, rng());
				const center = sidePoint(t, 1, (rng() - 0.5) * 0.7);
				const r = halfWidth(t) * lerp(0.45, 0.8, rng());
				const blob: Pt[] = [];
				const lobes = 7;
				for (let k = 0; k < lobes; k++) {
					const a = (k / lobes) * Math.PI * 2;
					const rr = r * lerp(0.7, 1.15, rng());
					blob.push({
						x: center.x + Math.cos(a) * rr * 1.5,
						y: center.y + Math.sin(a) * rr * 0.8
					});
				}
				out += el('path', { d: pathFrom(blob), fill: patch, 'fill-opacity': 0.9 });
			}
			// Garis punggung tipis mengikuti lengkung tubuh.
			let spinePath = '';
			for (let i = 0; i <= 10; i++) {
				const p = toGlobal(spine(lerp(0.08, 0.92, i / 10)));
				spinePath += `${i === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`;
			}
			out += el('path', {
				d: spinePath,
				fill: 'none',
				stroke: patch,
				'stroke-width': Math.max(0.8, W * 0.035),
				'stroke-opacity': 0.35,
				'stroke-linecap': 'round'
			});
			// Mata sepasang dan sungut kecil di moncong.
			for (const side of [1, -1]) {
				const eye = toGlobal(sidePoint(0.13, side, 0.55));
				out += el('circle', {
					cx: eye.x,
					cy: eye.y,
					r: Math.max(1.1, W * 0.045),
					fill: colors[(f.colorIndex + 4) % COLORS],
					'fill-opacity': 0.9
				});
				const nose = spine(0.01);
				const whiskerTip = { x: nose.x + L * 0.07, y: nose.y + side * W * 0.3 };
				const a = toGlobal(nose);
				const b = toGlobal(whiskerTip);
				out += el('path', {
					d: `M${num(a.x)} ${num(a.y)}Q${num((a.x + b.x) / 2)} ${num((a.y + b.y) / 2 + side * W * 0.05)} ${num(b.x)} ${num(b.y)}`,
					fill: 'none',
					stroke: patch,
					'stroke-width': Math.max(0.7, W * 0.025),
					'stroke-opacity': 0.7,
					'stroke-linecap': 'round'
				});
			}
		}
		return out;
	}
};

export default koiPond;
