import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 3 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.3, max: 0.8, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Siluet rumah gadang berderet dalam lapisan kabut: atap gonjong melengkung
 * runcing naik seperti tanduk, badan di atas tiang, baris belakang lebih
 * kecil dan pudar. Kabut antarlapisan memakai warna latar tembus pandang.
 */
const rumahGadang: PatternModule = {
	id: 'rumah-gadang',
	name: 'Rumah Gadang',
	category: 'landscape',
	params: { layers: LAYERS, height: HEIGHT, softness: SOFTNESS },
	// Rumah lebih tinggi dan gonjong lebih tegas di thumbnail supaya terbaca.
	thumbParams: { height: 0.65, softness: 0.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const softness = Number(params.softness);
		// Dibatasi lebar agar parameter height tetap berpengaruh di potret sempit.
		const tallest = Math.min(height, width * 0.85) * Number(params.height);
		const unit = Math.min(width, height);
		// Seed: rotasi palet lapisan.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });

		for (let layer = 0; layer < layers; layer++) {
			const depth = layers === 1 ? 1 : layer / (layers - 1);
			const groundY = height * lerp(0.64, 0.99, depth);
			// Baris depan lebih besar; lebar dibatasi terhadap kanvas supaya
			// rumah potret tidak terpotong habis, hanya sedikit melebar keluar.
			let houseH = tallest * lerp(0.5, 1, depth);
			const maxW = width * lerp(0.85, 1.2, depth);
			if (houseH * 1.75 > maxW) houseH = maxW / 1.75;
			const nominalW = houseH * 1.75;
			const count = clamp(Math.ceil(width / (nominalW * 0.78)), 1, 7);
			const slot = width / count;
			const colorIndex = (Math.round(depth * (COLORS - 1)) + colorOffset) % COLORS;
			const fill = colors[colorIndex];
			const windowFill = colors[(colorIndex + 2) % COLORS];
			const opacity = lerp(lerp(0.65, 0.35, softness), 1, depth);

			// Punggung bukit tempat deretan rumah berdiri; tepinya selalu di
			// atas garis dasar rumah supaya tiang tidak menggantung.
			const hillSteps = 6;
			let hill = `M ${num(-width * 0.05)} ${num(height)}`;
			for (let i = 0; i <= hillSteps; i++) {
				const hx = (i / hillSteps) * width * 1.1 - width * 0.05;
				const hy = groundY - rng() * height * 0.02;
				hill += ` L ${num(hx)} ${num(hy)}`;
			}
			hill += ` L ${num(width * 1.05)} ${num(height)} Z`;
			out += el('path', { d: hill, fill, 'fill-opacity': opacity });

			for (let i = 0; i < count; i++) {
				const cx = (i + 0.5) * slot + (rng() - 0.5) * slot * 0.16;
				const h = houseH * lerp(0.88, 1.08, rng());
				const w = h * lerp(1.5, 2, rng());
				const stiltH = h * 0.14;
				const bodyH = h * 0.32;
				const roofH = h * 0.54;
				const bodyBottom = groundY - stiltH;
				const bodyTop = bodyBottom - bodyH;
				const eaveY = bodyTop + h * 0.05;
				const bodyTopHalf = w * 0.39;
				const bodyBottomHalf = w * 0.36;
				const peaks = w > unit * 0.55 ? 5 : 3;

				// Tiang penyangga dan balok di bawah badan.
				const posts = peaks + 2;
				const postW = Math.max(1.5, w * 0.012);
				for (let p = 0; p < posts; p++) {
					const px = cx - bodyBottomHalf + (p / (posts - 1)) * bodyBottomHalf * 2;
					out += el('rect', {
						x: px - postW / 2,
						y: bodyBottom - 1,
						width: postW,
						height: stiltH + height * 0.01,
						fill,
						'fill-opacity': opacity
					});
				}
				out += el('rect', {
					x: cx - bodyBottomHalf * 1.04,
					y: bodyBottom - h * 0.025,
					width: bodyBottomHalf * 2.08,
					height: h * 0.03,
					fill,
					'fill-opacity': opacity
				});

				// Badan: dinding melebar ke atas, khas rumah gadang.
				const body =
					`M ${num(cx - bodyBottomHalf)} ${num(bodyBottom)}` +
					` L ${num(cx - bodyTopHalf)} ${num(bodyTop)}` +
					` L ${num(cx + bodyTopHalf)} ${num(bodyTop)}` +
					` L ${num(cx + bodyBottomHalf)} ${num(bodyBottom)} Z`;
				out += el('path', { d: body, fill, 'fill-opacity': opacity });

				// Atap bawah yang menjorok di atas badan.
				const skirt =
					`M ${num(cx - w * 0.44)} ${num(bodyTop + h * 0.07)}` +
					` L ${num(cx - w * 0.37)} ${num(bodyTop - h * 0.015)}` +
					` L ${num(cx + w * 0.37)} ${num(bodyTop - h * 0.015)}` +
					` L ${num(cx + w * 0.44)} ${num(bodyTop + h * 0.07)} Z`;
				out += el('path', { d: skirt, fill, 'fill-opacity': opacity });

				// Atap gonjong: puncak runcing berderet, ujung tertinggi,
				// sisi-sisinya melengkung cekung seperti tanduk. Softness
				// menaikkan lembah antar puncak dan membulatkan lengkungnya.
				const left = cx - w / 2;
				const eaveTipY = eaveY - roofH * 0.22;
				const peakXs: number[] = [];
				const peakYs: number[] = [];
				for (let p = 0; p < peaks; p++) {
					const t = p / (peaks - 1);
					peakXs.push(left + w * (0.04 + 0.92 * t));
					const endness = Math.abs(t - 0.5) * 2;
					const factor = lerp(0.92, 1, endness ** 1.5) * lerp(0.97, 1.03, rng());
					peakYs.push(eaveY - roofH * factor);
				}
				const valleyY = eaveY - roofH * lerp(0.34, 0.52, softness);
				let roof = `M ${num(left)} ${num(eaveTipY)}`;
				roof +=
					` Q ${num(left + w * 0.01)} ${num(lerp(eaveTipY, peakYs[0], lerp(0.25, 0.5, softness)))}` +
					` ${num(peakXs[0])} ${num(peakYs[0])}`;
				for (let p = 1; p < peaks; p++) {
					const vx = (peakXs[p - 1] + peakXs[p]) / 2;
					const vy = valleyY + (rng() - 0.5) * roofH * 0.04;
					// Turun dari puncak: lengkung menempel rendah dekat lembah
					// saat tegas, mendekati garis lurus saat lembut.
					roof +=
						` Q ${num(lerp(peakXs[p - 1], vx, lerp(0.15, 0.45, softness)))}` +
						` ${num(lerp(peakYs[p - 1], vy, lerp(0.92, 0.55, softness)))}` +
						` ${num(vx)} ${num(vy)}`;
					// Naik ke puncak berikutnya, makin tegak menjelang ujung.
					roof +=
						` Q ${num(lerp(vx, peakXs[p], lerp(0.85, 0.55, softness)))}` +
						` ${num(lerp(vy, peakYs[p], lerp(0.08, 0.45, softness)))}` +
						` ${num(peakXs[p])} ${num(peakYs[p])}`;
				}
				roof +=
					` Q ${num(cx + w * 0.49)} ${num(lerp(peakYs[peaks - 1], eaveTipY, lerp(0.75, 0.5, softness)))}` +
					` ${num(cx + w / 2)} ${num(eaveTipY)}`;
				roof += ` Q ${num(cx)} ${num(eaveY + roofH * 0.06)} ${num(left)} ${num(eaveTipY)} Z`;
				out += el('path', { d: roof, fill, 'fill-opacity': opacity });

				// Jendela menyala dan pintu tengah pada badan.
				const windows = peaks * 2 - 1;
				const winW = Math.max(1.5, w * 0.035);
				for (let win = 0; win < windows; win++) {
					if (win === (windows - 1) / 2) continue;
					if (rng() < 0.35) continue;
					const wx = cx - bodyTopHalf * 0.82 + (win / (windows - 1)) * bodyTopHalf * 1.64;
					out += el('rect', {
						x: wx - winW / 2,
						y: bodyTop + bodyH * 0.3,
						width: winW,
						height: bodyH * 0.34,
						fill: windowFill,
						'fill-opacity': lerp(0.35, 0.85, depth) * opacity
					});
				}
				out += el('rect', {
					x: cx - w * 0.028,
					y: bodyBottom - bodyH * 0.62,
					width: w * 0.056,
					height: bodyH * 0.62,
					fill: windowFill,
					'fill-opacity': lerp(0.3, 0.7, depth) * opacity
				});
			}

			// Kabut di kaki lapisan ini sebelum lapisan berikutnya digambar.
			if (layer < layers - 1) {
				for (let fog = 0; fog < 3; fog++) {
					out += el('ellipse', {
						cx: width * lerp(0.15, 0.85, rng()),
						cy: groundY - houseH * lerp(0.02, 0.28, rng()),
						rx: width * lerp(0.35, 0.6, rng()),
						ry: height * (0.025 + 0.06 * softness),
						fill: background,
						'fill-opacity': softness * lerp(0.55, 0.3, depth)
					});
				}
			}
		}
		return out;
	}
};

export default rumahGadang;
