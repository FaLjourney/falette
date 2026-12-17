import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.25, step: 0.05, default: 0.92 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Kecerahan relatif kasar dari `#rrggbb`, untuk memilah peran warna palet apa pun. */
const luminance = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/**
 * Bayangan wayang kulit di kelir: dua tokoh berprofil ramping — gelung tinggi,
 * hidung dan dagu runcing, lengan panjang beruas, kain menyeret — menghadap
 * gunungan bergerigi api di tengah dengan pohon hayat dan gapura terukir.
 * Ukiran tembus cahaya digambar terang di dalam siluet gelap, dan salinan
 * bayangan berlapis yang melebar mengikuti softness membuat tepinya seperti
 * bayangan lampu blencong, bukan boneka kertas yang ditempel rata.
 */
const wayangKulit: PatternModule = {
	id: 'wayang-kulit',
	name: 'Wayang Kulit',
	category: 'landscape',
	params: { size: SIZE, spread: SPREAD, softness: SOFTNESS },
	// Tokoh sedikit lebih besar dan bayangan lebih tegas supaya profil serta
	// gunungan tetap terbaca di thumbnail pemilih.
	thumbParams: { size: 1.05, spread: 0.5, softness: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri pertunjukannya.
		const armPose = [rng(), rng()];
		const crest = [rng() < 0.5, rng() < 0.5];
		const lampJitter = (rng() - 0.5) * 0.08;
		const flamePhase = rng() * Math.PI * 2;
		const carveJitter = Array.from({ length: 24 }, () => rng() - 0.5);

		// Peran warna dari kecerahan: siluet selalu yang tergelap, ukiran dan
		// cahaya kelir yang terterang, apa pun urutan palet yang dipilih.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const shadowFill = sorted[0];
		const gununganFill = sorted[1];
		const midFill = sorted[2];
		const warmFill = sorted[3];
		const lightFill = sorted[4];

		const centerX = width / 2;
		const baseY = height * 0.885;
		const figureH = Math.min(height * 0.7, width * 1.12) * size;
		const gununganH = figureH * 1.14;
		// Jarak tokoh dari gunungan; dibatasi supaya tokoh tak terpotong tepi
		// saat size dan spread sama-sama besar di kanvas sempit.
		const offset = Math.min(
			width * lerp(0.15, 0.37, spread),
			Math.max(width * 0.12, width / 2 - figureH * 0.2)
		);

		let out = el('rect', { width, height, fill: background });

		// Kelir: gradasi hangat vertikal di atas latar, terang di tengah layar
		// tempat lampu blencong menyorot, meredup ke atas dan ke bawah.
		const stops =
			el('stop', { offset: '0%', 'stop-color': background, 'stop-opacity': 0.25 }) +
			el('stop', { offset: '34%', 'stop-color': lightFill, 'stop-opacity': 0.5 }) +
			el('stop', { offset: '62%', 'stop-color': warmFill, 'stop-opacity': 0.55 }) +
			el('stop', { offset: '100%', 'stop-color': midFill, 'stop-opacity': 0.45 });
		const gradAttrs = { x1: 0, y1: 0, x2: 0, y2: height, gradientUnits: 'userSpaceOnUse' };
		const gradId = `wk${hashSeed(el('linearGradient', gradAttrs, stops)).toString(36)}`;
		out += el('defs', {}, el('linearGradient', { id: gradId, ...gradAttrs }, stops));
		out += el('rect', { width, height, fill: `url(#${gradId})` });

		// Sorot lampu di belakang gunungan: elips berlapis yang melebar dan
		// menipis mengikuti softness.
		const lampX = centerX + width * lampJitter;
		const lampY = baseY - gununganH * 0.52;
		for (let layer = 3; layer >= 1; layer--) {
			out += el('ellipse', {
				cx: lampX,
				cy: lampY,
				rx: gununganH * (0.34 + layer * 0.16 * (0.45 + softness)),
				ry: gununganH * (0.42 + layer * 0.18 * (0.45 + softness)),
				fill: lightFill,
				opacity: (0.16 - layer * 0.035) * (0.5 + softness * 0.8)
			});
		}

		// Bingkai kelir yang samar di tepi layar.
		out += el('rect', {
			x: unit * 0.035,
			y: unit * 0.035,
			width: width - unit * 0.07,
			height: height - unit * 0.07,
			fill: 'none',
			stroke: shadowFill,
			'stroke-width': Math.max(1, unit * 0.004),
			opacity: 0.16
		});

		// Satu tokoh wayang berprofil menghadap `dir` (+1 kanan, -1 kiri).
		// Koordinat lokal: u mendatar searah hadap, v tegak dari kaki (0) ke
		// ujung gelung (1), keduanya dalam satuan tinggi tokoh.
		const figure = (
			cx: number,
			dir: number,
			h: number,
			pose: number,
			hasCrest: boolean,
			fill: string,
			opacity: number,
			detailed: boolean
		) => {
			const X = (u: number) => cx + dir * u * h;
			const Y = (v: number) => baseY - v * h;
			const P = (u: number, v: number) => `${num(X(u))} ${num(Y(v))}`;
			let s = '';

			// Sampur: selendang melambai ke belakang pinggang.
			s += el('path', {
				d:
					`M${P(-0.045, 0.575)}Q${P(-0.19, 0.52)} ${P(-0.255, 0.375)}` +
					`Q${P(-0.19, 0.385)} ${P(-0.13, 0.445)}Q${P(-0.075, 0.5)} ${P(-0.03, 0.52)}Z`,
				fill,
				'fill-opacity': opacity * 0.9
			});
			// Keris terselip di pinggang belakang, bilahnya menjulang miring.
			s += el('path', {
				d: `M${P(-0.035, 0.575)}L${P(-0.155, 0.7)}L${P(-0.125, 0.575)}L${P(-0.07, 0.545)}Z`,
				fill,
				'fill-opacity': opacity
			});

			// Badan: gelung melengkung ke belakang, wajah berprofil runcing,
			// leher panjang, pinggang ramping, kain menyeret di belakang dan
			// satu kaki melangkah ke depan.
			const body =
				`M${P(-0.015, 1)}Q${P(0.025, 0.985)} ${P(0.038, 0.945)}` +
				`L${P(0.058, 0.912)}L${P(0.045, 0.893)}L${P(0.112, 0.868)}` +
				`L${P(0.052, 0.85)}L${P(0.074, 0.837)}L${P(0.066, 0.81)}` +
				`Q${P(0.03, 0.795)} ${P(0.026, 0.725)}` +
				`Q${P(0.062, 0.675)} ${P(0.045, 0.62)}Q${P(0.03, 0.575)} ${P(0.038, 0.545)}` +
				`Q${P(0.078, 0.49)} ${P(0.095, 0.41)}L${P(0.138, 0.3)}` +
				`Q${P(0.118, 0.16)} ${P(0.105, 0.055)}L${P(0.178, 0.016)}L${P(0.072, 0.01)}` +
				`Q${P(0.052, 0.19)} ${P(0.012, 0.315)}Q${P(-0.03, 0.2)} ${P(-0.075, 0.095)}` +
				`L${P(-0.048, 0.014)}L${P(-0.148, 0.01)}L${P(-0.228, 0.038)}` +
				`Q${P(-0.175, 0.21)} ${P(-0.132, 0.4)}Q${P(-0.1, 0.5)} ${P(-0.072, 0.545)}` +
				`Q${P(-0.045, 0.59)} ${P(-0.052, 0.66)}Q${P(-0.062, 0.73)} ${P(-0.066, 0.778)}` +
				`Q${P(-0.045, 0.82)} ${P(-0.038, 0.848)}L${P(-0.1, 0.832)}L${P(-0.188, 0.85)}` +
				`Q${P(-0.162, 0.9)} ${P(-0.12, 0.945)}Q${P(-0.07, 0.99)} ${P(-0.015, 1)}Z`;
			s += el('path', { d: body, fill, 'fill-opacity': opacity });

			// Jambul api di puncak gelung pada sebagian seed.
			if (hasCrest) {
				for (let i = 0; i < 3; i++) {
					const u = -0.055 + i * 0.038;
					s += el('path', {
						d: `M${P(u, 0.975)}Q${P(u + 0.012, 1.045)} ${P(u + 0.03, 0.972)}Z`,
						fill,
						'fill-opacity': opacity
					});
				}
			}

			// Lengan panjang ramping beruas: yang depan terulur ke arah lawan
			// bicara dengan jari-jari panjang, yang belakang menekuk ke pinggang.
			const armW = Math.max(1.2, h * 0.027);
			const wristV = lerp(0.6, 0.72, pose);
			const arms: [number, number][][] = [
				[
					[0.005, 0.745],
					[0.108, 0.612],
					[0.188, wristV]
				],
				[
					[-0.032, 0.735],
					[-0.118, 0.598],
					[-0.052, 0.462]
				]
			];
			for (const [a, b, c] of arms) {
				s += el('path', {
					d: `M${P(a[0], a[1])}L${P(b[0], b[1])}L${P(c[0], c[1])}`,
					fill: 'none',
					stroke: fill,
					'stroke-width': armW,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round',
					opacity
				});
				// Jari-jari panjang meruncing dari pergelangan.
				const reach = c[0] > 0 ? 1 : -0.4;
				for (let f = 0; f < 3; f++) {
					s += el('path', {
						d: `M${P(c[0], c[1])}L${P(c[0] + reach * (0.052 - f * 0.008), c[1] + 0.018 - f * 0.026)}`,
						fill: 'none',
						stroke: fill,
						'stroke-width': Math.max(0.8, armW * 0.42),
						'stroke-linecap': 'round',
						opacity
					});
				}
			}
			// Kelat bahu: lingkaran ornamen di bahu depan.
			s += el('circle', {
				cx: X(0.002),
				cy: Y(0.752),
				r: h * 0.03,
				fill,
				'fill-opacity': opacity
			});

			if (!detailed) return s;

			// Ukiran tembus cahaya: mata sipit, telinga, lubang-lubang gelung,
			// kalung, sabuk, dan motif titik pada kain.
			const carve = (attrs: Record<string, number | string>) =>
				el('path', { fill: 'none', stroke: lightFill, 'stroke-linecap': 'round', ...attrs });
			s += el('path', {
				d: `M${P(0.012, 0.888)}Q${P(0.034, 0.898)} ${P(0.052, 0.887)}Q${P(0.032, 0.88)} ${P(0.012, 0.888)}Z`,
				fill: lightFill,
				'fill-opacity': 0.95
			});
			s += el('circle', {
				cx: X(-0.028),
				cy: Y(0.862),
				r: h * 0.016,
				fill: 'none',
				stroke: lightFill,
				'stroke-width': Math.max(0.8, h * 0.006),
				opacity: 0.85
			});
			for (let i = 0; i < 6; i++) {
				const t = i / 5;
				s += el('circle', {
					cx: X(lerp(-0.125, 0.005, t)),
					cy: Y(0.9 + Math.sin(t * Math.PI) * 0.055),
					r: Math.max(0.7, h * 0.0075),
					fill: lightFill,
					'fill-opacity': 0.8
				});
			}
			for (let i = 0; i < 2; i++) {
				const v = 0.715 - i * 0.035;
				s += carve({
					d: `M${P(-0.038, v + 0.03)}Q${P(0.008, v - 0.028)} ${P(0.045, v + 0.018)}`,
					'stroke-width': Math.max(0.8, h * 0.007),
					opacity: 0.85 - i * 0.2
				});
			}
			// Sabuk dan gespernya.
			s += carve({
				d: `M${P(-0.062, 0.552)}Q${P(0, 0.535)} ${P(0.052, 0.552)}`,
				'stroke-width': Math.max(1, h * 0.014),
				opacity: 0.9
			});
			s += el('circle', {
				cx: X(0.002),
				cy: Y(0.543),
				r: h * 0.014,
				fill: lightFill,
				'fill-opacity': 0.95
			});
			// Gelang pergelangan dan gelang kaki.
			s += el('circle', {
				cx: X(0.188),
				cy: Y(wristV),
				r: h * 0.02,
				fill: 'none',
				stroke: lightFill,
				'stroke-width': Math.max(0.8, h * 0.008),
				opacity: 0.9
			});
			s += carve({
				d: `M${P(0.088, 0.085)}L${P(0.122, 0.078)}`,
				'stroke-width': Math.max(0.8, h * 0.009),
				opacity: 0.9
			});
			// Motif kain: baris titik berselang mengikuti lebar kain yang
			// menyempit ke atas, plus garis tepi depan kain.
			s += carve({
				d: `M${P(0.082, 0.47)}Q${P(0.115, 0.3)} ${P(0.098, 0.09)}`,
				'stroke-width': Math.max(0.8, h * 0.006),
				'stroke-dasharray': `${num(h * 0.016)} ${num(h * 0.012)}`,
				opacity: 0.7
			});
			let dotIndex = 0;
			for (let row = 0; row < 7; row++) {
				const v = 0.44 - row * 0.052;
				const backU = lerp(-0.085, -0.185, row / 6);
				const frontU = lerp(0.055, 0.075, row / 6);
				const count = 3 + (row % 2);
				for (let i = 0; i < count; i++) {
					const t = count === 1 ? 0.5 : i / (count - 1);
					const jitter = carveJitter[dotIndex++ % carveJitter.length] * 0.008;
					s += el('circle', {
						cx: X(lerp(backU, frontU, t) + jitter),
						cy: Y(v + jitter),
						r: Math.max(0.7, h * 0.007),
						fill: lightFill,
						'fill-opacity': 0.65
					});
				}
			}
			return s;
		};

		// Gunungan: daun gunung bertepi gerigi api, pohon hayat dan gapura
		// terukir terang di dalamnya, lubang ukiran mengikuti tepi dalam.
		const gunungan = (cx: number, h: number, fill: string, opacity: number, detailed: boolean) => {
			const gw = h * 0.47;
			const profile = (t: number) =>
				((1 - t) ** 0.55 * Math.sin((Math.PI / 2) * Math.min(1, t * 3.4)) ** 0.6) / 0.88;
			const point = (t: number, side: number, scale: number, serrated: boolean) => {
				const teeth = serrated ? 1 + (Math.round(t * 26) % 2 === 0 ? 0.05 : -0.025) : 1;
				const lean = Math.sin(flamePhase + t * 2.2) * gw * 0.03 * t;
				return {
					x: cx + lean + side * (gw / 2) * profile(t) * scale * teeth,
					y: baseY - t * h * (scale === 1 ? 1 : 0.94) - (scale === 1 ? 0 : h * 0.03)
				};
			};
			const outline = (scale: number, serrated: boolean) => {
				const steps = 26;
				let d = '';
				for (let i = 0; i <= steps; i++) {
					const p = point(i / steps, 1, scale, serrated);
					d += `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`;
				}
				for (let i = steps; i >= 0; i--) {
					const p = point(i / steps, -1, scale, serrated);
					d += `L${num(p.x)} ${num(p.y)}`;
				}
				return `${d}Z`;
			};
			let s = el('path', { d: outline(1, true), fill, 'fill-opacity': opacity });
			if (!detailed) return s;

			s += el('path', {
				d: outline(0.84, false),
				fill: 'none',
				stroke: lightFill,
				'stroke-width': Math.max(0.8, h * 0.005),
				'stroke-dasharray': `${num(h * 0.014)} ${num(h * 0.011)}`,
				opacity: 0.55
			});
			// Lubang ukiran di antara tepi luar dan garis dalam.
			for (let i = 2; i < 24; i += 2) {
				for (const side of [-1, 1]) {
					const p = point(i / 26, side, 0.92, false);
					s += el('circle', {
						cx: p.x,
						cy: p.y,
						r: Math.max(0.7, h * 0.006),
						fill: lightFill,
						'fill-opacity': 0.75
					});
				}
			}
			// Pohon hayat: batang bercabang dengan tajuk lingkaran-lingkaran.
			const trunkTopY = baseY - h * 0.62;
			s += el('path', {
				d:
					`M${num(cx)} ${num(baseY - h * 0.2)}Q${num(cx - gw * 0.03)} ${num(baseY - h * 0.42)} ` +
					`${num(cx)} ${num(trunkTopY)}`,
				fill: 'none',
				stroke: lightFill,
				'stroke-width': Math.max(1, h * 0.011),
				'stroke-linecap': 'round',
				opacity: 0.9
			});
			for (const side of [-1, 1]) {
				for (let b = 0; b < 3; b++) {
					const by = baseY - h * (0.38 + b * 0.11);
					s += el('path', {
						d:
							`M${num(cx)} ${num(by)}Q${num(cx + side * gw * 0.16)} ${num(by - h * 0.05)} ` +
							`${num(cx + side * gw * (0.24 - b * 0.035))} ${num(by - h * 0.11)}`,
						fill: 'none',
						stroke: lightFill,
						'stroke-width': Math.max(0.8, h * 0.007),
						'stroke-linecap': 'round',
						opacity: 0.85
					});
				}
			}
			const canopy: [number, number, number][] = [
				[0, 0.72, 0.085],
				[-0.16, 0.63, 0.065],
				[0.16, 0.63, 0.065],
				[-0.1, 0.8, 0.055],
				[0.1, 0.8, 0.055],
				[0, 0.86, 0.05]
			];
			for (const [u, v, r] of canopy) {
				s += el('circle', {
					cx: cx + u * gw,
					cy: baseY - v * h,
					r: r * h,
					fill: 'none',
					stroke: lightFill,
					'stroke-width': Math.max(0.8, h * 0.006),
					opacity: 0.8
				});
				s += el('circle', {
					cx: cx + u * gw,
					cy: baseY - v * h,
					r: Math.max(0.8, h * 0.008),
					fill: lightFill,
					'fill-opacity': 0.9
				});
			}
			// Dua burung kecil dan lidah api di sisi pohon.
			for (const side of [-1, 1]) {
				const bx = cx + side * gw * 0.27;
				const by = baseY - h * 0.47;
				const bw = h * 0.035;
				s += el('path', {
					d:
						`M${num(bx - bw)} ${num(by)}Q${num(bx - bw / 2)} ${num(by - bw * 0.55)} ${num(bx)} ${num(by)}` +
						`Q${num(bx + bw / 2)} ${num(by - bw * 0.55)} ${num(bx + bw)} ${num(by)}`,
					fill: 'none',
					stroke: lightFill,
					'stroke-width': Math.max(0.8, h * 0.006),
					'stroke-linecap': 'round',
					opacity: 0.85
				});
				const fx = cx + side * gw * 0.3;
				const fy = baseY - h * 0.3;
				s += el('path', {
					d:
						`M${num(fx)} ${num(fy)}Q${num(fx + side * h * 0.03)} ${num(fy - h * 0.045)} ` +
						`${num(fx)} ${num(fy - h * 0.09)}Q${num(fx - side * h * 0.03)} ${num(fy - h * 0.045)} ` +
						`${num(fx)} ${num(fy)}Z`,
					fill: lightFill,
					'fill-opacity': 0.7
				});
			}
			// Gapura di kaki gunungan: lengkung terang dengan pintu gelap.
			const gateW = gw * 0.34;
			const gateH = h * 0.19;
			const arch = (w: number, hh: number) =>
				`M${num(cx - w / 2)} ${num(baseY)}L${num(cx - w / 2)} ${num(baseY - hh * 0.55)}` +
				`Q${num(cx - w / 2)} ${num(baseY - hh)} ${num(cx)} ${num(baseY - hh)}` +
				`Q${num(cx + w / 2)} ${num(baseY - hh)} ${num(cx + w / 2)} ${num(baseY - hh * 0.55)}` +
				`L${num(cx + w / 2)} ${num(baseY)}Z`;
			s += el('path', { d: arch(gateW, gateH), fill: lightFill, 'fill-opacity': 0.92 });
			s += el('path', { d: arch(gateW * 0.58, gateH * 0.78), fill, 'fill-opacity': 0.95 });
			return s;
		};

		// Satu susunan lengkap; salinan bayangan memakai skala membesar,
		// bergeser menjauhi lampu, tanpa ukiran, dan jauh lebih pudar.
		const scene = (grow: number, dx: number, opacity: number, detailed: boolean) =>
			gunungan(
				centerX + dx,
				gununganH * grow,
				detailed ? gununganFill : midFill,
				opacity * (detailed ? 0.94 : 1),
				detailed
			) +
			figure(
				centerX - offset + dx * 1.4,
				1,
				figureH * grow,
				armPose[0],
				crest[0],
				detailed ? shadowFill : midFill,
				opacity * 0.96,
				detailed
			) +
			figure(
				centerX + offset + dx * 1.4,
				-1,
				figureH * grow,
				armPose[1],
				crest[1],
				detailed ? shadowFill : midFill,
				opacity * 0.96,
				detailed
			);

		// Bayangan lunak berlapis di belakang susunan utama.
		const blur = softness * unit * 0.02;
		out += scene(1 + softness * 0.055, blur, softness * 0.16, false);
		out += scene(1 + softness * 0.028, blur * 0.55, softness * 0.22, false);

		// Gedebog pisang tempat tokoh dan gunungan ditancapkan, dengan ruas
		// dan bayangan tanah yang melebar mengikuti softness.
		const trunkH = clamp(unit * 0.05, 8, height * 0.09);
		out += el('ellipse', {
			cx: centerX,
			cy: baseY + trunkH * 0.85,
			rx: width * (0.3 + softness * 0.14),
			ry: trunkH * (0.5 + softness * 0.45),
			fill: shadowFill,
			opacity: 0.14 + softness * 0.12
		});
		out += el('rect', {
			x: width * 0.055,
			y: baseY - trunkH * 0.18,
			width: width * 0.89,
			height: trunkH,
			rx: trunkH / 2,
			fill: shadowFill,
			'fill-opacity': 0.92
		});
		for (let i = 1; i < 9; i++) {
			const x = width * (0.055 + (0.89 * i) / 9);
			out += el('path', {
				d: `M${num(x)} ${num(baseY - trunkH * 0.1)}L${num(x)} ${num(baseY + trunkH * 0.72)}`,
				fill: 'none',
				stroke: lightFill,
				'stroke-width': Math.max(0.8, unit * 0.003),
				opacity: 0.22
			});
		}
		// Tusuk penyangga tokoh dan gunungan ke gedebog.
		for (const x of [centerX - offset, centerX, centerX + offset]) {
			out += el('path', {
				d: `M${num(x)} ${num(baseY - figureH * 0.06)}L${num(x)} ${num(baseY + trunkH * 0.45)}`,
				fill: 'none',
				stroke: shadowFill,
				'stroke-width': Math.max(1, unit * 0.005),
				opacity: 0.85
			});
		}

		out += scene(1, 0, 1, true);
		return out;
	}
};

export default wayangKulit;
