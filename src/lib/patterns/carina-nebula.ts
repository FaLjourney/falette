import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 6 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Puff {
	x: number;
	y: number;
	rx: number;
	ry: number;
	rot: number;
	color: string;
	opacity: number;
	depthT: number;
}

/**
 * Carina Nebula: a bright gas ridge (the cliff) blown into a cavity, with
 * finger-like pillars pointing at a young star cluster, dark dust lanes
 * and a keyhole cut into the gas, and a few spiked bright stars.
 */
const carinaNebula: PatternModule = {
	id: 'carina-nebula',
	name: 'Carina Nebula',
	category: 'sky-weather',
	params: { spread: SPREAD, softness: SOFTNESS, density: DENSITY },
	// Ridge lebih lebar dan tepinya lebih tegas supaya siluet tebing gas,
	// pilar, dan kluster bintang terbaca di thumbnail.
	thumbParams: { spread: 0.72, softness: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const density = Math.round(Number(params.density));
		const unit = Math.min(width, height);
		const diag = Math.hypot(width, height);

		// Kerangka ridge: sumbu u menyusuri tebing gas, sumbu v masuk ke
		// badan gas (v negatif = rongga yang ditiup kluster bintang).
		// Ridge mengikuti sumbu panjang kanvas supaya ponsel tegak dan
		// desktop lebar sama-sama terisi diagonal.
		const aspectT = clamp(Math.log2(width / height), -1.2, 1.2);
		const angleDeg = -42 + aspectT * 16 + (rng() - 0.5) * 14;
		const theta = (angleDeg * Math.PI) / 180;
		const tx = Math.cos(theta);
		const ty = Math.sin(theta);
		const nx = -ty;
		const ny = tx;
		// Pusat digeser ke sisi rongga supaya badan gas menjangkau sudut
		// seberangnya dan rongga tidak mendominasi bidang.
		const cx = width * (0.5 + (rng() - 0.5) * 0.12) - nx * unit * 0.18;
		const cy = height * (0.52 + (rng() - 0.5) * 0.12) - ny * unit * 0.18;
		const span = diag * 0.58 * lerp(0.78, 1.12, spread);
		const depth = unit * lerp(0.22, 0.72, spread);
		const curveAmp = unit * lerp(0.03, 0.075, rng());
		const curvePhase = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const colorAt = (band: number) => colors[(colorOffset + band) % COLORS];

		// Garis puncak tebing: bergelombang dan melengkung cekung ke rongga.
		const ridgeV = (u: number) =>
			curveAmp * Math.sin((u / unit) * 1.6 + curvePhase) + unit * 0.1 * (u / span) ** 2;
		const point = (u: number, v: number): [number, number] => [
			cx + tx * u + nx * v,
			cy + ty * u + ny * v
		];
		const pathOf = (pts: [number, number][]) =>
			pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join(' ');

		let out = el('rect', { width, height, fill: background });

		// Bintang latar tipis di seluruh bidang; yang tertutup gas nanti
		// meredup sendiri karena digambar lebih dulu.
		const fieldCount = density * 7;
		for (let i = 0; i < fieldCount; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.0016 + rng() * rng() * 0.003),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: lerp(0.2, 0.6, rng())
			});
		}

		// Busur gelembung di rongga: front sejajar ridge yang terputus-putus,
		// sisa tiupan angin bintang muda ke gas di sekelilingnya.
		for (let k = 1; k <= 3; k++) {
			const vOff = -unit * (0.1 + 0.09 * k) * lerp(0.55, 1.25, spread);
			const segments = 7;
			for (let s = 0; s < segments; s++) {
				if (rng() < 0.3) continue;
				const u0 = lerp(-span * 0.85, span * 0.85, s / segments);
				const u1 = lerp(-span * 0.85, span * 0.85, (s + 0.82) / segments);
				const pts: [number, number][] = [];
				for (let j = 0; j <= 5; j++) {
					const u = lerp(u0, u1, j / 5);
					pts.push(point(u, ridgeV(u) + vOff - unit * 0.03 * Math.sin((j / 5) * Math.PI)));
				}
				out += el('path', {
					d: pathOf(pts),
					fill: 'none',
					stroke: colorAt(k),
					'stroke-width': unit * 0.003 * (1 + softness),
					'stroke-linecap': 'round',
					opacity: (0.3 - k * 0.06) * (1 - softness * 0.35)
				});
			}
		}

		// Sapuan gas sangat tipis jauh di sisi badan, supaya sudut seberang
		// ridge tetap berona nebula dan tidak kosong polos.
		for (let i = 0; i < 7; i++) {
			const u = lerp(-span * 0.9, span * 0.9, (i + rng()) / 7);
			const [x, y] = point(u, ridgeV(u) + depth * lerp(0.95, 1.35, rng()));
			out += el('ellipse', {
				cx: x,
				cy: y,
				rx: unit * lerp(0.26, 0.4, rng()),
				ry: unit * lerp(0.14, 0.22, rng()),
				fill: colorAt(2 + (i % 3)),
				opacity: 0.05 + softness * 0.03,
				transform: `rotate(${num(angleDeg + (rng() - 0.5) * 24)} ${num(x)} ${num(y)})`
			});
		}

		// Badan gas: gumpalan memanjang menyusuri ridge, berlapis warna
		// menurut kedalaman (front ionisasi di puncak, badan lebih dalam
		// berganti warna), makin renggang dan pudar ke dalam.
		const puffCount = density * 36;
		const puffs: Puff[] = [];
		for (let i = 0; i < puffCount; i++) {
			const u = lerp(-span, span, (i + rng()) / puffCount);
			// Lima gumpalan pertama mengunci kelima pita warna tetap hadir.
			const depthT = i < COLORS ? i / COLORS + 0.08 : Math.pow(rng(), 1.3);
			const v = ridgeV(u) + depthT * depth + (rng() - 0.5) * unit * 0.07;
			const [x, y] = point(u, v);
			const rx = unit * lerp(0.06, 0.13, rng()) * lerp(0.75, 1.2, spread) * (0.8 + 0.5 * depthT);
			const band = Math.min(COLORS - 1, Math.floor(depthT * COLORS));
			// Pergeseran warna acak memecah pita kedalaman jadi bercak gas.
			const shift = i >= COLORS && rng() < 0.45 ? (rng() < 0.5 ? 1 : COLORS - 1) : 0;
			const edgeFade = 1 - 0.45 * (u / span) ** 2;
			puffs.push({
				x,
				y,
				rx,
				ry: rx * lerp(0.45, 0.65, rng()),
				rot: angleDeg + (rng() - 0.5) * 34,
				color: colorAt(band + shift),
				opacity: clamp(lerp(0.42, 0.17, depthT) * edgeFade * lerp(1.15, 0.8, softness), 0.04, 0.55),
				depthT
			});
		}
		// Gas dalam dulu, puncak terang terakhir di depan.
		puffs.sort((a, b) => b.depthT - a.depthT);
		for (const puff of puffs) {
			const transform = `rotate(${num(puff.rot)} ${num(puff.x)} ${num(puff.y)})`;
			if (softness > 0.02) {
				const grow = 1 + softness * 0.85;
				out += el('ellipse', {
					cx: puff.x,
					cy: puff.y,
					rx: puff.rx * grow,
					ry: puff.ry * grow,
					fill: puff.color,
					opacity: puff.opacity * softness * 0.38,
					transform
				});
				if (softness > 0.35) {
					const mid = 1 + softness * 0.4;
					out += el('ellipse', {
						cx: puff.x,
						cy: puff.y,
						rx: puff.rx * mid,
						ry: puff.ry * mid,
						fill: puff.color,
						opacity: puff.opacity * softness * 0.55,
						transform
					});
				}
			}
			out += el('ellipse', {
				cx: puff.x,
				cy: puff.y,
				rx: puff.rx,
				ry: puff.ry,
				fill: puff.color,
				opacity: puff.opacity,
				transform
			});
		}

		// Front ionisasi sejajar di dalam badan gas, terputus-putus.
		for (const [frontT, band] of [
			[0.32, 1],
			[0.62, 3]
		] as const) {
			const segments = 8;
			for (let s = 0; s < segments; s++) {
				if (rng() < 0.25) continue;
				const u0 = lerp(-span * 0.9, span * 0.9, s / segments);
				const u1 = lerp(-span * 0.9, span * 0.9, (s + 0.8) / segments);
				const pts: [number, number][] = [];
				for (let j = 0; j <= 5; j++) {
					const u = lerp(u0, u1, j / 5);
					pts.push(point(u, ridgeV(u) + frontT * depth));
				}
				out += el('path', {
					d: pathOf(pts),
					fill: 'none',
					stroke: colorAt(band),
					'stroke-width': unit * 0.004 * (1 + softness * 0.8),
					'stroke-linecap': 'round',
					opacity: 0.34 * (1 - softness * 0.3)
				});
			}
		}

		// Filamen pendek menyusuri aliran gas di dalam badan nebula.
		const filamentCount = density * 4;
		for (let i = 0; i < filamentCount; i++) {
			const u0 = lerp(-span * 0.9, span * 0.7, rng());
			const len = unit * lerp(0.14, 0.34, rng());
			const vBase = ridgeV(u0) + Math.pow(rng(), 1.2) * depth * 0.9;
			const wave = (rng() - 0.5) * unit * 0.05;
			const pts: [number, number][] = [];
			for (let j = 0; j <= 6; j++) {
				const t = j / 6;
				pts.push(point(u0 + len * t, vBase + wave * Math.sin(t * Math.PI)));
			}
			out += el('path', {
				d: pathOf(pts),
				fill: 'none',
				stroke: colorAt(Math.floor(rng() * COLORS)),
				'stroke-width': unit * lerp(0.0025, 0.005, rng()),
				'stroke-linecap': 'round',
				opacity: lerp(0.18, 0.4, rng())
			});
		}

		// Tepi puncak yang menyala: garis terang menyusuri crest, dengan
		// pendar lebar di bawahnya mengikuti softness.
		const crestPts: [number, number][] = [];
		for (let j = 0; j <= 28; j++) {
			const u = lerp(-span, span, j / 28);
			crestPts.push(point(u, ridgeV(u) - unit * 0.008));
		}
		if (softness > 0.02) {
			out += el('path', {
				d: pathOf(crestPts),
				fill: 'none',
				stroke: colorAt(1),
				'stroke-width': unit * (0.012 + 0.05 * softness),
				'stroke-linecap': 'round',
				opacity: 0.16 * softness
			});
		}
		out += el('path', {
			d: pathOf(crestPts),
			fill: 'none',
			stroke: colorAt(1),
			'stroke-width': unit * lerp(0.005, 0.009, softness),
			'stroke-linecap': 'round',
			opacity: lerp(0.9, 0.62, softness)
		});

		// Kluster bintang muda di rongga, dekat puncak: pusatnya menentukan
		// arah hadap pilar dan letak keyhole.
		const clusterU = (rng() - 0.5) * unit * 0.36;
		const clusterV = -unit * lerp(0.07, 0.17, spread);

		// Jalur debu gelap memotong gas dari puncak ke dalam, plus keyhole
		// di dekat kluster: keduanya memakai warna latar sebagai rongga.
		const laneCount = 3;
		for (let lane = 0; lane < laneCount; lane++) {
			const uStart = lerp(-span * 0.62, span * 0.62, (lane + 0.2 + rng() * 0.6) / laneCount);
			const drift = (rng() - 0.5) * unit * 0.2;
			const reach = depth * lerp(0.35, 0.55, rng());
			const steps = 16;
			for (let s = 0; s < steps; s++) {
				const t = s / (steps - 1);
				const u = uStart + drift * t * t;
				const [x, y] = point(u, ridgeV(u) + lerp(-unit * 0.01, reach, t));
				const rx = unit * lerp(0.036, 0.02, t) * lerp(0.7, 1.2, spread);
				out += el('ellipse', {
					cx: x,
					cy: y,
					rx,
					ry: rx * 0.7,
					fill: background,
					// Elips jalur bertumpuk rapat, jadi opasitas per elips
					// kecil supaya hasil akhirnya tidak jadi bilah pekat.
					opacity: lerp(0.16, 0.05, t),
					transform: `rotate(${num(angleDeg + 90 + (drift / unit) * 30)} ${num(x)} ${num(y)})`
				});
			}
		}
		const keyU = clusterU + unit * lerp(0.1, 0.22, rng()) * (rng() < 0.5 ? -1 : 1);
		// Keyhole dari beberapa elips bertumpuk miring tak beraturan,
		// bukan satu telur pekat.
		for (const [du, dv, rxT, ryT, rot] of [
			[0, 0.05, 0.02, 0.013, 70],
			[0.02, 0.16, 0.042, 0.028, 58],
			[-0.03, 0.24, 0.036, 0.025, 84],
			[0.045, 0.27, 0.025, 0.017, 40]
		] as const) {
			const [x, y] = point(keyU + du * unit, ridgeV(keyU) + depth * dv);
			out += el('ellipse', {
				cx: x,
				cy: y,
				rx: unit * rxT * lerp(0.7, 1.2, spread),
				ry: unit * ryT,
				fill: background,
				opacity: 0.42,
				transform: `rotate(${num(angleDeg + rot)} ${num(x)} ${num(y)})`
			});
		}
		// Globula gelap kecil tersebar di dalam gas.
		for (let i = 0; i < Math.ceil(density / 2); i++) {
			const u = lerp(-span * 0.85, span * 0.85, rng());
			const [x, y] = point(u, ridgeV(u) + rng() * depth * 0.85);
			out += el('circle', {
				cx: x,
				cy: y,
				r: unit * lerp(0.006, 0.014, rng()),
				fill: background,
				opacity: 0.7
			});
		}

		// Pilar gas (seperti Mystic Mountain): jari meruncing menjorok dari
		// puncak ke rongga, sisi menghadap kluster bertepi terang, ujungnya
		// globula dengan bintang yang baru lahir.
		const pillarCount = 3 + Math.round(density / 2);
		for (let i = 0; i < pillarCount; i++) {
			const u0 = lerp(-span * 0.72, span * 0.72, (i + 0.15 + rng() * 0.7) / pillarCount);
			const len = unit * lerp(0.08, 0.18, rng()) * lerp(0.6, 1.3, spread);
			const halfW = unit * lerp(0.02, 0.04, rng());
			const bend = (rng() - 0.5) * unit * 0.13;
			const baseV = ridgeV(u0) + depth * 0.14;
			const side = (t: number, sign: number): [number, number] => {
				// Lebar bergelombang tak beraturan: pilar gas, bukan trapesium.
				const w =
					halfW *
					(1 - 0.52 * t) *
					(1 + (0.3 * Math.sin(t * 7 + i * 2.1) + 0.15 * Math.sin(t * 13 + i)) * (1 - t * 0.7));
				return point(u0 + bend * t * t + sign * w, lerp(baseV, ridgeV(u0) - len, t));
			};
			const left: [number, number][] = [];
			const right: [number, number][] = [];
			for (let j = 0; j <= 8; j++) {
				left.push(side(j / 8, -1));
				right.push(side(j / 8, 1));
			}
			const [tipX, tipY] = point(u0 + bend, ridgeV(u0) - len - halfW * 0.5);
			const body =
				pathOf(left) +
				` Q${num(tipX)} ${num(tipY)} ${num(right[8][0])} ${num(right[8][1])} ` +
				right
					.slice(0, 8)
					.reverse()
					.map(([x, y]) => `L${num(x)} ${num(y)}`)
					.join(' ') +
				' Z';
			const pillarColor = colorAt(i % 2);
			if (softness > 0.02) {
				out += el('path', {
					d: body,
					fill: pillarColor,
					opacity: 0.3 * softness,
					transform: `translate(${num(nx * -unit * 0.014 * softness)} ${num(ny * -unit * 0.014 * softness)})`
				});
			}
			out += el('path', { d: body, fill: pillarColor, opacity: lerp(0.72, 0.48, softness) });
			// Filamen di dalam pilar supaya badannya terbaca gas berpilin.
			const spine: [number, number][] = [];
			for (let j = 0; j <= 6; j++) {
				const t = j / 6;
				spine.push(
					point(
						u0 + bend * t * t + Math.sin(t * 6 + i) * halfW * 0.3,
						lerp(baseV, ridgeV(u0) - len, t)
					)
				);
			}
			out += el('path', {
				d: pathOf(spine),
				fill: 'none',
				stroke: colorAt(0),
				'stroke-width': unit * 0.003,
				'stroke-linecap': 'round',
				opacity: 0.3
			});
			// Tepi terang sisi yang menghadap kluster.
			const rimSide = u0 < clusterU ? right : left;
			out += el('path', {
				d: pathOf(rimSide),
				fill: 'none',
				stroke: colorAt(0),
				'stroke-width': unit * 0.0035,
				'stroke-linecap': 'round',
				opacity: 0.8
			});
			const [globX, globY] = point(u0 + bend, ridgeV(u0) - len);
			out += el('ellipse', {
				cx: globX,
				cy: globY,
				rx: halfW * 0.45,
				ry: halfW * 0.34,
				fill: colorAt(1),
				opacity: 0.65,
				transform: `rotate(${num(angleDeg)} ${num(globX)} ${num(globY)})`
			});
			out += el('circle', {
				cx: globX,
				cy: globY,
				r: unit * 0.004,
				fill: colorAt(0),
				opacity: 0.95
			});
		}

		// Bintang kluster: rapat di sekitar pusat kluster, sebagian
		// menyusuri puncak tempat bintang baru lahir.
		const clusterCount = density * 16;
		for (let i = 0; i < clusterCount; i++) {
			let x: number;
			let y: number;
			if (rng() < 0.25) {
				const u = lerp(-span * 0.8, span * 0.8, rng());
				[x, y] = point(u, ridgeV(u) - unit * rng() * 0.12);
			} else {
				const gu = (rng() + rng() + rng()) / 3 - 0.5;
				const gv = (rng() + rng() + rng()) / 3 - 0.5;
				[x, y] = point(
					clusterU + gu * unit * 1.15 * lerp(0.7, 1.3, spread),
					clusterV + gv * unit * 0.6
				);
			}
			out += el('circle', {
				cx: x,
				cy: y,
				r: unit * (0.0022 + rng() * rng() * 0.0045),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: lerp(0.45, 0.95, rng())
			});
		}

		// Bintang terang berdifraksi: satu dominan di kluster (Eta Carinae),
		// sisanya menyusuri rongga dan puncak.
		const brightCount = 7 + Math.round(density / 2);
		for (let i = 0; i < brightCount; i++) {
			let u: number;
			let v: number;
			if (i === 0) {
				u = clusterU + unit * 0.05;
				v = clusterV;
			} else {
				u = lerp(-span * 0.75, span * 0.75, (i - 0.5 + rng()) / (brightCount - 1));
				v = -unit * lerp(0.02, 0.24, rng()) * lerp(0.6, 1.3, spread);
			}
			const [x, y] = point(u, v);
			const color = colors[(i + colorOffset) % COLORS];
			const spikeLen = unit * lerp(0.035, 0.085, rng()) * (i === 0 ? 1.55 : 1);
			const spikeRot = rng() * Math.PI;
			const coreR = unit * lerp(0.006, 0.01, rng()) * (i === 0 ? 1.35 : 1);
			out += el('circle', {
				cx: x,
				cy: y,
				r: spikeLen * 0.34,
				fill: color,
				opacity: 0.08 + softness * 0.14
			});
			for (const dir of [spikeRot, spikeRot + Math.PI / 2]) {
				const dx = Math.cos(dir) * spikeLen;
				const dy = Math.sin(dir) * spikeLen;
				out += el('line', {
					x1: x - dx,
					y1: y - dy,
					x2: x + dx,
					y2: y + dy,
					stroke: color,
					'stroke-width': unit * 0.0022,
					'stroke-linecap': 'round',
					opacity: 0.7
				});
			}
			out += el('circle', { cx: x, cy: y, r: coreR * 2.4, fill: color, opacity: 0.3 });
			out += el('circle', { cx: x, cy: y, r: coreR, fill: color, opacity: 1 });
		}

		return out;
	}
};

export default carinaNebula;
