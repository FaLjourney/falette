import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 40, step: 1, default: 18 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Kolam renang dari atas: tali lajur berpelampung warna berselang memanjang
 * mengikuti sumbu terpanjang kanvas, di atas bidang air bergradasi dengan
 * garis dasar lajur berujung T.
 */
const swimmingLanes: PatternModule = {
	id: 'swimming-lanes',
	name: 'Swimming Lanes',
	category: 'lines-flow',
	params: { layers: LAYERS, density: DENSITY, softness: SOFTNESS },
	// Tali lebih sedikit dan pelampung lebih besar supaya terbaca di thumbnail.
	thumbParams: { layers: 4, density: 10, softness: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const ropes = Math.round(Number(params.layers));
		const density = Math.round(Number(params.density));
		const softness = Number(params.softness);

		// Sumbu u memanjang searah lajur, v melintang; di kanvas potret lajur
		// tegak, di lanskap mendatar, jadi tali selalu mengikuti sisi panjang.
		const vertical = height >= width;
		const length = vertical ? height : width;
		const span = vertical ? width : height;
		const laneWidth = span / (ropes + 1);
		const toXY = (u: number, v: number) => (vertical ? { x: v, y: u } : { x: u, y: v });

		// Seed: geseran peran warna pelampung, fase gelombang tiap tali,
		// kemiringan gradasi air, dan posisi riak.
		const colorOffset = Math.floor(rng() * 3);
		const tilt = (rng() - 0.5) * 0.5;
		const phases = Array.from({ length: ropes }, () => rng() * Math.PI * 2);
		const waveCount = 1.5 + rng() * 1.5;
		const amp = softness * laneWidth * 0.18;
		const ropeV = (i: number, u: number) =>
			laneWidth * (i + 1) + amp * Math.sin((u / length) * Math.PI * 2 * waveCount + phases[i]);

		let out = el('rect', { width, height, fill: background });

		// Bidang air: gradasi diagonal dua warna pertama di atas latar.
		// Softness menggeser titik tengah dan melembutkan opasitas tepinya.
		const g0 = toXY(-length * 0.1, span * (0.5 - tilt));
		const g1 = toXY(length * 1.1, span * (0.5 + tilt));
		const mid = lerp(0.5, 0.62, softness);
		const stops: [number, string, number][] = [
			[0, colors[0], lerp(0.72, 0.58, softness)],
			[mid, colors[1], lerp(0.5, 0.42, softness)],
			[1, colors[0], lerp(0.66, 0.5, softness)]
		];
		const gradient = el(
			'linearGradient',
			{
				id: 'swimming-lanes-water',
				gradientUnits: 'userSpaceOnUse',
				x1: g0.x,
				y1: g0.y,
				x2: g1.x,
				y2: g1.y
			},
			stops
				.map(([offset, color, opacity]) =>
					el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity })
				)
				.join('')
		);
		out += el('defs', {}, gradient);
		out += el('rect', { width, height, fill: 'url(#swimming-lanes-water)' });

		// Bercak cahaya kaustik: elips sangat pudar, makin lembut makin lebar.
		const patches = 12;
		for (let i = 0; i < patches; i++) {
			const p = toXY(length * rng(), span * rng());
			const r = laneWidth * lerp(0.5, 1.1, softness) * lerp(0.7, 1.3, rng());
			out += el('ellipse', {
				cx: p.x,
				cy: p.y,
				rx: vertical ? r * 0.55 : r,
				ry: vertical ? r : r * 0.55,
				fill: colors[1],
				'fill-opacity': lerp(0.05, 0.14, softness),
				transform: `rotate(${num((rng() - 0.5) * 50)} ${num(p.x)} ${num(p.y)})`
			});
		}

		// Garis ubin dasar kolam melintang, sangat tipis.
		const tileStep = Math.max(laneWidth, length / 24);
		for (let u = tileStep; u < length; u += tileStep) {
			const a = toXY(u, 0);
			const b = toXY(u, span);
			out += el('path', {
				d: `M${num(a.x)} ${num(a.y)}L${num(b.x)} ${num(b.y)}`,
				stroke: background,
				'stroke-width': Math.max(0.8, laneWidth * 0.02),
				'stroke-opacity': 0.16
			});
		}

		// Garis dasar di tengah tiap lajur dengan palang T di kedua ujung,
		// seperti penanda lajur di dasar kolam lomba.
		const inset = length * 0.055;
		const floorWidth = clamp(laneWidth * 0.09, 2, 14);
		for (let lane = 0; lane <= ropes; lane++) {
			const v = laneWidth * (lane + 0.5);
			const a = toXY(inset, v);
			const b = toXY(length - inset, v);
			const t = laneWidth * 0.26;
			const a1 = toXY(inset, v - t);
			const a2 = toXY(inset, v + t);
			const b1 = toXY(length - inset, v - t);
			const b2 = toXY(length - inset, v + t);
			out += el('path', {
				d:
					`M${num(a.x)} ${num(a.y)}L${num(b.x)} ${num(b.y)}` +
					`M${num(a1.x)} ${num(a1.y)}L${num(a2.x)} ${num(a2.y)}` +
					`M${num(b1.x)} ${num(b1.y)}L${num(b2.x)} ${num(b2.y)}`,
				fill: 'none',
				stroke: colors[0],
				'stroke-width': floorWidth,
				'stroke-opacity': 0.45,
				'stroke-linecap': 'round'
			});
		}

		// Riak tipis di permukaan, jumlah dan kejelasannya ikut softness.
		const ripples = Math.round(lerp(4, 16, softness));
		for (let i = 0; i < ripples; i++) {
			const p = toXY(length * lerp(0.05, 0.95, rng()), span * lerp(0.04, 0.96, rng()));
			const r = laneWidth * lerp(0.16, 0.4, rng());
			out += el('ellipse', {
				cx: p.x,
				cy: p.y,
				rx: vertical ? r * 0.6 : r,
				ry: vertical ? r : r * 0.6,
				fill: 'none',
				stroke: colors[1],
				'stroke-width': Math.max(0.8, laneWidth * 0.025),
				'stroke-opacity': lerp(0.18, 0.4, softness)
			});
		}

		// Tali lajur: garis tali mengikuti gelombang, lalu pelampung kapsul
		// berselang dua warna dengan zona aksen di dekat kedua ujung,
		// seperti tali lajur lomba yang berubah warna menjelang dinding.
		const spacing = length / density;
		const floatLen = spacing * 0.84;
		const floatWid = clamp(laneWidth * 0.32, 3, spacing * 1.1);
		const main = colors[2 + ((colorOffset + 0) % 3)];
		const alt = colors[2 + ((colorOffset + 1) % 3)];
		const accent = colors[2 + ((colorOffset + 2) % 3)];
		for (let i = 0; i < ropes; i++) {
			let d = '';
			const samples = 40;
			for (let s = 0; s <= samples; s++) {
				const u = (s / samples) * length;
				const p = toXY(u, ropeV(i, u));
				d += `${s === 0 ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[0],
				'stroke-width': Math.max(1, floatWid * 0.16),
				'stroke-opacity': 0.55
			});
			for (let k = 0; k < density; k++) {
				const u = spacing * (k + 0.5);
				const v = ropeV(i, u);
				const p = toXY(u, v);
				// Sudut kapsul mengikuti kemiringan gelombang tali di titik itu.
				const slope =
					(amp *
						Math.cos((u / length) * Math.PI * 2 * waveCount + phases[i]) *
						Math.PI *
						2 *
						waveCount) /
					length;
				const angle = (Math.atan(slope) * 180) / Math.PI + (vertical ? 90 : 0);
				const endZone = u < length * 0.12 || u > length * 0.88;
				const fill = endZone ? accent : (k + i) % 2 === 0 ? main : alt;
				const shadow = toXY(u + floatWid * 0.14, v + floatWid * 0.2);
				out += el('ellipse', {
					cx: shadow.x,
					cy: shadow.y,
					rx: vertical ? floatWid * 0.52 : floatLen * 0.5,
					ry: vertical ? floatLen * 0.5 : floatWid * 0.52,
					fill: colors[0],
					'fill-opacity': 0.22,
					transform: `rotate(${num(angle - (vertical ? 90 : 0))} ${num(shadow.x)} ${num(shadow.y)})`
				});
				out += el('rect', {
					x: p.x - floatLen / 2,
					y: p.y - floatWid / 2,
					width: floatLen,
					height: floatWid,
					rx: floatWid / 2,
					fill,
					transform: `rotate(${num(angle)} ${num(p.x)} ${num(p.y)})`
				});
				// Kilau tipis di punggung pelampung.
				const sheen = toXY(u, v - floatWid * 0.24);
				out += el('ellipse', {
					cx: sheen.x,
					cy: sheen.y,
					rx: vertical ? floatWid * 0.16 : floatLen * 0.22,
					ry: vertical ? floatLen * 0.22 : floatWid * 0.16,
					fill: colors[1],
					'fill-opacity': lerp(0.18, 0.4, softness),
					transform: `rotate(${num(angle - (vertical ? 90 : 0))} ${num(sheen.x)} ${num(sheen.y)})`
				});
			}
		}
		return out;
	}
};

export default swimmingLanes;
