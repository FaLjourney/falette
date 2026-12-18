import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 16, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.1, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Perahu kertas origami berderet di air tenang, riak lingkaran kecil di bawahnya. */
const paperBoats: PatternModule = {
	id: 'paper-boats',
	name: 'Paper Boats',
	category: 'landscape',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lebih sedikit dan lebih besar di thumbnail supaya siluet layarnya terbaca.
	thumbParams: { density: 5, size: 1.3, softness: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const soft = Number(params.softness);
		const unit = Math.min(width, height);
		const colorOffset = Math.floor(rng() * COLORS);
		const horizon = height * 0.3;

		let out = el('rect', { width, height, fill: background });

		// Matahari/bulan pucat di atas horizon; makin lembut makin memudar.
		const sunX = width * lerp(0.24, 0.76, rng());
		const sunY = height * lerp(0.12, 0.2, rng());
		const sunR = unit * 0.105;
		out += el('circle', {
			cx: sunX,
			cy: sunY,
			r: sunR * lerp(1.45, 1.95, soft),
			fill: colors[colorOffset],
			'fill-opacity': lerp(0.13, 0.07, soft)
		});
		out += el('circle', {
			cx: sunX,
			cy: sunY,
			r: sunR,
			fill: colors[colorOffset],
			'fill-opacity': lerp(0.38, 0.2, soft)
		});

		// Pita kedalaman air: tepi atas bergelombang, makin ke bawah makin pekat.
		const bands = 4;
		for (let b = 0; b < bands; b++) {
			const top = horizon + ((height - horizon) * b) / bands;
			const amp = height * 0.007 * (0.25 + soft);
			const phase = rng() * Math.PI * 2;
			const steps = 12;
			let d = `M0 ${num(top + Math.sin(phase) * amp)}`;
			for (let i = 1; i <= steps; i++) {
				const x = (width * i) / steps;
				d += `L${num(x)} ${num(top + Math.sin(phase + (i / steps) * Math.PI * 3) * amp)}`;
			}
			d += `L${num(width)} ${num(height)}L0 ${num(height)}Z`;
			out += el('path', {
				d,
				fill: colors[(b + colorOffset) % COLORS],
				'fill-opacity': 0.05 + b * 0.03
			});
		}

		// Garis air pendek tersebar; lurus tegas saat softness rendah,
		// melengkung landai dan memudar saat tinggi.
		for (let i = 0; i < 16; i++) {
			const x = width * lerp(0.04, 0.9, rng());
			const y = lerp(horizon + height * 0.03, height * 0.97, rng());
			const len = unit * lerp(0.05, 0.14, rng());
			const bow = unit * 0.012 * soft * (rng() < 0.5 ? 1 : -1);
			out += el('path', {
				d: `M${num(x)} ${num(y)}Q${num(x + len / 2)} ${num(y + bow)} ${num(x + len)} ${num(y)}`,
				fill: 'none',
				stroke: colors[(i + colorOffset) % COLORS],
				'stroke-width': Math.max(0.8, unit * 0.0032),
				'stroke-opacity': lerp(0.55, 0.28, soft),
				'stroke-linecap': 'round'
			});
		}

		// Riak bebas kecil: cincin elips sepusat, sekalian memastikan kelima
		// warna palet selalu muncul walau perahunya sedikit.
		const ripple = (x: number, y: number, baseRx: number, colorIndex: number, rings: number) => {
			let s = '';
			for (let k = 0; k < rings; k++) {
				const rx = baseRx * (1 + k * (0.2 + 0.16 * soft));
				s += el('ellipse', {
					cx: x,
					cy: y,
					rx,
					ry: rx * 0.22,
					fill: 'none',
					stroke: colors[(colorIndex + k) % COLORS],
					'stroke-width': Math.max(0.8, unit * 0.0035 * lerp(1.25, 0.75, soft)),
					'stroke-opacity': lerp(0.65, 0.3, soft) * (1 - k * 0.22)
				});
			}
			return s;
		};
		for (let i = 0; i < 6; i++) {
			out += ripple(
				width * lerp(0.08, 0.92, rng()),
				lerp(horizon + height * 0.05, height * 0.95, rng()),
				unit * lerp(0.025, 0.045, rng()),
				(i + colorOffset) % COLORS,
				2
			);
		}

		// Susunan berderet: baris belakang kecil dekat horizon, baris depan
		// besar di bawah, seperti perahu yang meluncur mendekat.
		const rows = density <= 4 ? 2 : density <= 9 ? 3 : 4;
		const counts: number[] = [];
		for (let r = 0; r < rows; r++) {
			counts.push(Math.floor(density / rows) + (r >= rows - (density % rows) ? 1 : 0));
		}
		const crowd = clamp(Math.sqrt(8 / density), 0.62, 1.15);
		const boatRings = soft < 0.34 ? 2 : soft < 0.7 ? 3 : 4;

		interface Boat {
			x: number;
			y: number;
			w: number;
			flip: number;
			tilt: number;
			colorIndex: number;
		}
		const boats: Boat[] = [];
		for (let r = 0; r < rows; r++) {
			const t = r / (rows - 1);
			const rowY = height * lerp(0.44, 0.83, t);
			const depth = lerp(0.62, 1.18, t);
			const count = counts[r];
			const spacing = width / count;
			for (let k = 0; k < count; k++) {
				const w = Math.min(spacing * 0.84, unit * 0.31 * size * depth * crowd);
				boats.push({
					x: clamp(
						spacing * (k + 0.5) + (rng() - 0.5) * spacing * 0.16,
						w * 0.54,
						width - w * 0.54
					),
					y: rowY + (rng() - 0.5) * height * 0.024,
					w,
					flip: rng() < 0.5 ? 1 : -1,
					tilt: (rng() - 0.5) * lerp(5, 1.6, soft),
					colorIndex: (boats.length + colorOffset) % COLORS
				});
			}
		}

		for (const boat of boats) {
			const { x, y, w } = boat;
			const color = colors[boat.colorIndex];
			const accent = colors[(boat.colorIndex + 2) % COLORS];
			// Bayangan/refleksi di air: rapat dan pekat saat tegas, menyebar
			// tipis saat lembut.
			out += el('ellipse', {
				cx: x,
				cy: y + w * 0.17,
				rx: w * lerp(0.42, 0.68, soft),
				ry: w * lerp(0.055, 0.09, soft),
				fill: accent,
				'fill-opacity': lerp(0.34, 0.13, soft)
			});
			out += ripple(x, y + w * 0.16, w * 0.52, boat.colorIndex + 2, boatRings);
			// Kilau refleksi: garis pendek menyusut di bawah lambung.
			for (let i = 0; i < 3; i++) {
				const len = w * (0.44 - i * 0.11);
				const ly = y + w * (0.27 + i * 0.09);
				out += el('path', {
					d: `M${num(x - len / 2)} ${num(ly)}L${num(x + len / 2)} ${num(ly)}`,
					fill: 'none',
					stroke: color,
					'stroke-width': Math.max(0.8, w * 0.016),
					'stroke-opacity': lerp(0.5, 0.22, soft) * (1 - i * 0.25),
					'stroke-linecap': 'round'
				});
			}

			// Badan perahu dalam koordinat lokal (satuan lebar perahu, titik
			// asal di tengah garis air), dibalik/dimiringkan sekali lewat grup.
			// Layar segitiga di tengah, sirip lipatan di kedua sisi, lambung
			// trapesium di bawah; tiap bidang beda kepekatan seperti kertas
			// yang dilipat, kontrasnya melunak mengikuti softness.
			const facet = (points: [number, number][], fill: string, opacity: number) =>
				el('polygon', {
					points: points.map(([px, py]) => `${num(px * w)},${num(py * w)}`).join(' '),
					fill,
					'fill-opacity': opacity,
					stroke: background,
					'stroke-width': Math.max(0.8, w * 0.012),
					'stroke-opacity': lerp(0.75, 0.3, soft),
					'stroke-linejoin': 'round'
				});
			const flapOpacity = lerp(0.45, 0.74, soft);
			const foldOpacity = lerp(0.5, 0.18, soft);
			let hull = '';
			// Sirip samping belakang layar.
			hull += facet(
				[
					[-0.5, 0],
					[-0.24, 0],
					[-0.4, -0.25]
				],
				color,
				flapOpacity
			);
			hull += facet(
				[
					[0.26, 0],
					[0.5, 0],
					[0.42, -0.21]
				],
				color,
				flapOpacity + 0.12
			);
			// Layar tengah, puncak sedikit bergeser supaya arah hadap terbaca.
			hull += facet(
				[
					[-0.24, 0],
					[0.26, 0],
					[0.06, -0.45]
				],
				color,
				1
			);
			// Lipatan layar: separuh kanan ditimpa warna aksen tembus cahaya.
			hull += facet(
				[
					[0.02, 0],
					[0.26, 0],
					[0.06, -0.45]
				],
				accent,
				foldOpacity
			);
			// Lambung trapesium dan bayangan lipatan separuh kirinya.
			hull += facet(
				[
					[-0.5, 0],
					[0.5, 0],
					[0.32, 0.2],
					[-0.32, 0.2]
				],
				color,
				lerp(0.82, 0.92, soft)
			);
			hull += facet(
				[
					[-0.5, 0],
					[0, 0],
					[0, 0.2],
					[-0.32, 0.2]
				],
				accent,
				foldOpacity
			);
			out += el(
				'g',
				{
					transform: `translate(${num(x)} ${num(y)}) rotate(${num(boat.tilt)}) scale(${boat.flip} 1)`
				},
				hull
			);
		}
		return out;
	}
};

export default paperBoats;
