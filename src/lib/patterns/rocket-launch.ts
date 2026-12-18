import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const HEIGHT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.4, max: 1.8, step: 0.1, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Puff {
	x: number;
	y: number;
	r: number;
	t: number;
}

/** A slender rocket climbing vertically through thin stars, trailing billowing smoke. */
const rocketLaunch: PatternModule = {
	id: 'rocket-launch',
	name: 'Rocket Launch',
	category: 'sky-weather',
	params: { height: HEIGHT, softness: SOFTNESS, spread: SPREAD },
	// Di thumbnail roket lebih tinggi, asap lebih lebar dan lebih tegas supaya terbaca kecil.
	thumbParams: { height: 0.72, softness: 0.3, spread: 1.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const altitude = clamp(Number(params.height), 0, 1);
		const softness = clamp(Number(params.softness), 0, 1);
		const spread = clamp(Number(params.spread), 0.4, 1.8);
		const unit = Math.min(width, height);
		const p = (x: number, y: number) => `${num(x)} ${num(y)}`;

		// Nilai seed utama digambar dulu: geser sumbu roket, panjang dan
		// goyangan api, serta rotasi warna bintang.
		const colorOffset = Math.floor(rng() * COLORS);
		const cx = width / 2 + (rng() - 0.5) * unit * 0.12;
		const flicker = rng();
		const wobbleL = lerp(0.85, 1.2, rng());
		const wobbleR = lerp(0.85, 1.2, rng());

		// Badan ramping: panjang dibatasi tinggi kanvas supaya roket utuh
		// di lanskap, lebar mengikuti sisi terpendek supaya terbaca di ponsel.
		const rocketLen = Math.min(unit * 0.44, height * 0.36);
		const halfW = unit * 0.055;
		const noseTop = height * 0.06;
		const noseBottom = Math.max(noseTop, height * 0.94 - rocketLen);
		const noseY = lerp(noseBottom, noseTop, altitude);
		const baseY = noseY + rocketLen;
		const shoulderY = noseY + rocketLen * 0.4;

		let out = el('rect', { width, height, fill: background });

		// Bintang tipis mengikuti luas relatif sisi terpendek.
		const area = Math.min(3, (width * height) / (unit * unit));
		const starCount = Math.round(95 * area);
		for (let i = 0; i < starCount; i++) {
			const bright = rng() < 0.05;
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.0011 + rng() * rng() * 0.0026) * (bright ? 1.7 : 1),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: bright ? 0.9 : lerp(0.2, 0.75, rng())
			});
		}
		// Sedikit bintang bersilau tipis, garisnya tetap ramping.
		for (let i = 0; i < 6; i++) {
			const sx = rng() * width;
			const sy = rng() * height * 0.85;
			const arm = unit * lerp(0.008, 0.014, rng());
			const stroke = colors[(i + colorOffset) % COLORS];
			const strokeWidth = Math.max(1, unit * 0.0016);
			out += el('line', {
				x1: sx - arm,
				y1: sy,
				x2: sx + arm,
				y2: sy,
				stroke,
				'stroke-width': strokeWidth,
				'stroke-linecap': 'round',
				opacity: 0.55
			});
			out += el('line', {
				x1: sx,
				y1: sy - arm,
				x2: sx,
				y2: sy + arm,
				stroke,
				'stroke-width': strokeWidth,
				'stroke-linecap': 'round',
				opacity: 0.55
			});
		}
		// Awan tipis jauh, nyaris transparan.
		for (let i = 0; i < 4; i++) {
			out += el('ellipse', {
				cx: rng() * width,
				cy: rng() * height * 0.75,
				rx: unit * lerp(0.16, 0.28, rng()),
				ry: unit * lerp(0.008, 0.014, rng()),
				fill: colors[4],
				opacity: lerp(0.035, 0.07, rng())
			});
		}

		// Satu gumpalan asap: halo lebar sangat transparan di belakang inti.
		// Softness melebarkan halo dan memudarkan inti; nol berarti tegas.
		const haloScale = 1 + softness * 0.85;
		const haloOpacity = lerp(0.24, 0.08, softness);
		const coreOpacity = lerp(0.88, 0.4, softness);
		const puff = (x: number, y: number, r: number, opacity: number) => {
			let s = el('circle', {
				cx: x,
				cy: y,
				r: r * haloScale,
				fill: colors[4],
				opacity: haloOpacity * opacity
			});
			s += el('circle', { cx: x, cy: y, r, fill: colors[4], opacity: coreOpacity * opacity });
			// Semburat warna kedua di sisi atas memberi kedalaman gumpalan.
			s += el('circle', {
				cx: x - r * 0.28,
				cy: y - r * 0.3,
				r: r * 0.52,
				fill: colors[1],
				opacity: 0.16 * (1 - softness * 0.5) * opacity
			});
			return s;
		};

		// Jejak asap dari bawah api sampai awan peluncuran di dasar.
		// Gumpalan membesar dan menyebar ke bawah mengikuti spread.
		const flameTop = baseY + rocketLen * 0.05;
		const flameLen = rocketLen * lerp(0.34, 0.46, flicker);
		const trailTop = flameTop + flameLen * 0.35;
		const trailBottom = height + unit * 0.03;
		const rBottom = Math.min(width * 0.32, unit * 0.155 * spread);

		// Tulang jejak meruncing di belakang gumpalan supaya tak ada celah.
		const spineTopHalf = halfW * 0.85;
		const spineBottomHalf = Math.min(width * 0.3, unit * 0.17 * spread);
		out += el('path', {
			d: [
				`M ${p(cx - spineTopHalf, trailTop)}`,
				`Q ${p(cx - spineBottomHalf * 0.72, (trailTop + trailBottom) / 2)}, ${p(cx - spineBottomHalf, trailBottom)}`,
				`L ${p(cx + spineBottomHalf, trailBottom)}`,
				`Q ${p(cx + spineBottomHalf * 0.72, (trailTop + trailBottom) / 2)}, ${p(cx + spineTopHalf, trailTop)}`,
				'Z'
			].join(' '),
			fill: colors[4],
			opacity: lerp(0.3, 0.14, softness)
		});

		const puffCount = clamp(Math.round((trailBottom - trailTop) / (unit * 0.05)), 5, 40);
		const puffs: Puff[] = [];
		let wander = 0;
		for (let i = 0; i < puffCount; i++) {
			const t = puffCount === 1 ? 0 : i / (puffCount - 1);
			wander = clamp(
				wander + (rng() - 0.5) * unit * 0.035 * spread,
				-unit * 0.09 * spread,
				unit * 0.09 * spread
			);
			puffs.push({
				x: cx + wander * t,
				y: lerp(trailTop, trailBottom, t),
				r: lerp(halfW * 1.05, rBottom, t ** 1.25) * lerp(0.85, 1.18, rng()),
				t
			});
		}
		// Gambar dari bawah supaya gumpalan dekat api tetap di depan.
		for (let i = puffs.length - 1; i >= 0; i--) {
			const main = puffs[i];
			const opacity = 0.85 + 0.3 * main.t;
			for (let s = 0; s < 2; s++) {
				const angle = rng() * Math.PI * 2;
				const dist = main.r * lerp(0.55, 0.85, rng());
				out += puff(
					main.x + Math.cos(angle) * dist,
					main.y + Math.sin(angle) * dist * 0.7,
					main.r * lerp(0.45, 0.7, rng()),
					opacity * 0.9
				);
			}
			out += puff(main.x, main.y, main.r, opacity);
		}

		// Awan peluncuran membumbung di dasar; spread mengatur lebarnya,
		// pijar sisa di titik luncur memudar seiring ketinggian roket.
		const cloudExtent = Math.min(width * 0.46, unit * 0.38 * spread);
		out += el('ellipse', {
			cx,
			cy: height - unit * 0.01,
			rx: cloudExtent * 0.8,
			ry: unit * 0.07,
			fill: colors[3],
			opacity: 0.16 * (1 - altitude * 0.6)
		});
		out += el('ellipse', {
			cx,
			cy: height + unit * 0.04,
			rx: cloudExtent + unit * 0.08,
			ry: unit * 0.09,
			fill: colors[4],
			opacity: coreOpacity
		});
		const cloudCount = 9 + Math.round(spread * 3);
		for (let i = 0; i < cloudCount; i++) {
			const t = cloudCount === 1 ? 0 : (i / (cloudCount - 1)) * 2 - 1;
			const r =
				Math.min(width * 0.3, unit * lerp(0.075, 0.135, rng())) *
				(1 - 0.25 * Math.abs(t)) *
				(0.75 + 0.25 * spread);
			out += puff(
				cx + t * cloudExtent + (rng() - 0.5) * unit * 0.03,
				height - r * lerp(0.25, 0.7, rng()) * (1 - 0.3 * Math.abs(t)),
				r,
				1.05
			);
		}

		// Api berlapis: lidah luar tembus cahaya, tengah pekat, inti terang warna badan.
		const flameHalf = halfW * 0.62;
		const flame = (scale: number, fill: string, opacity: number) => {
			const tipY = flameTop + flameLen * scale;
			return el('path', {
				d: [
					`M ${p(cx - flameHalf * scale, flameTop)}`,
					`C ${p(cx - flameHalf * scale * wobbleL, flameTop + flameLen * scale * 0.45)}, ${p(cx - flameHalf * 0.28 * scale, tipY - flameLen * scale * 0.28)}, ${p(cx, tipY)}`,
					`C ${p(cx + flameHalf * 0.28 * scale, tipY - flameLen * scale * 0.28)}, ${p(cx + flameHalf * scale * wobbleR, flameTop + flameLen * scale * 0.45)}, ${p(cx + flameHalf * scale, flameTop)}`,
					'Z'
				].join(' '),
				fill,
				opacity
			});
		};
		out += flame(1, colors[3], 0.55);
		out += flame(0.68, colors[3], 0.9);
		out += flame(0.38, colors[0], 0.95);

		// Sirip menyapu ke belakang, digambar sebelum badan agar pangkalnya tertutup.
		for (const side of [-1, 1]) {
			out += el('path', {
				d: [
					`M ${p(cx + side * halfW * 0.72, baseY - rocketLen * 0.3)}`,
					`C ${p(cx + side * halfW * 1.55, baseY - rocketLen * 0.2)}, ${p(cx + side * halfW * 1.95, baseY - rocketLen * 0.02)}, ${p(cx + side * halfW * 2, baseY + rocketLen * 0.035)}`,
					`C ${p(cx + side * halfW * 1.45, baseY + rocketLen * 0.02)}, ${p(cx + side * halfW * 0.95, baseY - rocketLen * 0.01)}, ${p(cx + side * halfW * 0.8, baseY)}`,
					'Z'
				].join(' '),
				fill: colors[2]
			});
			out += el('path', {
				d: [
					`M ${p(cx + side * halfW * 0.95, baseY - rocketLen * 0.22)}`,
					`C ${p(cx + side * halfW * 1.45, baseY - rocketLen * 0.14)}, ${p(cx + side * halfW * 1.72, baseY - rocketLen * 0.02)}, ${p(cx + side * halfW * 1.8, baseY + rocketLen * 0.018)}`
				].join(' '),
				fill: 'none',
				stroke: colors[1],
				'stroke-width': halfW * 0.09,
				'stroke-linecap': 'round',
				opacity: 0.55
			});
		}

		// Nosel mesin di bawah pangkal badan.
		out += el('path', {
			d: [
				`M ${p(cx - halfW * 0.42, baseY - rocketLen * 0.01)}`,
				`L ${p(cx + halfW * 0.42, baseY - rocketLen * 0.01)}`,
				`L ${p(cx + halfW * 0.58, flameTop)}`,
				`L ${p(cx - halfW * 0.58, flameTop)}`,
				'Z'
			].join(' '),
			fill: colors[2]
		});

		// Badan: hidung ogive memanjang menyatu ke silinder ramping,
		// bukan peluru kartun — tanpa garis luar tebal.
		out += el('path', {
			d: [
				`M ${p(cx, noseY)}`,
				`C ${p(cx + halfW * 0.55, noseY + rocketLen * 0.1)}, ${p(cx + halfW * 0.96, noseY + rocketLen * 0.24)}, ${p(cx + halfW, shoulderY)}`,
				`L ${p(cx + halfW * 0.94, baseY - rocketLen * 0.04)}`,
				`Q ${p(cx + halfW * 0.93, baseY)}, ${p(cx + halfW * 0.78, baseY)}`,
				`L ${p(cx - halfW * 0.78, baseY)}`,
				`Q ${p(cx - halfW * 0.93, baseY)}, ${p(cx - halfW * 0.94, baseY - rocketLen * 0.04)}`,
				`L ${p(cx - halfW, shoulderY)}`,
				`C ${p(cx - halfW * 0.96, noseY + rocketLen * 0.24)}, ${p(cx - halfW * 0.55, noseY + rocketLen * 0.1)}, ${p(cx, noseY)}`,
				'Z'
			].join(' '),
			fill: colors[0]
		});
		// Bayangan sisi kanan mengikuti lengkung badan.
		out += el('path', {
			d: [
				`M ${p(cx + halfW * 0.34, noseY + rocketLen * 0.14)}`,
				`C ${p(cx + halfW * 0.8, noseY + rocketLen * 0.22)}, ${p(cx + halfW, shoulderY - rocketLen * 0.06)}, ${p(cx + halfW, shoulderY)}`,
				`L ${p(cx + halfW * 0.94, baseY - rocketLen * 0.04)}`,
				`Q ${p(cx + halfW * 0.93, baseY)}, ${p(cx + halfW * 0.78, baseY)}`,
				`L ${p(cx + halfW * 0.34, baseY)}`,
				`C ${p(cx + halfW * 0.44, baseY - rocketLen * 0.3)}, ${p(cx + halfW * 0.4, noseY + rocketLen * 0.3)}, ${p(cx + halfW * 0.34, noseY + rocketLen * 0.14)}`,
				'Z'
			].join(' '),
			fill: colors[1],
			opacity: 0.45
		});
		// Pita panel di bawah hidung dan di dekat pangkal.
		const band = (y: number, h: number, half: number, fill: string, opacity: number) =>
			el('path', {
				d: [
					`M ${p(cx - half, y)}`,
					`L ${p(cx + half, y)}`,
					`L ${p(cx + half, y + h)}`,
					`L ${p(cx - half, y + h)}`,
					'Z'
				].join(' '),
				fill,
				opacity
			});
		out += band(noseY + rocketLen * 0.3, rocketLen * 0.045, halfW * 0.97, colors[2], 0.9);
		out += band(baseY - rocketLen * 0.13, rocketLen * 0.035, halfW * 0.95, colors[1], 0.8);

		// Jendela bundar kecil dan dua titik panel di bawahnya.
		const windowY = noseY + rocketLen * 0.52;
		const windowR = halfW * 0.36;
		out += el('circle', {
			cx,
			cy: windowY,
			r: windowR,
			fill: background,
			stroke: colors[2],
			'stroke-width': halfW * 0.13
		});
		out += el('circle', { cx, cy: windowY, r: windowR * 0.45, fill: colors[3], opacity: 0.85 });
		for (const side of [-1, 1]) {
			out += el('circle', {
				cx: cx + side * halfW * 0.42,
				cy: noseY + rocketLen * 0.66,
				r: Math.max(1, halfW * 0.07),
				fill: colors[2],
				opacity: 0.6
			});
		}
		return out;
	}
};

export default rocketLaunch;
