import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 4 };
const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 5, step: 1, default: 3 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Teras candi berundak ala Borobudur: siluet piramida bertingkat yang tenang,
 * tangga di tengah, dan deret stupa lonceng berlubang belah ketupat di tiap
 * tingkat, ditutup satu stupa agung bercincin di puncak. Density menghitung
 * stupa per sisi tangga, jadi barisnya selalu simetris dan tengahnya lapang.
 */
const stupaTerraces: PatternModule = {
	id: 'stupa-terraces',
	name: 'Stupa Terraces',
	category: 'landscape',
	params: { layers: LAYERS, density: DENSITY, softness: SOFTNESS },
	// Tingkat dan stupa lebih sedikit di thumbnail supaya undak dan lubang
	// belah ketupatnya tetap terbaca kecil.
	thumbParams: { layers: 3, density: 2, softness: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const density = Math.round(Number(params.density));
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri candinya. Ciri yang
		// diundi bersifat global (rotasi warna, cakram, skala lonceng, lubang
		// yang menyala) supaya simetri candi tak pernah rusak oleh seed.
		const colorOffset = Math.floor(rng() * COLORS);
		const discShift = (rng() - 0.5) * 0.08;
		const discScale = lerp(0.9, 1.12, rng());
		const bellScale = lerp(0.94, 1.06, rng());
		const litHoles = Array.from({ length: 64 }, () => rng() < 0.22);

		const stone = colors[colorOffset % COLORS];
		const bellFill = colors[(colorOffset + 1) % COLORS];
		const accent = colors[(colorOffset + 2) % COLORS];
		const deep = colors[(colorOffset + 3) % COLORS];

		// Badan candi: lebar dasar dibatasi tinggi kanvas supaya di layar lebar
		// puncaknya tak menabrak tepi atas; di potret ia duduk tenang di bawah
		// dengan langit lapang untuk jam layar kunci.
		const baseW = Math.min(width * 0.94, height * 1.08);
		const cx = width / 2;
		const baseY = height * 0.95;
		const terraceH = baseW * lerp(0.34, 0.58, (layers - 2) / 4);
		const wallH = terraceH / layers;
		const topRatio = clamp(1 - 0.16 * (layers - 1), 0.34, 0.68);
		const ratioAt = (i: number) => lerp(1, topRatio, layers === 1 ? 0 : i / (layers - 1));
		const topY = baseY - terraceH;

		let out = el('rect', { width, height, fill: background });

		// Cakram matahari rendah di belakang puncak: satu bidang lembut saja,
		// siluet undak tetap yang memimpin.
		out += el('circle', {
			cx: cx + discShift * baseW,
			cy: topY - baseW * 0.06,
			r: baseW * 0.3 * discScale * lerp(0.92, 1.1, softness),
			fill: accent,
			opacity: 0.16
		});

		// Tanah depan selebar kanvas, kaki candi berpijak di atasnya.
		out += el('rect', { x: 0, y: baseY, width, height: height - baseY, fill: deep, opacity: 0.85 });

		// Dinding tiap tingkat: trapesium miring ke dalam, sudut atas membulat
		// mengikuti softness. Warna bergantian batu/gelap dengan opacity naik
		// ke bawah supaya undaknya terbaca pada palet apa pun.
		for (let i = 0; i < layers; i++) {
			const depth = layers === 1 ? 1 : i / (layers - 1); // 0 dasar, 1 puncak
			const wBottom = baseW * ratioAt(i);
			const wTop = wBottom * 0.965;
			const yBottom = baseY - i * wallH;
			const yTop = yBottom - wallH;
			const r = softness * wallH * 0.38;
			const d =
				`M${num(cx - wBottom / 2)} ${num(yBottom)}` +
				`L${num(cx - wTop / 2)} ${num(yTop + r)}` +
				`Q${num(cx - wTop / 2)} ${num(yTop)} ${num(cx - wTop / 2 + r)} ${num(yTop)}` +
				`L${num(cx + wTop / 2 - r)} ${num(yTop)}` +
				`Q${num(cx + wTop / 2)} ${num(yTop)} ${num(cx + wTop / 2)} ${num(yTop + r)}` +
				`L${num(cx + wBottom / 2)} ${num(yBottom)}Z`;
			out += el('path', {
				d,
				fill: i % 2 === 0 ? stone : deep,
				'fill-opacity': lerp(0.95, 0.62, depth)
			});
			// Lis tipis di tepi platform menegaskan garis undaknya.
			out += el('rect', {
				x: cx - wTop / 2,
				y: yTop,
				width: wTop,
				height: Math.max(1.5, baseW * 0.006),
				fill: accent,
				opacity: 0.45
			});
		}

		// Alas kaki melebar di dasar, lalu tangga tengah memotong muka undak
		// dari platform puncak turun ke tanah: bidang terang menyempit ke atas
		// dengan garis anak tangga, celah yang ditinggalkan deret stupa.
		const footH = wallH * 0.32;
		out += el('rect', {
			x: cx - baseW * 0.515,
			y: baseY - footH,
			width: baseW * 1.03,
			height: footH,
			fill: deep,
			opacity: 0.95
		});
		const stairHalfBottom = baseW * 0.058;
		const stairHalfTop = baseW * 0.03;
		const stair =
			`M${num(cx - stairHalfBottom)} ${num(baseY)}` +
			`L${num(cx - stairHalfTop)} ${num(topY)}` +
			`L${num(cx + stairHalfTop)} ${num(topY)}` +
			`L${num(cx + stairHalfBottom)} ${num(baseY)}Z`;
		out += el('path', { d: stair, fill: background, opacity: 0.3 });
		const stepCount = layers * 3;
		for (let s = 1; s < stepCount; s++) {
			const t = s / stepCount;
			const y = lerp(baseY, topY, t);
			const half = lerp(stairHalfBottom, stairHalfTop, t);
			out += el('rect', {
				x: cx - half,
				y,
				width: half * 2,
				height: Math.max(1, baseW * 0.0035),
				fill: background,
				opacity: 0.55
			});
		}
		// Tiga anak tangga melebar di kaki, turun ke tanah depan.
		for (let s = 0; s < 3; s++) {
			const stepW = baseW * (0.17 + s * 0.07);
			out += el('rect', {
				x: cx - stepW / 2,
				y: baseY + (height - baseY) * (s / 3),
				width: stepW,
				height: Math.max(1.5, (height - baseY) / 3),
				fill: stone,
				opacity: 0.8 - s * 0.22
			});
		}

		// Satu stupa lonceng: alas trapesium, badan lonceng yang bahunya
		// membulat mengikuti softness (runcing kerucut di 0, kubah penuh di 1),
		// kenop atau cincin puncak, dan lubang belah ketupat berwarna latar
		// seolah tembus ke langit; sebagian menyala aksen menurut seed.
		let bellIndex = 0;
		const diamond = (dx: number, dy: number, rx: number, lit: boolean) => {
			const ry = rx * lerp(1.55, 1.15, softness);
			const d =
				`M${num(dx)} ${num(dy - ry)}L${num(dx + rx)} ${num(dy)}` +
				`L${num(dx)} ${num(dy + ry)}L${num(dx - rx)} ${num(dy)}Z`;
			out += el('path', { d, fill: lit ? accent : background, opacity: lit ? 0.95 : 1 });
		};
		const bell = (bx: number, by: number, bw: number, bh: number, grand: boolean) => {
			const lit = litHoles[bellIndex++ % litHoles.length];
			// Alas
			const plinthH = bh * 0.13;
			const plinth =
				`M${num(bx - bw * 0.56)} ${num(by)}L${num(bx - bw * 0.48)} ${num(by - plinthH)}` +
				`L${num(bx + bw * 0.48)} ${num(by - plinthH)}L${num(bx + bw * 0.56)} ${num(by)}Z`;
			out += el('path', { d: plinth, fill: deep });
			// Badan lonceng
			const bodyBase = by - plinthH * 0.85;
			const bodyH = bh * (grand ? 0.72 : 0.76);
			const bodyTop = bodyBase - bodyH;
			const hw = bw / 2;
			const bulge = lerp(0.97, 1.07, softness);
			const shoulder = lerp(0.4, 0.8, softness);
			const body =
				`M${num(bx - hw)} ${num(bodyBase)}` +
				`C${num(bx - hw * bulge)} ${num(bodyBase - bodyH * 0.38)} ` +
				`${num(bx - hw * shoulder)} ${num(bodyBase - bodyH * 0.84)} ${num(bx)} ${num(bodyTop)}` +
				`C${num(bx + hw * shoulder)} ${num(bodyBase - bodyH * 0.84)} ` +
				`${num(bx + hw * bulge)} ${num(bodyBase - bodyH * 0.38)} ${num(bx + hw)} ${num(bodyBase)}Z`;
			out += el('path', {
				d: body,
				fill: bellFill,
				stroke: background,
				'stroke-width': Math.max(0.75, unit * 0.0035),
				'stroke-opacity': 0.35
			});
			// Lubang belah ketupat: satu besar di perut, dua kecil mengapitnya
			// mengikuti lengkung badan; stupa agung dua baris melengkung.
			if (grand) {
				for (let k = -2; k <= 2; k++) {
					diamond(
						bx + k * bw * 0.19,
						bodyBase - bodyH * (0.34 + (2 - Math.abs(k)) * 0.045),
						bw * 0.062,
						k === 0 && lit
					);
				}
				for (let k = -1; k <= 1; k++) {
					diamond(bx + k * bw * 0.17, bodyBase - bodyH * 0.62, bw * 0.05, false);
				}
			} else {
				diamond(bx, bodyBase - bodyH * 0.4, bw * 0.13, lit);
				if (bw > unit * 0.045) {
					diamond(bx - bw * 0.3, bodyBase - bodyH * 0.33, bw * 0.075, false);
					diamond(bx + bw * 0.3, bodyBase - bodyH * 0.33, bw * 0.075, false);
				}
			}
			// Puncak: stupa deret berkenop kecil, stupa agung bertiang bercincin.
			if (grand) {
				const spireH = bh * 0.24;
				const poleW = Math.max(1.5, bw * 0.035);
				out += el('rect', {
					x: bx - poleW / 2,
					y: bodyTop - spireH,
					width: poleW,
					height: spireH,
					fill: deep
				});
				for (let ring = 0; ring < 3; ring++) {
					out += el('ellipse', {
						cx: bx,
						cy: bodyTop - spireH * (0.3 + ring * 0.24),
						rx: bw * (0.17 - ring * 0.04),
						ry: Math.max(1, bh * 0.016),
						fill: deep
					});
				}
				out += el('circle', {
					cx: bx,
					cy: bodyTop - spireH * 1.02,
					r: Math.max(1.5, bw * 0.045),
					fill: accent
				});
			} else {
				const stemW = Math.max(1.2, bw * 0.05);
				out += el('rect', {
					x: bx - stemW / 2,
					y: bodyTop - bh * 0.07,
					width: stemW,
					height: bh * 0.08,
					fill: deep
				});
				out += el('circle', {
					cx: bx,
					cy: bodyTop - bh * 0.09,
					r: Math.max(1.2, bw * 0.07),
					fill: accent
				});
			}
		};

		// Deret stupa tiap tingkat, dari dasar ke puncak: jumlah per sisi
		// menyusut mengikuti lebar platform, tersebar di zona antara tangga
		// dan tepi platform. Tingkat teratas mengapit stupa agung di tengah.
		for (let i = 0; i < layers; i++) {
			const platformW = baseW * ratioAt(i) * 0.965;
			const platformY = baseY - (i + 1) * wallH;
			const isTop = i === layers - 1;
			const grandW = Math.min(platformW * 0.36, baseW * 0.2);
			const gapHalf = isTop
				? grandW / 2 + baseW * 0.02
				: lerp(stairHalfBottom, stairHalfTop, i / layers) + baseW * 0.015;
			const zoneInner = gapHalf;
			const zoneOuter = platformW / 2 - baseW * 0.012;
			const zoneW = Math.max(0, zoneOuter - zoneInner);
			const perSide = clamp(Math.round(density * ratioAt(i) ** 1.6), 1, density);
			const slot = zoneW / perSide;
			const bw = Math.min(slot * 0.78, baseW * 0.115) * bellScale;
			const bh = Math.min(wallH * 1.02, bw * 1.28);
			for (const side of [-1, 1]) {
				for (let k = 0; k < perSide; k++) {
					const bx = cx + side * (zoneInner + slot * (k + 0.5));
					bell(bx, platformY, bw, bh, false);
				}
			}
			if (isTop) {
				bell(cx, platformY, grandW, grandW * 1.32, true);
			}
		}

		return out;
	}
};

export default stupaTerraces;
