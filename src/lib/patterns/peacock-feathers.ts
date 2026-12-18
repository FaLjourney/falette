import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 7, max: 25, step: 2, default: 15 };
const SIZE: NumberParamDef = { type: 'number', min: 0.65, max: 1.2, step: 0.05, default: 0.95 };
const SPREAD: NumberParamDef = { type: 'number', min: 30, max: 80, step: 5, default: 55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bentuk mata bulu: runcing di atas, membulat di bawah, berpusat di (0, 0). */
const eyePath = (rx: number, ry: number) =>
	`M 0 ${num(-ry)} C ${num(rx * 0.92)} ${num(-ry * 0.38)} ${num(rx)} ${num(ry * 0.42)} ` +
	`0 ${num(ry)} C ${num(-rx)} ${num(ry * 0.42)} ${num(-rx * 0.92)} ${num(-ry * 0.38)} 0 ${num(-ry)} Z`;

// Lapisan cincin mata dari luar ke inti; inti dibuat lebih ramping seperti hati.
const RINGS: ReadonlyArray<readonly [number, number]> = [
	[1, 1],
	[0.8, 0.82],
	[0.6, 0.64],
	[0.42, 0.48],
	[0.2, 0.32]
];

/** Kipas bulu merak dari satu pangkal: tangkai ramping, bulu halus, mata bercincin. */
const peacockFeathers: PatternModule = {
	id: 'peacock-feathers',
	name: 'Peacock Feathers',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Bulu lebih sedikit dan mata lebih besar supaya cincinnya terbaca di thumbnail.
	thumbParams: { density: 11, size: 1.05, spread: 60 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = (Number(params.spread) * Math.PI) / 180;
		const unit = Math.min(width, height);
		// Seed: rotasi palet, jadi warna cincin terluar berganti tiap seed.
		const colorOffset = Math.floor(rng() * COLORS);
		const ringColor = (i: number) => colors[(colorOffset + i) % COLORS];
		const stemColor = ringColor(3);
		const barbColor = ringColor(1);

		// Pangkal di tengah bawah, sedikit di luar kanvas; mata terletak pada
		// busur elips supaya kipas mengisi potret maupun lanskap.
		const baseX = width / 2;
		const baseY = height * 1.03;
		const eyeBase =
			clamp(width * (0.72 / density), unit * 0.018, Math.min(width * 0.075, height * 0.052)) *
			(0.7 + 0.35 * size);

		// Kalibrasi bingkai: radius busur dibatasi supaya seluruh mata
		// (termasuk rumbai, bukan hanya pusatnya) tetap di dalam kanvas di
		// seluruh rentang parameter. Batas memakai kasus terburuk goyangan
		// sudut (±0,015 rad), jangkauan (0,94–1,03), dan ukuran mata (×1,08)
		// dari seed mana pun. Mata+rumbai termuat dalam elips 1,22·rx ×
		// 1,16·ry; ekstensi elips terputar sudut phi adalah hipotenusa di
		// bawah. Mata tengah tertinggi, mata tepi terluar sekaligus terendah.
		const margin = Math.max(2, unit * 0.012);
		const eyeHalfHeight = (rx: number) => rx * 1.55 * 1.16;
		const centerRx = eyeBase * 1.08;
		const edgeRx = eyeBase * 0.88 * 1.08;
		const thetaEdge = spread + 0.015;
		// Atas: mata tengah tidak melewati margin atas.
		const radiusYTop = (baseY - margin - eyeHalfHeight(centerRx)) / 1.03;
		let radiusY = Math.min(height * 0.9 * size, radiusYTop);
		// Samping: mata tepi tidak melewati margin kiri/kanan. Phi dihitung
		// dari radius yang diinginkan; setelah radiusX dipotong phi mengecil
		// dan ekstensi mendatar ikut mengecil, jadi batas ini tetap aman.
		const phiEdge = Math.atan2(
			Math.sin(thetaEdge) * width * 0.54 * size * 1.03,
			Math.cos(thetaEdge) * radiusY * 0.94
		);
		const edgeExtentX = Math.hypot(
			edgeRx * 1.22 * Math.cos(phiEdge),
			eyeHalfHeight(edgeRx) * Math.sin(phiEdge)
		);
		const radiusX = Math.min(
			width * 0.54 * size,
			(width / 2 - margin - edgeExtentX) / (Math.sin(thetaEdge) * 1.03)
		);
		// Bawah: pada sebaran lebar dan ukuran kecil mata tepi terlalu rendah;
		// radiusY dinaikkan secukupnya (tidak melewati batas atas) agar mata
		// tepi terangkat masuk bingkai.
		const radiusYBottom =
			(baseY - (height - margin - eyeHalfHeight(edgeRx))) / (Math.cos(spread - 0.015) * 0.94);
		radiusY = Math.max(radiusY, Math.min(radiusYBottom, radiusYTop));

		interface Feather {
			t: number;
			ex: number;
			ey: number;
			eyeRx: number;
			barbJitter: number;
		}
		const feathers: Feather[] = [];
		for (let i = 0; i < density; i++) {
			const t = density === 1 ? 0 : (i / (density - 1)) * 2 - 1;
			// Seed: goyangan sudut dan panjang kecil agar kipas tidak kaku.
			const theta = t * spread + (rng() - 0.5) * 0.03;
			const reach = lerp(0.94, 1.03, rng());
			feathers.push({
				t,
				ex: baseX + Math.sin(theta) * radiusX * reach,
				ey: baseY - Math.cos(theta) * radiusY * reach,
				eyeRx: eyeBase * (1 - 0.12 * Math.abs(t)) * lerp(0.9, 1.08, rng()),
				barbJitter: lerp(0.85, 1.15, rng())
			});
		}
		// Bulu tepi digambar dulu, bulu tengah terakhir di paling atas.
		feathers.sort((a, b) => Math.abs(b.t) - Math.abs(a.t));

		let out = el('rect', { width, height, fill: background });
		for (const feather of feathers) {
			const { ex, ey, eyeRx } = feather;
			const eyeRy = eyeRx * 1.55;
			const dx = ex - baseX;
			const dy = ey - baseY;
			const dist = Math.hypot(dx, dy) || 1;
			const dirX = dx / dist;
			const dirY = dy / dist;
			const phi = (Math.atan2(dx, -dy) * 180) / Math.PI;
			// Tangkai melengkung sedikit ke luar; ujungnya masuk ke bawah mata.
			const endX = ex - dirX * eyeRy * 0.55;
			const endY = ey - dirY * eyeRy * 0.55;
			const bow = Math.sign(feather.t) * dist * 0.03;
			const ctrlX = (baseX + endX) / 2 - dirY * bow;
			const ctrlY = (baseY + endY) / 2 + dirX * bow;
			const stemPoint = (s: number) => {
				const u = 1 - s;
				return {
					x: u * u * baseX + 2 * u * s * ctrlX + s * s * endX,
					y: u * u * baseY + 2 * u * s * ctrlY + s * s * endY,
					tx: 2 * u * (ctrlX - baseX) + 2 * s * (endX - ctrlX),
					ty: 2 * u * (ctrlY - baseY) + 2 * s * (endY - ctrlY)
				};
			};

			// Bilah bulu tembus pandang di belakang, memberi siluet kipas yang lembut.
			const vane = stemPoint(0.68);
			out += el('ellipse', {
				cx: vane.x,
				cy: vane.y,
				rx: eyeRx * 1.25,
				ry: dist * 0.3,
				fill: ringColor(0),
				'fill-opacity': 0.13,
				transform: `rotate(${num(phi)} ${num(vane.x)} ${num(vane.y)})`
			});

			// Bulu halus: pasangan garis miring sepanjang tangkai atas, terpanjang
			// di tengah dan memendek mendekati mata. Satu path per bulu.
			let barbs = '';
			const pairs = 12;
			for (let k = 0; k < pairs; k++) {
				const s = lerp(0.38, 0.94, k / (pairs - 1));
				const p = stemPoint(s);
				const tangent = Math.hypot(p.tx, p.ty) || 1;
				const tx = p.tx / tangent;
				const ty = p.ty / tangent;
				const swell = Math.sin(Math.PI * clamp((s - 0.3) / 0.75, 0, 1));
				const len = eyeRx * lerp(0.55, 1.55, swell) * feather.barbJitter;
				const tilt = lerp(0.66, 0.48, s);
				for (const side of [-1, 1]) {
					const cos = Math.cos(side * tilt);
					const sin = Math.sin(side * tilt);
					const bx = tx * cos - ty * sin;
					const by = tx * sin + ty * cos;
					barbs += `M ${num(p.x)} ${num(p.y)} L ${num(p.x + bx * len)} ${num(p.y + by * len)} `;
				}
			}
			out += el('path', {
				d: barbs.trim(),
				fill: 'none',
				stroke: barbColor,
				'stroke-width': Math.max(0.7, unit * 0.0028),
				'stroke-opacity': 0.45,
				'stroke-linecap': 'round'
			});

			out += el('path', {
				d: `M ${num(baseX)} ${num(baseY)} Q ${num(ctrlX)} ${num(ctrlY)} ${num(endX)} ${num(endY)}`,
				fill: 'none',
				stroke: stemColor,
				'stroke-width': Math.max(1, unit * 0.005),
				'stroke-opacity': 0.75,
				'stroke-linecap': 'round'
			});

			// Rumbai pendek mengelilingi sisi atas mata.
			let fringe = '';
			for (let k = 0; k <= 8; k++) {
				const a = lerp(-1.15, 1.15, k / 8);
				const fx = eyeRx * Math.sin(a);
				const fy = -eyeRy * Math.cos(a);
				fringe += `M ${num(fx)} ${num(fy)} L ${num(fx * 1.22)} ${num(fy * 1.16)} `;
			}
			const eyeTransform = `translate(${num(ex)} ${num(ey)}) rotate(${num(phi)})`;
			out += el('path', {
				d: fringe.trim(),
				fill: 'none',
				stroke: ringColor(0),
				'stroke-width': Math.max(0.7, unit * 0.0028),
				'stroke-opacity': 0.7,
				'stroke-linecap': 'round',
				transform: eyeTransform
			});

			// Mata: cincin konsentris lima warna dari luar ke inti.
			for (let i = 0; i < RINGS.length; i++) {
				out += el('path', {
					d: eyePath(eyeRx * RINGS[i][0], eyeRy * RINGS[i][1]),
					fill: ringColor(i),
					transform: eyeTransform
				});
			}
		}

		// Gundukan pangkal menutup pertemuan tangkai, dengan bulu halus pendek.
		const moundRx = Math.min(width * 0.17, height * 0.22) * (0.8 + 0.25 * size);
		const moundRy = moundRx * 0.42;
		out += el('ellipse', {
			cx: baseX,
			cy: height + moundRy * 0.3,
			rx: moundRx,
			ry: moundRy,
			fill: ringColor(4)
		});
		let down = '';
		for (let k = 0; k < 9; k++) {
			const t = (k / 8) * 2 - 1;
			const startX = baseX + t * moundRx * 0.75;
			const startY = height - moundRy * 0.55 * (1 - t * t);
			const len = moundRy * lerp(0.7, 1.25, rng());
			down +=
				`M ${num(startX)} ${num(startY)} Q ${num(startX + t * len * 0.4)} ${num(startY - len * 0.7)} ` +
				`${num(startX + t * len * 0.85)} ${num(startY - len)} `;
		}
		out += el('path', {
			d: down.trim(),
			fill: 'none',
			stroke: barbColor,
			'stroke-width': Math.max(0.8, unit * 0.0035),
			'stroke-opacity': 0.8,
			'stroke-linecap': 'round'
		});
		return out;
	}
};

export default peacockFeathers;
