import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.35, max: 0.85, step: 0.05, default: 0.62 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Siluet pagoda bertingkat: tiap lantai beratap lebar yang ujungnya melengkung
 * ke atas, menyempit ke puncak berornamen cincin. Pagoda kecil yang jauh, bukit,
 * pinus, dan pita-pita kabut berlapis memberi kedalaman; jendela sebagian menyala.
 */
const pagoda: PatternModule = {
	id: 'pagoda',
	name: 'Pagoda',
	category: 'landscape',
	params: { layers: LAYERS, height: HEIGHT, softness: SOFTNESS },
	// Lebih tinggi dan kabut lebih tipis di thumbnail supaya tingkatannya terbaca.
	thumbParams: { layers: 5, height: 0.74, softness: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri pagodanya.
		const colorOffset = Math.floor(rng() * COLORS);
		const centerX = width * (0.5 + (rng() - 0.5) * 0.07);
		const farSide = rng() < 0.5 ? -1 : 1;
		const moonY = height * lerp(0.13, 0.24, rng());
		const mistPhases = Array.from({ length: 6 }, () => rng() * Math.PI * 2);
		const hillPhases = Array.from({ length: 3 }, () => rng() * Math.PI * 2);
		const litWindows = Array.from({ length: LAYERS.max }, () =>
			Array.from({ length: 3 }, () => rng() < 0.72)
		);
		const birds = Array.from({ length: 3 }, () => ({
			x: lerp(0.14, 0.86, rng()),
			y: lerp(0.1, 0.3, rng()),
			s: lerp(0.7, 1.25, rng())
		}));
		const pines = Array.from({ length: 4 }, (_, i) => ({
			x: [0.07, 0.16, 0.85, 0.94][i] + (rng() - 0.5) * 0.03,
			h: lerp(0.1, 0.19, rng())
		}));

		const farFill = colors[colorOffset % COLORS];
		const hillFill = colors[(colorOffset + 1) % COLORS];
		const bodyFill = colors[(colorOffset + 2) % COLORS];
		const roofFill = colors[(colorOffset + 3) % COLORS];
		const lightFill = colors[(colorOffset + 4) % COLORS];

		let out = el('rect', { width, height, fill: background });

		// Bulan di sisi berlawanan pagoda jauh, halo melebar mengikuti softness.
		const moonX = width * (farSide < 0 ? 0.8 : 0.2);
		const moonR = unit * 0.065;
		out += el('circle', {
			cx: moonX,
			cy: moonY,
			r: moonR * (1.5 + softness * 1.3),
			fill: lightFill,
			opacity: 0.1 + softness * 0.12
		});
		out += el('circle', { cx: moonX, cy: moonY, r: moonR, fill: lightFill, opacity: 0.85 });

		// Burung jauh: dua lengkung kecil per ekor.
		for (const bird of birds) {
			const bx = width * bird.x;
			const by = height * bird.y;
			const bw = unit * 0.022 * bird.s;
			const bh = bw * 0.45;
			const d =
				`M${num(bx - bw)} ${num(by)}Q${num(bx - bw / 2)} ${num(by - bh)} ${num(bx)} ${num(by)}` +
				`Q${num(bx + bw / 2)} ${num(by - bh)} ${num(bx + bw)} ${num(by)}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: roofFill,
				'stroke-width': Math.max(1, unit * 0.003),
				'stroke-linecap': 'round',
				opacity: 0.55
			});
		}

		// Pita kabut: bidang bergelombang selebar kanvas berwarna latar. Tiga
		// lapis menumpuk dengan ketebalan membesar dan opacity mengecil memberi
		// tepi lembut tanpa filter; softness mengatur ketebalan dan kepekatannya.
		const mist = (y: number, thickness: number, opacity: number, phase: number) => {
			const thick = thickness * lerp(0.55, 1.5, softness);
			const peak = opacity * lerp(0.3, 1.15, softness);
			for (let layer = 2; layer >= 0; layer--) {
				const grow = 1 + layer * 0.55;
				const alpha = layer === 0 ? peak : (peak * 0.45) / layer;
				const samples = 12;
				let d = '';
				for (let s = 0; s <= samples; s++) {
					const u = s / samples;
					const x = u * width;
					const yy = y - (thick * grow) / 2 + Math.sin(phase + u * Math.PI * 3) * thick * 0.16;
					d += `${s ? 'L' : 'M'}${num(x)} ${num(yy)}`;
				}
				for (let s = samples; s >= 0; s--) {
					const u = s / samples;
					const x = u * width;
					const yy =
						y + (thick * grow) / 2 + Math.sin(phase + 1.7 + u * Math.PI * 2.4) * thick * 0.16;
					d += `L${num(x)} ${num(yy)}`;
				}
				out += el('path', { d: `${d}Z`, fill: background, opacity: alpha });
			}
		};

		// Bukit jauh dan tanah depan: punggungan bergelombang menutup dasar kanvas.
		const ridge = (baseY: number, amp: number, phase: number, fill: string, opacity: number) => {
			const samples = 16;
			let d = `M0 ${num(height)}`;
			for (let s = 0; s <= samples; s++) {
				const u = s / samples;
				const y =
					baseY +
					Math.sin(phase + u * Math.PI * 2.2) * amp +
					Math.sin(phase * 2 + u * Math.PI * 5) * amp * 0.35;
				d += `L${num(u * width)} ${num(y)}`;
			}
			out += el('path', { d: `${d}L${num(width)} ${num(height)}Z`, fill, opacity });
		};
		ridge(height * 0.84, height * 0.022, hillPhases[0], farFill, 0.45);

		// Satu pagoda: badan trapesium dan atap melengkung ke atas per lantai,
		// menyempit ke atas, ditutup tiang bercincin. Versi jauh tanpa detail.
		const drawPagoda = (
			cx: number,
			baseY: number,
			totalH: number,
			floors: number,
			body: string,
			roof: string,
			opacity: number,
			detailed: boolean
		) => {
			const spireH = totalH * 0.09;
			const floorH = (totalH - spireH) / floors;
			const baseRoofW = Math.min(width * 0.66, totalH * 0.72);
			const baseBodyW = baseRoofW / 1.55;
			for (let i = 0; i < floors; i++) {
				const t = floors === 1 ? 0 : i / (floors - 1);
				const shrink = lerp(1, 0.4, t ** 0.85);
				const bodyW = baseBodyW * shrink;
				const roofW = baseRoofW * lerp(1, 0.42, t ** 0.85);
				const floorBaseY = baseY - i * floorH;
				const bodyH = floorH * 0.6;
				const bodyTopY = floorBaseY - bodyH;
				const roofH = floorH * 0.4;
				const apexY = floorBaseY - floorH;
				const eaveY = bodyTopY + roofH * 0.18;
				const lift = roofH * lerp(0.2, 0.6, softness);
				const ridgeW = bodyW * 0.52;

				// Badan trapesium, sedikit menyempit ke atas.
				const topW = bodyW * 0.92;
				const bodyPath =
					`M${num(cx - bodyW / 2)} ${num(floorBaseY)}L${num(cx - topW / 2)} ${num(bodyTopY)}` +
					`L${num(cx + topW / 2)} ${num(bodyTopY)}L${num(cx + bodyW / 2)} ${num(floorBaseY)}Z`;
				out += el('path', { d: bodyPath, fill: body, 'fill-opacity': opacity });

				if (detailed) {
					// Pilar tepi dan papan balkon di kaki tiap lantai.
					const pillarW = Math.max(1.2, bodyW * 0.045);
					for (const side of [-1, 1]) {
						out += el('rect', {
							x: cx + side * (bodyW / 2 - pillarW / 2) - pillarW / 2,
							y: bodyTopY,
							width: pillarW,
							height: bodyH,
							fill: roof,
							'fill-opacity': opacity
						});
					}
					const slabH = Math.max(1.5, floorH * 0.045);
					out += el('rect', {
						x: cx - bodyW * 0.58,
						y: floorBaseY - slabH,
						width: bodyW * 1.16,
						height: slabH,
						fill: roof,
						'fill-opacity': opacity
					});

					// Pintu melengkung di lantai dasar, jendela melengkung di atasnya.
					const arch = (
						ax: number,
						ay: number,
						aw: number,
						ah: number,
						fill: string,
						alpha: number
					) => {
						const d =
							`M${num(ax)} ${num(ay + ah)}L${num(ax)} ${num(ay + aw / 2)}` +
							`Q${num(ax)} ${num(ay)} ${num(ax + aw / 2)} ${num(ay)}` +
							`Q${num(ax + aw)} ${num(ay)} ${num(ax + aw)} ${num(ay + aw / 2)}` +
							`L${num(ax + aw)} ${num(ay + ah)}Z`;
						out += el('path', { d, fill, 'fill-opacity': alpha });
					};
					if (i === 0) {
						const doorW = bodyW * 0.2;
						const doorH = bodyH * 0.7;
						arch(cx - doorW / 2, floorBaseY - doorH, doorW, doorH, lightFill, 0.9);
					} else {
						const count = bodyW > unit * 0.15 ? 3 : 1;
						const winW = bodyW * 0.13;
						const winH = bodyH * 0.44;
						for (let wIndex = 0; wIndex < count; wIndex++) {
							const slot = count === 1 ? 0 : wIndex - 1;
							const lit = litWindows[i][wIndex + (count === 1 ? 1 : 0)];
							arch(
								cx + slot * bodyW * 0.3 - winW / 2,
								bodyTopY + bodyH * 0.26,
								winW,
								winH,
								lit ? lightFill : roof,
								lit ? 0.92 : 0.55
							);
						}
					}
				}

				// Atap: lereng cekung dari ujung yang terangkat ke bubungan rata,
				// sisi bawah melengkung turun di tengah memberi ketebalan.
				const roofPath =
					`M${num(cx - roofW / 2)} ${num(eaveY - lift)}` +
					`Q${num(cx - roofW * 0.3)} ${num(eaveY - roofH * 0.04)} ${num(cx - ridgeW / 2)} ${num(apexY + roofH * 0.1)}` +
					`L${num(cx + ridgeW / 2)} ${num(apexY + roofH * 0.1)}` +
					`Q${num(cx + roofW * 0.3)} ${num(eaveY - roofH * 0.04)} ${num(cx + roofW / 2)} ${num(eaveY - lift)}` +
					`Q${num(cx)} ${num(eaveY + roofH * 0.3)} ${num(cx - roofW / 2)} ${num(eaveY - lift)}Z`;
				out += el('path', { d: roofPath, fill: roof, 'fill-opacity': opacity });
				if (detailed) {
					for (const side of [-1, 1]) {
						out += el('circle', {
							cx: cx + (side * roofW) / 2,
							cy: eaveY - lift,
							r: Math.max(1.2, roofW * 0.013),
							fill: lightFill,
							'fill-opacity': opacity
						});
					}
				}
			}

			// Tiang puncak bercincin dengan permata kecil di ujungnya.
			const topY = baseY - (totalH - spireH);
			const poleW = Math.max(1.5, unit * 0.005);
			out += el('rect', {
				x: cx - poleW / 2,
				y: topY - spireH,
				width: poleW,
				height: spireH,
				fill: roof,
				'fill-opacity': opacity
			});
			for (let ring = 0; ring < 3; ring++) {
				out += el('ellipse', {
					cx,
					cy: topY - spireH * (0.28 + ring * 0.24),
					rx: spireH * (0.3 - ring * 0.07),
					ry: Math.max(1, spireH * 0.045),
					fill: roof,
					'fill-opacity': opacity
				});
			}
			out += el('circle', {
				cx,
				cy: topY - spireH * 0.98,
				r: Math.max(1.5, spireH * 0.09),
				fill: detailed ? lightFill : roof,
				'fill-opacity': opacity
			});
		};

		// Pagoda jauh yang samar, lalu kabut menutup kakinya.
		drawPagoda(
			width * (farSide < 0 ? 0.17 : 0.83),
			height * 0.86,
			height * 0.3,
			Math.max(3, layers - 2),
			farFill,
			farFill,
			0.4,
			false
		);
		mist(height * 0.8, height * 0.05, 0.5, mistPhases[0]);

		// Pinus siluet di tepi-tepi, di belakang pagoda utama.
		for (const pine of pines) {
			const px = width * pine.x;
			const ph = height * pine.h;
			const baseY = height * 0.93;
			out += el('rect', {
				x: px - unit * 0.004,
				y: baseY - ph * 0.3,
				width: unit * 0.008,
				height: ph * 0.3,
				fill: roofFill,
				opacity: 0.8
			});
			for (let tier = 0; tier < 3; tier++) {
				const tw = ph * lerp(0.52, 0.24, tier / 2);
				const ty = baseY - ph * (0.22 + tier * 0.26);
				const d =
					`M${num(px - tw / 2)} ${num(ty)}Q${num(px)} ${num(ty - ph * 0.3)} ${num(px + tw / 2)} ${num(ty)}` +
					`Q${num(px)} ${num(ty + ph * 0.07)} ${num(px - tw / 2)} ${num(ty)}Z`;
				out += el('path', { d, fill: hillFill, opacity: 0.85 });
			}
		}

		// Tanah depan, lalu pagoda utama berdiri di atasnya.
		ridge(height * 0.92, height * 0.016, hillPhases[1], hillFill, 0.95);
		const totalH = height * Number(params.height);
		const baseY = height * 0.9;
		drawPagoda(centerX, baseY, totalH, layers, bodyFill, roofFill, 1, true);

		// Alas dan anak tangga di kaki pagoda utama.
		const platformW = Math.min(width * 0.66, totalH * 0.72) * 0.92;
		const platformH = Math.max(2, totalH * 0.022);
		out += el('rect', {
			x: centerX - platformW / 2,
			y: baseY,
			width: platformW,
			height: platformH,
			fill: roofFill
		});
		for (let step = 0; step < 2; step++) {
			const stepW = platformW * (0.34 + step * 0.14);
			out += el('rect', {
				x: centerX - stepW / 2,
				y: baseY + platformH * (1 + step),
				width: stepW,
				height: platformH,
				fill: roofFill,
				opacity: 0.85 - step * 0.2
			});
		}

		// Kabut berlapis melintasi badan pagoda: makin ke bawah makin pekat,
		// lantai atas tetap jernih supaya siluet puncaknya terbaca.
		mist(baseY - totalH * 0.52, height * 0.035, 0.26, mistPhases[1]);
		mist(baseY - totalH * 0.3, height * 0.045, 0.36, mistPhases[2]);
		mist(baseY - totalH * 0.1, height * 0.055, 0.46, mistPhases[3]);
		mist(height * 0.95, height * 0.04, 0.4, mistPhases[4]);

		return out;
	}
};

export default pagoda;
