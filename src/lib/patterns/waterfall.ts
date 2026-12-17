import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const THICKNESS: NumberParamDef = { type: 'number', min: 0.35, max: 1.8, step: 0.05, default: 0.9 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.55, max: 1.6, step: 0.05, default: 1 };

const COLORS = 5;
const MAX_STRANDS = 48;
const SEGMENTS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Titik [x, y] menjadi path tertutup. */
const polygon = (pts: [number, number][]) =>
	pts.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join(' ') + ' Z';

/**
 * Air terjun dari tebing berstrata ke kolam beriak. Airnya bukan tirai garis
 * lurus: tiap garis jatuh putus-putus, melengkung melebar ke bawah, mulai dan
 * berakhir di ketinggian berbeda, lalu pecah jadi kabut dan buih di kolam.
 */
const waterfall: PatternModule = {
	id: 'waterfall',
	name: 'Waterfall',
	category: 'landscape',
	params: { thickness: THICKNESS, softness: SOFTNESS, spread: SPREAD },
	// Garis lebih tebal dan jatuhan lebih lebar supaya terbaca di thumbnail.
	thumbParams: { thickness: 1.25, softness: 0.65, spread: 1.25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const thickness = Number(params.thickness);
		const softness = Number(params.softness);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri air terjunnya.
		const colorOffset = Math.floor(rng() * COLORS);
		const centerShift = rng() - 0.5;
		const drift = (rng() - 0.5) * unit * 0.05;
		const hillPhase = rng() * Math.PI * 2;
		const strataPhase = Array.from({ length: 6 }, () => rng() * Math.PI * 2);
		const innerJitter = [-1, 1].map(() => Array.from({ length: 10 }, () => lerp(-1, 1, rng())));
		const strands = Array.from({ length: MAX_STRANDS }, () => ({
			jitter: lerp(-1, 1, rng()),
			start: rng(),
			end: rng(),
			phase: rng() * Math.PI * 2,
			gap: rng(),
			tone: rng(),
			widthScale: lerp(0.7, 1.3, rng()),
			skip: Array.from({ length: SEGMENTS }, () => rng())
		}));
		const mist = Array.from({ length: 16 }, () => ({
			u: lerp(-1, 1, rng()),
			v: rng(),
			scale: lerp(0.6, 1.4, rng())
		}));
		const droplets = Array.from({ length: 18 }, () => ({
			u: lerp(-1, 1, rng()),
			v: rng(),
			scale: lerp(0.5, 1.3, rng())
		}));
		const poolMarks = Array.from({ length: 10 }, () => ({
			x: rng(),
			y: rng(),
			len: lerp(0.5, 1.3, rng()),
			phase: rng() * Math.PI * 2
		}));
		const bushes = Array.from({ length: 8 }, (_, i) => ({
			side: i % 2 === 0 ? -1 : 1,
			reach: rng(),
			scale: lerp(0.6, 1.4, rng())
		}));

		const far = colors[colorOffset % COLORS];
		const rockLeft = colors[(colorOffset + 1) % COLORS];
		const rockRight = colors[(colorOffset + 2) % COLORS];
		const water = colors[(colorOffset + 3) % COLORS];
		const highlight = colors[(colorOffset + 4) % COLORS];

		const centerX = width * (0.5 + centerShift * 0.07);
		const plateauY = height * 0.19;
		const lipY = plateauY + height * 0.012;
		const poolY = height * 0.79;
		// Spread melebarkan jatuhan; softness membuatnya makin melebar dan
		// berkabut ke bawah, seperti air yang pecah selama jatuh.
		const fallHalfTop = Math.min(width * 0.155, unit * 0.23) * spread;
		const fallHalfBottom = Math.min(fallHalfTop * (1.28 + 0.38 * softness), width * 0.45);
		const fallHalfAt = (t: number) => lerp(fallHalfTop, fallHalfBottom, t ** 1.1);
		const recessHalfAt = (t: number) => fallHalfAt(t) * lerp(1.2, 1.12, t);

		let out = el('rect', { width, height, fill: background });

		// Perbukitan jauh di belakang dataran, sangat pudar.
		const hills: [number, number][] = [[0, plateauY + height * 0.02]];
		for (let s = 0; s <= 12; s++) {
			const u = s / 12;
			hills.push([
				u * width,
				plateauY - height * (0.045 + 0.03 * Math.sin(hillPhase + u * Math.PI * 2.4) ** 2)
			]);
		}
		hills.push([width, plateauY + height * 0.02]);
		out += el('path', { d: polygon(hills), fill: far, 'fill-opacity': 0.28 });

		// Sungai di dataran menyempit ke horizon lalu melebar di bibir tebing.
		out += el('path', {
			d: polygon([
				[centerX - fallHalfTop * 0.3, plateauY - height * 0.075],
				[centerX + fallHalfTop * 0.3, plateauY - height * 0.075],
				[centerX + fallHalfTop, lipY],
				[centerX - fallHalfTop, lipY]
			]),
			fill: water,
			'fill-opacity': 0.75
		});

		// Ceruk gelap di belakang jatuhan, memberi kedalaman pada airnya.
		const recess: [number, number][] = [];
		for (let s = 0; s <= 8; s++) {
			const t = s / 8;
			recess.push([centerX - recessHalfAt(t), lerp(lipY, poolY + height * 0.04, t)]);
		}
		for (let s = 8; s >= 0; s--) {
			const t = s / 8;
			recess.push([centerX + recessHalfAt(t), lerp(lipY, poolY + height * 0.04, t)]);
		}
		out += el('path', { d: polygon(recess), fill: far, 'fill-opacity': 0.5 });

		// Tebing dua sisi: muka kiri dan kanan beda warna seperti kena cahaya
		// berbeda, tepi dalamnya berundak mengikuti pelebaran jatuhan.
		for (const side of [-1, 1] as const) {
			const outerX = side < 0 ? 0 : width;
			const lipX = centerX + side * recessHalfAt(0);
			const pts: [number, number][] = [];
			for (let s = 0; s <= 6; s++) {
				const u = s / 6;
				pts.push([
					lerp(outerX, lipX, u),
					plateauY +
						height * 0.028 * (1 - u) +
						Math.sin(strataPhase[side < 0 ? 0 : 1] + u * 5) * height * 0.006 * (0.3 + softness)
				]);
			}
			for (let s = 1; s <= 9; s++) {
				const t = s / 9;
				const ledge =
					unit * 0.012 * Math.sin(t * Math.PI * 3 + strataPhase[side < 0 ? 2 : 3]) +
					innerJitter[side < 0 ? 0 : 1][s] * unit * 0.008 * (1 - softness * 0.6);
				pts.push([
					centerX + side * (recessHalfAt(t) + ledge),
					lerp(lipY, poolY + height * 0.06, t)
				]);
			}
			pts.push([centerX + side * recessHalfAt(1), height], [outerX, height]);
			out += el('path', {
				d: polygon(pts),
				fill: side < 0 ? rockLeft : rockRight,
				'fill-opacity': side < 0 ? 0.94 : 1
			});

			// Strata: garis lapisan batuan mendatar, berhenti di tepi ceruk.
			for (let i = 1; i <= 5; i++) {
				const t = i / 6;
				const y = lerp(plateauY + height * 0.05, poolY, t);
				const innerX = centerX + side * recessHalfAt(t);
				const wave = Math.sin(strataPhase[i] + t * 4) * height * 0.008;
				out += el('path', {
					d:
						`M${num(outerX)} ${num(y + wave)}` +
						`Q${num(lerp(outerX, innerX, 0.55))} ${num(y - wave)} ` +
						`${num(innerX)} ${num(y)}`,
					fill: 'none',
					stroke: side < 0 ? rockRight : rockLeft,
					'stroke-width': unit * 0.006,
					'stroke-opacity': 0.35,
					'stroke-linecap': 'round'
				});
			}
		}

		// Semak di tepi dataran, menjauhi sungai.
		for (const bush of bushes) {
			const rx = unit * 0.035 * bush.scale;
			const cx = clamp(
				centerX + bush.side * (fallHalfTop + unit * (0.06 + bush.reach * 0.34)),
				rx * 0.6,
				width - rx * 0.6
			);
			out += el('ellipse', {
				cx,
				cy: plateauY - rx * 0.18,
				rx,
				ry: rx * 0.55,
				fill: far,
				'fill-opacity': 0.75
			});
		}

		// Badan air tembus pandang di belakang garis-garis, dua lapis menyempit.
		for (const [scale, opacity] of [
			[1, 0.15 + 0.18 * softness],
			[0.62, 0.12 + 0.14 * softness]
		] as const) {
			const body: [number, number][] = [];
			for (let s = 0; s <= 8; s++) {
				const t = s / 8;
				const wobble = 1 + 0.05 * Math.sin(t * 7 + hillPhase) * (0.4 + softness);
				body.push([centerX - fallHalfAt(t) * scale * wobble, lerp(lipY, poolY + height * 0.02, t)]);
			}
			for (let s = 8; s >= 0; s--) {
				const t = s / 8;
				const wobble = 1 + 0.05 * Math.cos(t * 6 + hillPhase) * (0.4 + softness);
				body.push([centerX + fallHalfAt(t) * scale * wobble, lerp(lipY, poolY + height * 0.02, t)]);
			}
			out += el('path', { d: polygon(body), fill: water, 'fill-opacity': opacity });
		}

		// Bibir air di puncak jatuhan.
		out += el('ellipse', {
			cx: centerX,
			cy: lipY,
			rx: fallHalfTop,
			ry: Math.max(unit * 0.012, fallHalfTop * 0.09),
			fill: highlight,
			'fill-opacity': 0.9
		});

		// Garis-garis jatuh. Garis makin tebal makin sedikit jumlahnya supaya
		// jarak antar garis terjaga dan tak menyatu jadi tirai.
		const count = clamp(Math.round((34 * (0.72 + 0.28 * spread)) / Math.sqrt(thickness)), 18, 46);
		for (let i = 0; i < count; i++) {
			const seed = strands[i];
			const u = clamp(-1 + (2 * (i + 0.5)) / count + seed.jitter * (1.2 / count), -1, 1);
			const edge = Math.abs(u);
			const centerWeight = 1 - edge;
			const xTop = centerX + u * fallHalfTop * 0.94;
			const xBottom = centerX + u * fallHalfBottom * 0.96;
			// Garis tepi mulai lebih rendah dan lebih sering putus; garis tengah
			// jatuh penuh sampai kolam.
			const yStart = lipY + height * (0.004 + seed.start * 0.055 * (0.35 + 0.65 * edge));
			const yEnd = poolY + height * (seed.end * 0.035 - 0.018);
			const bow = Math.sign(u) * unit * (0.006 + 0.02 * softness) * edge;
			const point = (t: number): [number, number] => [
				lerp(xTop, xBottom, t ** 1.12) +
					bow * Math.sin(Math.PI * t) +
					drift * t * t +
					Math.sin(seed.phase + t * 5.5) * unit * 0.0045 * (0.35 + softness),
				lerp(yStart, yEnd, t)
			];
			const strokeWidth =
				unit * 0.0075 * thickness * (0.55 + 0.75 * centerWeight) * seed.widthScale;
			const baseOpacity =
				(0.5 + 0.45 * centerWeight) * (0.75 + 0.25 * seed.tone) * (1 - 0.15 * softness);
			for (let s = 0; s < SEGMENTS; s++) {
				const skipChance = 0.05 + 0.17 * edge ** 2 + (s === SEGMENTS - 1 ? 0.08 : 0);
				if (seed.skip[s] < skipChance) continue;
				const gap = (0.05 + 0.09 * seed.gap) / SEGMENTS;
				const t0 = s / SEGMENTS + (s === 0 ? 0 : gap);
				const t1 = (s + 1) / SEGMENTS - (s === SEGMENTS - 1 ? 0 : gap);
				const [x0, y0] = point(t0);
				const [xm, ym] = point((t0 + t1) / 2);
				const [x1, y1] = point(t1);
				out += el('path', {
					d: `M${num(x0)} ${num(y0)}Q${num(xm)} ${num(ym)} ${num(x1)} ${num(y1)}`,
					fill: 'none',
					stroke: seed.tone < 0.62 ? water : highlight,
					'stroke-width': strokeWidth,
					'stroke-opacity': baseOpacity * lerp(1, 0.8, s / (SEGMENTS - 1)),
					'stroke-linecap': 'round'
				});
			}
		}

		// Rembesan tipis di muka tebing, di luar jatuhan utama.
		for (const side of [-1, 1] as const) {
			for (let k = 0; k < 3; k++) {
				const x = centerX + side * (fallHalfBottom + unit * (0.04 + k * 0.03));
				if (x < unit * 0.03 || x > width - unit * 0.03) continue;
				const y0 = plateauY + height * (0.14 + k * 0.13);
				for (let s = 0; s < 3; s++) {
					const t0 = s / 3 + (s === 0 ? 0 : 0.04);
					const t1 = (s + 1) / 3 - (s === 2 ? 0 : 0.04);
					const sway = Math.sin(strataPhase[k] + s * 2) * unit * 0.006;
					out += el('path', {
						d:
							`M${num(x + sway)} ${num(lerp(y0, poolY, t0))}` +
							`Q${num(x - sway)} ${num(lerp(y0, poolY, (t0 + t1) / 2))} ` +
							`${num(x + sway * 0.5)} ${num(lerp(y0, poolY, t1))}`,
						fill: 'none',
						stroke: highlight,
						'stroke-width': unit * 0.0035 * thickness,
						'stroke-opacity': 0.45,
						'stroke-linecap': 'round'
					});
				}
			}
		}

		// Tonjolan batu yang memotong jatuhan di dua ketinggian, dengan buih
		// kecil di atasnya, supaya airnya terasa jatuh melewati tebing nyata.
		for (const [side, t, reach] of [
			[-1, 0.42, 0.62],
			[1, 0.63, 0.74]
		] as const) {
			const y = lerp(lipY, poolY, t);
			const xOuter = centerX + side * (recessHalfAt(t) + unit * 0.02);
			const xTip = centerX + side * fallHalfAt(t) * reach;
			out += el('path', {
				d: polygon([
					[xOuter, y - unit * 0.006],
					[lerp(xOuter, xTip, 0.55), y + unit * 0.004],
					[xTip, y + unit * 0.014],
					[xTip - side * unit * 0.03, y + unit * 0.036],
					[lerp(xOuter, xTip, 0.4), y + unit * 0.044],
					[xOuter, y + unit * 0.04]
				]),
				fill: side < 0 ? rockLeft : rockRight
			});
			out += el('ellipse', {
				cx: xTip - side * unit * 0.01,
				cy: y + unit * 0.008,
				rx: unit * 0.028 * (0.7 + 0.6 * softness),
				ry: unit * 0.009,
				fill: highlight,
				'fill-opacity': 0.35 + 0.4 * softness
			});
		}

		// Kolam: permukaan bergelombang tipis menutup kaki tebing.
		const pool: [number, number][] = [];
		for (let s = 0; s <= 16; s++) {
			const u = s / 16;
			pool.push([
				u * width,
				poolY + Math.sin(hillPhase + u * Math.PI * 5) * height * 0.006 * (0.4 + softness)
			]);
		}
		pool.push([width, height], [0, height]);
		out += el('path', {
			d: polygon(pool),
			fill: water,
			'fill-opacity': 0.5 + 0.2 * softness
		});

		// Riak elips menyebar dari titik jatuhan, makin lebar dan pudar ke luar;
		// cincin luar putus-putus supaya tak terasa seperti target.
		for (let i = 0; i < 6; i++) {
			const p = i / 5;
			const rx = Math.min(fallHalfBottom * (0.4 + 1.55 * p * (0.7 + 0.3 * spread)), width * 0.48);
			const ry = rx * 0.16 + unit * 0.004;
			const cy = poolY + height * (0.02 + 0.115 * p);
			out += el('path', {
				d:
					`M${num(centerX - rx)} ${num(cy)}` +
					`A${num(rx)} ${num(ry)} 0 0 0 ${num(centerX + rx)} ${num(cy)}`,
				fill: 'none',
				stroke: i % 2 === 0 ? highlight : far,
				'stroke-width': unit * 0.004 * (0.7 + 0.3 * thickness),
				'stroke-opacity': lerp(0.75, 0.25, p),
				'stroke-linecap': 'round',
				...(i >= 3 ? { 'stroke-dasharray': `${num(rx * 0.55)} ${num(rx * 0.2)}` } : {})
			});
		}

		// Coretan arus pendek di permukaan kolam.
		for (const mark of poolMarks) {
			const x = mark.x * width;
			const y = poolY + height * (0.04 + mark.y * 0.15);
			const len = unit * 0.07 * mark.len * (0.7 + 0.3 * spread);
			const wave = Math.sin(mark.phase) * unit * 0.006 * (0.4 + softness);
			out += el('path', {
				d:
					`M${num(x - len / 2)} ${num(y)}` +
					`Q${num(x)} ${num(y + wave)} ${num(x + len / 2)} ${num(y)}`,
				fill: 'none',
				stroke: highlight,
				'stroke-width': unit * 0.003 * (0.7 + 0.3 * thickness),
				'stroke-opacity': 0.3,
				'stroke-linecap': 'round'
			});
		}

		// Batu latar depan di sudut kolam.
		const rockW = Math.min(width * 0.16, unit * 0.3);
		out += el('path', {
			d: polygon([
				[0, height],
				[0, height * 0.94],
				[rockW * 0.55, height * 0.905],
				[rockW, height]
			]),
			fill: rockLeft
		});
		out += el('path', {
			d: polygon([
				[width, height],
				[width, height * 0.955],
				[width - rockW * 0.6, height * 0.92],
				[width - rockW * 0.9, height]
			]),
			fill: rockRight
		});

		// Kabut naik dari dasar jatuhan, lalu buih dan percikan di titik temu.
		for (const puff of mist) {
			const rx =
				unit * 0.045 * puff.scale * (0.65 + 0.7 * softness) * (1 - Math.abs(puff.u) * 0.35);
			out += el('ellipse', {
				cx: centerX + puff.u * fallHalfBottom * 0.75 + drift * puff.v,
				cy: poolY - height * (0.015 + puff.v * 0.13),
				rx,
				ry: rx * 0.5,
				fill: highlight,
				'fill-opacity': (0.04 + 0.15 * softness) * (1 - Math.abs(puff.u) * 0.4)
			});
		}
		for (const puff of mist) {
			const rx = unit * 0.032 * puff.scale * (0.7 + 0.6 * softness) * (1 - Math.abs(puff.u) * 0.4);
			out += el('ellipse', {
				cx: centerX + puff.u * fallHalfBottom * 0.95,
				cy: poolY + height * (0.004 + puff.v * 0.032),
				rx,
				ry: rx * 0.32,
				fill: puff.v < 0.5 ? highlight : water,
				'fill-opacity': (0.3 + 0.45 * softness) * (1 - Math.abs(puff.u) * 0.45)
			});
		}
		for (const drop of droplets) {
			out += el('circle', {
				cx: centerX + drop.u * fallHalfBottom * 0.9,
				cy: poolY - height * (0.008 + drop.v * 0.055),
				r: unit * 0.0045 * drop.scale * (0.7 + 0.3 * thickness),
				fill: highlight,
				'fill-opacity': 0.35 + 0.35 * softness
			});
		}

		return out;
	}
};

export default waterfall;
