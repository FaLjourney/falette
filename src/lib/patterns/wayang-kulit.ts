import { hashSeed } from '../engine/prng';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.25, step: 0.05, default: 0.92 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Ekstensi mendatar nyata satu tokoh dalam satuan tingginya, dari sumbu badan. */
const BACK_EXT = 0.19; // ujung sampur
const FRONT_EXT = 0.185; // ujung jari tangan depan
/** Salinan bayangan lunak membesar sampai 4% dari susunan utama. */
const SHADOW_GROW = 1.04;

/** Kecerahan relatif kasar dari `#rrggbb`, untuk memilah peran warna palet apa pun. */
const luminance = (hex: string) => {
	const n = parseInt(hex.slice(1), 16);
	return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/**
 * Pertunjukan wayang kulit di kelir: gunungan tinggi di tengah, tokoh utama
 * dan pendampingnya berprofil ramping menghadap gunungan — gelung menjulang
 * menyapu ke belakang, hidung lurus ramping, keris terselip di pinggang
 * belakang, sampur melambai — dengan ukiran tembus cahaya di dalam siluet.
 * Di kanvas tinggi tokoh utama dibuat lebih besar dari pendampingnya supaya
 * susunan mengisi layar, dan semua batas dihitung dari ekstensi nyata tokoh
 * (ujung sampur dan jari, termasuk salinan bayangan lunak) sehingga tak ada
 * yang terpotong tepi. Varian gelap adalah bayangan sungguhan: siluet segelap
 * latar di depan kelir yang menyala hangat, bukan tokoh berwarna neon.
 */
const wayangKulit: PatternModule = {
	id: 'wayang-kulit',
	name: 'Wayang Kulit',
	category: 'landscape',
	params: { size: SIZE, spread: SPREAD, softness: SOFTNESS },
	// Tokoh sedikit lebih besar dan bayangan lebih tegas supaya profil serta
	// gunungan tetap terbaca di thumbnail pemilih.
	thumbParams: { size: 1.05, spread: 0.5, softness: 0.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		const aspect = width / height;

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak ciri pertunjukannya. Ciri
		// yang diundi terasa: sisi dan besar tokoh utama, pose lengan, bentuk
		// gelung, panjang hidung dan sampur, sudut keris, condong api
		// gunungan, asimetri pohon hayat, serta hiasan gantung di kelir.
		const mainOnLeft = rng() < 0.5;
		const ratioJitter = (rng() - 0.5) * 0.09;
		const pose = [Math.floor(rng() * 3), Math.floor(rng() * 3)];
		const gelung = [rng() < 0.55, rng() < 0.55];
		const nose = [rng(), rng()];
		const sampurLen = [rng(), rng()];
		const sampurWave = [(rng() - 0.5) * 0.07, (rng() - 0.5) * 0.07];
		const kerisTilt = [(rng() - 0.5) * 0.07, (rng() - 0.5) * 0.07];
		const lampJitter = (rng() - 0.5) * 0.09;
		const flamePhase = rng() * Math.PI * 2;
		const treeAsym = (rng() - 0.5) * 0.5;
		const ornamentStyle = Math.floor(rng() * 2);
		const ornamentLen = [0.1 + rng() * 0.11, 0.1 + rng() * 0.11];
		const kelirDots = Array.from({ length: 14 }, () => [rng(), rng(), rng()]);
		const carveJitter = Array.from({ length: 24 }, () => rng() - 0.5);

		// Peran warna dari kecerahan. Terang: siluet warna tergelap, ukiran
		// terterang. Gelap: warna palet semuanya lebih terang dari latar,
		// jadi siluet memakai warna latar sendiri di depan kelir menyala dan
		// ukiran menjadi cahaya hangat yang menembus lubang kulit.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const dark = luminance(background) < 0.35;
		const silhouette = dark ? background : sorted[0];
		const gununganFill = dark ? sorted[0] : sorted[1];
		const gununganOpacity = dark ? 0.42 : 0.96;
		const accent = sorted[2];
		const carveFill = dark ? sorted[3] : sorted[4];
		const shadowFill = dark ? background : sorted[2];
		const frameStroke = dark ? sorted[2] : sorted[0];

		// Tata letak. baseY garis kaki di atas gedebog; availH ruang tegak
		// dari garis itu sampai margin atas.
		const marginX = Math.max(14, width * 0.04);
		const topY = height * 0.045;
		const baseY = height * 0.925;
		const availH = baseY - topY;
		const centerX = width / 2;
		// Cadangan tepi untuk salinan bayangan: membesar SHADOW_GROW dan
		// bergeser sejauh blur menjauhi lampu.
		const blur = softness * unit * 0.012;
		const blurReserve = unit * 0.012;
		const backEff = BACK_EXT * SHADOW_GROW;
		const frontEff = FRONT_EXT * SHADOW_GROW;
		// Tangan depan boleh melintasi sumbu tengah sejauh ini di depan
		// gunungan, tak sampai menyentuh tokoh lawan.
		const cross = width * 0.09;

		// Tinggi tokoh utama: keinginan dari ruang tegak dan size, dibatasi
		// lebar kanvas supaya ujung sampur dan jari (dengan bayangannya)
		// tetap di dalam. Pendamping lebih kecil, terutama di kanvas tinggi.
		const heightCap = (width / 2 - marginX - blurReserve + cross) / (frontEff + backEff);
		const figureH = Math.min(
			availH * 0.9,
			availH * (aspect < 0.75 ? 0.74 : 0.88) * (size / 0.92),
			heightCap * 0.985
		);
		const secondRatio = clamp(
			(aspect < 0.6 ? 0.78 : aspect < 1 ? 0.88 : 0.95) + ratioJitter,
			0.7,
			1
		);
		const heights = mainOnLeft
			? [figureH, figureH * secondRatio]
			: [figureH * secondRatio, figureH];
		// Jarak tiap tokoh dari sumbu tengah mengikuti spread, dijepit ke
		// rentang yang aman untuk tingginya masing-masing.
		const offsets = heights.map((h) => {
			const lo = Math.max(width * 0.09, frontEff * h - cross);
			const hi = width / 2 - marginX - blurReserve - backEff * h;
			return clamp(width * lerp(0.13, 0.3, spread), lo, Math.max(lo, hi));
		});

		// Gunungan menjulang hampir setinggi ruang tegak — inilah yang
		// mengisi kanvas ponsel tinggi — lebarnya dibatasi tepi kanvas
		// termasuk gerigi api dan bayangannya.
		const gununganH = Math.min(
			availH / SHADOW_GROW,
			Math.max(figureH * 1.12, availH * 0.96 * (size / 0.92))
		);
		const gununganW = Math.min(
			gununganH * 0.56 * (0.9 + 0.1 * (size / 0.92)),
			width * 0.62,
			(width - 2 * marginX - 2 * blurReserve) / (1.05 * SHADOW_GROW)
		);

		let out = el('rect', { width, height, fill: background });

		// Kelir: gradasi hangat vertikal, terang di tengah layar tempat lampu
		// blencong menyorot, meredup ke atas dan ke bawah.
		const stops = dark
			? el('stop', { offset: '0%', 'stop-color': sorted[0], 'stop-opacity': 0.3 }) +
				el('stop', { offset: '36%', 'stop-color': sorted[2], 'stop-opacity': 0.52 }) +
				el('stop', { offset: '66%', 'stop-color': sorted[3], 'stop-opacity': 0.58 }) +
				el('stop', { offset: '100%', 'stop-color': sorted[1], 'stop-opacity': 0.42 })
			: el('stop', { offset: '0%', 'stop-color': background, 'stop-opacity': 0.2 }) +
				el('stop', { offset: '36%', 'stop-color': sorted[4], 'stop-opacity': 0.45 }) +
				el('stop', { offset: '66%', 'stop-color': sorted[3], 'stop-opacity': 0.5 }) +
				el('stop', { offset: '100%', 'stop-color': sorted[2], 'stop-opacity': 0.4 });
		const gradAttrs = { x1: 0, y1: 0, x2: 0, y2: height, gradientUnits: 'userSpaceOnUse' };
		const gradId = `wk${hashSeed(el('linearGradient', gradAttrs, stops)).toString(36)}`;
		out += el('defs', {}, el('linearGradient', { id: gradId, ...gradAttrs }, stops));
		out += el('rect', { width, height, fill: `url(#${gradId})` });

		// Sorot lampu di belakang gunungan: elips berlapis yang melebar dan
		// menipis mengikuti softness, dijepit tetap di dalam kanvas.
		const lampX = centerX + width * lampJitter;
		const lampY = baseY - gununganH * 0.52;
		for (let layer = 3; layer >= 1; layer--) {
			out += el('ellipse', {
				cx: lampX,
				cy: lampY,
				rx: Math.min(
					gununganH * (0.3 + layer * 0.15 * (0.45 + softness)),
					lampX - 4,
					width - lampX - 4
				),
				ry: Math.min(
					gununganH * (0.38 + layer * 0.17 * (0.45 + softness)),
					lampY - 4,
					height - lampY - 4
				),
				fill: dark ? sorted[3] : sorted[4],
				opacity: (0.15 - layer * 0.032) * (0.5 + softness * 0.8)
			});
		}

		// Bintik cahaya samar di kelir bagian atas dan hiasan gantung di dua
		// sudut atas, mengisi ruang kosong di kanvas tinggi.
		for (const [dx, dy, dr] of kelirDots) {
			out += el('circle', {
				cx: marginX + dx * (width - 2 * marginX),
				cy: topY + dy * height * 0.38,
				r: Math.max(0.8, unit * (0.002 + dr * 0.003)),
				fill: carveFill,
				'fill-opacity': 0.3
			});
		}
		if (aspect < 1.15) {
			for (const side of [-1, 1]) {
				const hx = centerX + side * (width / 2 - marginX - unit * 0.045);
				const len = height * ornamentLen[side < 0 ? 0 : 1];
				const beads = 5;
				out += el('path', {
					d: `M${num(hx)} ${num(topY * 0.55)}L${num(hx)} ${num(topY * 0.55 + len)}`,
					fill: 'none',
					stroke: frameStroke,
					'stroke-width': Math.max(0.8, unit * 0.0025),
					opacity: 0.45
				});
				for (let i = 1; i <= beads; i++) {
					const by = topY * 0.55 + (len * i) / (beads + 0.5);
					const br = unit * (0.006 + (i / beads) * 0.006);
					out +=
						ornamentStyle === 0
							? el('circle', { cx: hx, cy: by, r: br, fill: accent, 'fill-opacity': 0.75 })
							: el('path', {
									d:
										`M${num(hx)} ${num(by - br * 1.5)}L${num(hx + br)} ${num(by)}` +
										`L${num(hx)} ${num(by + br * 1.5)}L${num(hx - br)} ${num(by)}Z`,
									fill: accent,
									'fill-opacity': 0.75
								});
				}
				// Bandul tetes di ujung untaian.
				const py = topY * 0.55 + len;
				const pw = unit * 0.016;
				out += el('path', {
					d:
						`M${num(hx)} ${num(py)}Q${num(hx + pw)} ${num(py + pw * 1.5)} ${num(hx)} ` +
						`${num(py + pw * 2.6)}Q${num(hx - pw)} ${num(py + pw * 1.5)} ${num(hx)} ${num(py)}Z`,
					fill: accent,
					'fill-opacity': 0.85
				});
			}
		}

		// Bingkai kelir ganda yang samar di tepi layar.
		for (const [inset, opacity] of [
			[0.028, 0.3],
			[0.045, 0.16]
		] as const) {
			out += el('rect', {
				x: unit * inset,
				y: unit * inset,
				width: width - unit * inset * 2,
				height: height - unit * inset * 2,
				fill: 'none',
				stroke: frameStroke,
				'stroke-width': Math.max(1, unit * 0.0035),
				opacity
			});
		}

		// Satu tokoh wayang berprofil menghadap `dir` (+1 kanan, -1 kiri).
		// Koordinat lokal: u mendatar searah hadap, v tegak dari kaki (0) ke
		// ujung gelung (1), keduanya dalam satuan tinggi tokoh.
		const figure = (
			cx: number,
			dir: number,
			h: number,
			index: number,
			fill: string,
			opacity: number,
			detailed: boolean
		) => {
			const X = (u: number) => cx + dir * u * h;
			const Y = (v: number) => baseY - v * h;
			const P = (u: number, v: number) => `${num(X(u))} ${num(Y(v))}`;
			const noseTip = 0.084 + nose[index] * 0.013;
			const sampurTip = -(0.158 + sampurLen[index] * 0.03);
			const wave = sampurWave[index];
			const tilt = kerisTilt[index];
			let s = '';

			// Sampur digambar lebih dulu supaya keris terbaca di atasnya.
			s += el('path', {
				d:
					`M${P(-0.018, 0.558)}Q${P(-0.1, 0.548 + wave)} ${P(sampurTip, 0.452 + wave)}` +
					`Q${P(sampurTip - 0.006, 0.404 + wave)} ${P(sampurTip + 0.03, 0.396 + wave)}` +
					`Q${P(-0.1, 0.452 + wave)} ${P(-0.034, 0.478)}Z`,
				fill: detailed && !dark ? gununganFill : fill,
				'fill-opacity': opacity * 0.95
			});

			// Keris di pinggang belakang: warangka (sarung) miring turun ke
			// belakang mengikuti kain, ukiran (gagang) melengkung menjulang
			// di atas sabuk. Digambar sebelum badan, jadi pangkalnya tertutup
			// siluet dan ujungnya yang terbaca.
			s += el('path', {
				d:
					`M${P(-0.038, 0.552)}Q${P(-0.112, 0.466 + tilt)} ${P(-0.166, 0.362 + tilt)}` +
					`Q${P(-0.12, 0.444 + tilt)} ${P(-0.062, 0.528)}Z`,
				fill,
				'fill-opacity': opacity
			});
			s += el('path', {
				d:
					`M${P(-0.042, 0.548)}Q${P(-0.096, 0.586 + tilt)} ${P(-0.1, 0.636 + tilt)}` +
					`Q${P(-0.066, 0.606 + tilt)} ${P(-0.032, 0.566)}Z`,
				fill,
				'fill-opacity': opacity
			});
			s += el('circle', {
				cx: X(-0.1),
				cy: Y(0.642 + tilt),
				r: h * 0.016,
				fill,
				'fill-opacity': opacity
			});

			// Badan satu siluet: gelung sempit menjulang menyapu ke belakang
			// (atau sanggul berapi pada sebagian seed), wajah berprofil dengan
			// hidung lurus ramping dan dagu runcing, leher panjang, pinggang
			// sangat ramping, kain dodot panjang berwiru runcing di depan dan
			// menyeret di belakang.
			const gelungBack = gelung[index]
				? `Q${P(-0.048, 0.83)} ${P(-0.046, 0.87)}Q${P(-0.09, 0.9)} ${P(-0.098, 0.955)}` +
					`Q${P(-0.09, 0.995)} ${P(-0.056, 1)}Q${P(-0.028, 0.976)} ${P(-0.004, 0.94)}` +
					`Q${P(0.02, 0.918)} ${P(0.04, 0.905)}`
				: `Q${P(-0.048, 0.83)} ${P(-0.046, 0.87)}Q${P(-0.084, 0.896)} ${P(-0.08, 0.94)}` +
					`Q${P(-0.07, 0.982)} ${P(-0.036, 0.986)}Q${P(0.002, 0.98)} ${P(0.016, 0.948)}` +
					`Q${P(0.03, 0.922)} ${P(0.04, 0.905)}`;
			const body =
				`M${P(0.04, 0.905)}L${P(0.05, 0.888)}L${P(noseTip, 0.855)}L${P(0.056, 0.84)}` +
				`L${P(0.064, 0.832)}L${P(0.072, 0.824)}L${P(0.06, 0.815)}L${P(0.066, 0.798)}` +
				`Q${P(0.04, 0.788)} ${P(0.026, 0.775)}L${P(0.02, 0.73)}` +
				`Q${P(0.048, 0.685)} ${P(0.04, 0.63)}Q${P(0.028, 0.575)} ${P(0.034, 0.545)}` +
				`Q${P(0.056, 0.505)} ${P(0.06, 0.46)}Q${P(0.07, 0.32)} ${P(0.066, 0.18)}` +
				`L${P(0.07, 0.075)}L${P(0.03, 0.032)}Q${P(-0.012, 0.065)} ${P(-0.052, 0.06)}` +
				`Q${P(-0.112, 0.045)} ${P(-0.14, 0.028)}Q${P(-0.126, 0.09)} ${P(-0.11, 0.2)}` +
				`Q${P(-0.094, 0.36)} ${P(-0.066, 0.47)}Q${P(-0.052, 0.52)} ${P(-0.042, 0.555)}` +
				`Q${P(-0.05, 0.62)} ${P(-0.048, 0.685)}Q${P(-0.045, 0.73)} ${P(-0.032, 0.75)}` +
				`L${P(-0.026, 0.79)}${gelungBack}Z`;
			s += el('path', { d: body, fill, 'fill-opacity': opacity });

			// Lidah api di atas sanggul pada tokoh tanpa gelung menyapu.
			if (!gelung[index]) {
				for (let i = 0; i < 3; i++) {
					const u = -0.052 + i * 0.03;
					s += el('path', {
						d: `M${P(u, 0.978)}Q${P(u + 0.008, 1.0)} ${P(u + 0.024, 0.976)}Z`,
						fill,
						'fill-opacity': opacity
					});
				}
			}

			// Kaki: tungkai depan keluar dari balik kain, telapak panjang
			// berjari runcing; kaki belakang menyembul di bawah seretan kain.
			s += el('path', {
				d: `M${P(0.048, 0.1)}L${P(0.076, 0.092)}L${P(0.072, 0.032)}L${P(0.046, 0.036)}Z`,
				fill,
				'fill-opacity': opacity
			});
			s += el('path', {
				d:
					`M${P(0.044, 0.052)}Q${P(0.11, 0.034)} ${P(0.148, 0.013)}L${P(0.05, 0.006)}` +
					`Q${P(0.04, 0.028)} ${P(0.044, 0.052)}Z`,
				fill,
				'fill-opacity': opacity
			});
			s += el('path', {
				d:
					`M${P(-0.092, 0.052)}Q${P(-0.045, 0.036)} ${P(0.002, 0.014)}L${P(-0.096, 0.008)}` +
					`Q${P(-0.106, 0.03)} ${P(-0.092, 0.052)}Z`,
				fill,
				'fill-opacity': opacity
			});

			// Lengan sangat panjang dan ramping beruas siku. Lengan depan
			// berpose menurut seed: terangkat memberi restu, terulur memberi
			// isyarat, atau rendah memegang sampur. Lengan belakang menekuk
			// ke pinggang. Jari-jari panjang melengkung dari pergelangan.
			const armW = Math.max(1.2, h * 0.024);
			const frontArm: [number, number][] = [
				[0.008, 0.732],
				...([
					[
						[0.07, 0.605],
						[0.115, 0.705]
					],
					[
						[0.085, 0.61],
						[0.14, 0.645]
					],
					[
						[0.08, 0.6],
						[0.105, 0.515]
					]
				][pose[index]] as [number, number][])
			];
			const fingerDir: [number, number][] = [
				[0.026, 0.042],
				[0.042, 0.012],
				[0.034, -0.026]
			];
			const arms: { pts: [number, number][]; fingers: [number, number] }[] = [
				{ pts: frontArm, fingers: fingerDir[pose[index]] },
				{
					pts: [
						[-0.02, 0.725],
						[-0.09, 0.6],
						[-0.04, 0.495]
					],
					fingers: [0.012, -0.04]
				}
			];
			for (const { pts, fingers } of arms) {
				const [a, b, c] = pts;
				s += el('path', {
					d: `M${P(a[0], a[1])}L${P(b[0], b[1])}L${P(c[0], c[1])}`,
					fill: 'none',
					stroke: fill,
					'stroke-width': armW,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round',
					opacity
				});
				s += el('circle', {
					cx: X(b[0]),
					cy: Y(b[1]),
					r: armW * 0.62,
					fill,
					'fill-opacity': opacity
				});
				for (let f = 0; f < 3; f++) {
					const spreadF = (f - 1) * 0.016;
					s += el('path', {
						d:
							`M${P(c[0], c[1])}Q${P(c[0] + fingers[0] * 0.6, c[1] + fingers[1] * 0.6 + spreadF)} ` +
							`${P(c[0] + fingers[0], c[1] + fingers[1] + spreadF * 1.6)}`,
						fill: 'none',
						stroke: fill,
						'stroke-width': Math.max(0.8, armW * 0.4),
						'stroke-linecap': 'round',
						opacity
					});
				}
			}
			// Kelat bahu: lingkaran ornamen di bahu depan.
			s += el('circle', {
				cx: X(0.004),
				cy: Y(0.74),
				r: h * 0.028,
				fill,
				'fill-opacity': opacity
			});

			if (!detailed) return s;

			// Ukiran tembus cahaya: mata sipit dan alis, telinga bersumping,
			// pita-pita gelung, kalung, sabuk, gelang, dan motif parang kain.
			const carve = (attrs: Record<string, number | string>) =>
				el('path', { fill: 'none', stroke: carveFill, 'stroke-linecap': 'round', ...attrs });
			const carveW = Math.max(0.8, h * 0.006);
			s += el('path', {
				d: `M${P(0.014, 0.874)}Q${P(0.033, 0.883)} ${P(0.05, 0.873)}Q${P(0.032, 0.867)} ${P(0.014, 0.874)}Z`,
				fill: carveFill,
				'fill-opacity': 0.95
			});
			s += carve({
				d: `M${P(0.008, 0.89)}Q${P(0.032, 0.898)} ${P(0.052, 0.889)}`,
				'stroke-width': carveW,
				opacity: 0.85
			});
			s += el('circle', {
				cx: X(-0.02),
				cy: Y(0.856),
				r: h * 0.015,
				fill: 'none',
				stroke: carveFill,
				'stroke-width': carveW,
				opacity: 0.85
			});
			// Sumping: hiasan telinga menjuntai ke belakang leher.
			s += el('path', {
				d: `M${P(-0.032, 0.862)}Q${P(-0.062, 0.83)} ${P(-0.058, 0.792)}Q${P(-0.04, 0.822)} ${P(-0.024, 0.848)}Z`,
				fill: carveFill,
				'fill-opacity': 0.8
			});
			// Pita ukiran mengikuti lengkung gelung atau sanggul.
			for (let i = 0; i < 3; i++) {
				const t = i / 2;
				s += carve({
					d: gelung[index]
						? `M${P(lerp(-0.088, -0.03, t), lerp(0.918, 0.962, t))}` +
							`Q${P(lerp(-0.05, 0.008, t), lerp(0.952, 0.968, t))} ` +
							`${P(lerp(-0.002, 0.03, t), lerp(0.918, 0.928, t))}`
						: `M${P(lerp(-0.07, -0.02, t), lerp(0.912, 0.952, t))}` +
							`Q${P(lerp(-0.03, 0.012, t), lerp(0.946, 0.96, t))} ` +
							`${P(lerp(0.008, 0.032, t), lerp(0.916, 0.926, t))}`,
					'stroke-width': carveW,
					opacity: 0.75
				});
			}
			for (let i = 0; i < 2; i++) {
				const v = 0.712 - i * 0.034;
				s += carve({
					d: `M${P(-0.036, v + 0.028)}Q${P(0.006, v - 0.026)} ${P(0.042, v + 0.016)}`,
					'stroke-width': carveW,
					opacity: 0.85 - i * 0.2
				});
			}
			// Sabuk dan gespernya, garis tepi sampur.
			s += carve({
				d: `M${P(-0.048, 0.552)}Q${P(0, 0.536)} ${P(0.048, 0.552)}`,
				'stroke-width': Math.max(1, h * 0.013),
				opacity: 0.9
			});
			s += el('circle', {
				cx: X(0.002),
				cy: Y(0.543),
				r: h * 0.013,
				fill: carveFill,
				'fill-opacity': 0.95
			});
			s += carve({
				d: `M${P(-0.03, 0.536)}Q${P(-0.1, 0.516 + wave)} ${P(sampurTip + 0.024, 0.438 + wave)}`,
				'stroke-width': carveW,
				opacity: 0.65
			});
			// Gelang pergelangan depan dan gelang kaki.
			const wrist = frontArm[2];
			s += el('circle', {
				cx: X(wrist[0]),
				cy: Y(wrist[1]),
				r: h * 0.019,
				fill: 'none',
				stroke: carveFill,
				'stroke-width': Math.max(0.8, h * 0.007),
				opacity: 0.9
			});
			s += carve({
				d: `M${P(0.046, 0.082)}L${P(0.078, 0.076)}`,
				'stroke-width': Math.max(0.8, h * 0.008),
				opacity: 0.9
			});
			// Motif parang pada kain: garis miring putus-putus dan titik-titik
			// berselang mengikuti lebar kain yang menyempit ke atas.
			for (let i = 0; i < 3; i++) {
				const u = -0.06 + i * 0.045;
				s += carve({
					d: `M${P(u + 0.05, 0.45)}Q${P(u + 0.02, 0.28)} ${P(u - 0.015, 0.1)}`,
					'stroke-width': carveW,
					'stroke-dasharray': `${num(h * 0.015)} ${num(h * 0.011)}`,
					opacity: 0.55
				});
			}
			let dotIndex = index * 12;
			for (let row = 0; row < 6; row++) {
				const v = 0.43 - row * 0.055;
				const backU = lerp(-0.062, -0.14, row / 5);
				const frontU = lerp(0.052, 0.06, row / 5);
				const count = 3 + (row % 2);
				for (let i = 0; i < count; i++) {
					const t = count === 1 ? 0.5 : i / (count - 1);
					const jitter = carveJitter[dotIndex++ % carveJitter.length] * 0.007;
					s += el('circle', {
						cx: X(lerp(backU, frontU, t) + jitter),
						cy: Y(v + jitter),
						r: Math.max(0.7, h * 0.0065),
						fill: carveFill,
						'fill-opacity': 0.6
					});
				}
			}
			return s;
		};

		// Gunungan (kayon): daun gunung bertepi lidah api, terlebar di
		// sepertiga bawah dan meruncing ke puncak, dengan pohon hayat,
		// burung, lidah api, dan gapura belah berundak terukir di dalamnya.
		const gunungan = (
			cx: number,
			h: number,
			w: number,
			fill: string,
			opacity: number,
			detailed: boolean
		) => {
			const profile = (t: number) =>
				(1 - t ** 1.6) ** 0.62 * (0.72 + 0.28 * Math.sin(Math.min(1, t * 3) * (Math.PI / 2)));
			const point = (t: number, side: number, scale: number, serrated: boolean) => {
				const tooth = serrated ? (Math.round(t * 34) % 2 === 0 ? 1.05 : 0.965) : 1;
				const lean = Math.sin(flamePhase + t * 2.4) * w * 0.035 * t;
				return {
					x: cx + lean + side * (w / 2) * profile(t) * scale * tooth,
					y:
						baseY -
						t * h * (scale === 1 ? 1 : 0.94) -
						(scale === 1 ? 0 : h * 0.03) -
						(serrated && Math.round(t * 34) % 2 === 0 ? h * 0.008 : 0)
				};
			};
			const outline = (scale: number, serrated: boolean) => {
				const steps = 34;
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

			const carveW = Math.max(0.8, h * 0.0045);
			s += el('path', {
				d: outline(0.86, false),
				fill: 'none',
				stroke: carveFill,
				'stroke-width': carveW,
				opacity: 0.6
			});
			// Lubang ukiran di antara tepi api dan garis dalam.
			for (let i = 2; i < 33; i += 2) {
				for (const side of [-1, 1]) {
					const p = point(i / 34, side, 0.93, false);
					s += el('circle', {
						cx: p.x,
						cy: p.y,
						r: Math.max(0.7, h * 0.005),
						fill: carveFill,
						'fill-opacity': 0.7
					});
				}
			}
			// Pohon hayat: batang meliuk, cabang tak simetris menurut seed,
			// daun tetes dan buah titik di ujung cabang — bukan lingkaran
			// tajuk yang terbaca sebagai dreamcatcher.
			const trunkTopY = baseY - h * 0.8;
			s += el('path', {
				d:
					`M${num(cx)} ${num(baseY - h * 0.22)}Q${num(cx + treeAsym * w * 0.05)} ` +
					`${num(baseY - h * 0.52)} ${num(cx + treeAsym * w * 0.03)} ${num(trunkTopY)}`,
				fill: 'none',
				stroke: carveFill,
				'stroke-width': Math.max(1, h * 0.009),
				'stroke-linecap': 'round',
				opacity: 0.9
			});
			const leaf = (lx: number, ly: number, side: number, scale: number) => {
				const lw = w * 0.075 * scale;
				const lh = h * 0.058 * scale;
				return el('path', {
					d:
						`M${num(lx)} ${num(ly)}Q${num(lx + side * lw)} ${num(ly - lh * 0.5)} ` +
						`${num(lx + side * lw * 0.4)} ${num(ly - lh)}Q${num(lx - side * lw * 0.35)} ` +
						`${num(ly - lh * 0.45)} ${num(lx)} ${num(ly)}Z`,
					fill: carveFill,
					'fill-opacity': 0.75
				});
			};
			for (const side of [-1, 1]) {
				for (let b = 0; b < 4; b++) {
					const by = baseY - h * (0.36 + b * 0.12);
					const reach = w * (0.3 - b * 0.045) * (1 + side * treeAsym * 0.18);
					const tipX = cx + side * reach;
					const tipY = by - h * 0.1;
					s += el('path', {
						d:
							`M${num(cx)} ${num(by)}Q${num(cx + side * reach * 0.55)} ${num(by - h * 0.035)} ` +
							`${num(tipX)} ${num(tipY)}`,
						fill: 'none',
						stroke: carveFill,
						'stroke-width': Math.max(0.8, h * 0.006),
						'stroke-linecap': 'round',
						opacity: 0.85
					});
					s += leaf(tipX, tipY, side, 1 - b * 0.12);
					s += leaf(cx + side * reach * 0.62, by - h * 0.055, side, 0.75 - b * 0.08);
					s += el('circle', {
						cx: cx + side * reach * 0.8,
						cy: by - h * 0.045,
						r: Math.max(0.8, h * 0.007),
						fill: carveFill,
						'fill-opacity': 0.9
					});
				}
			}
			s += leaf(cx + treeAsym * w * 0.03, trunkTopY, 1, 1.1);
			s += leaf(cx + treeAsym * w * 0.03, trunkTopY, -1, 1.1);
			// Dua burung kecil dan lidah api di sisi pohon.
			for (const side of [-1, 1]) {
				const bx = cx + side * w * 0.31;
				const by = baseY - h * 0.55;
				const bw = h * 0.032;
				s += el('path', {
					d:
						`M${num(bx - bw)} ${num(by)}Q${num(bx - bw / 2)} ${num(by - bw * 0.6)} ${num(bx)} ${num(by)}` +
						`Q${num(bx + bw / 2)} ${num(by - bw * 0.6)} ${num(bx + bw)} ${num(by)}`,
					fill: 'none',
					stroke: carveFill,
					'stroke-width': Math.max(0.8, h * 0.005),
					'stroke-linecap': 'round',
					opacity: 0.85
				});
				const fx = cx + side * w * 0.33;
				const fy = baseY - h * 0.3;
				s += el('path', {
					d:
						`M${num(fx)} ${num(fy)}Q${num(fx + side * h * 0.028)} ${num(fy - h * 0.05)} ` +
						`${num(fx)} ${num(fy - h * 0.1)}Q${num(fx - side * h * 0.028)} ${num(fy - h * 0.05)} ` +
						`${num(fx)} ${num(fy)}Z`,
					fill: carveFill,
					'fill-opacity': 0.65
				});
			}
			// Gapura belah (candi bentar) di kaki gunungan: dua menara
			// berundak simetris dengan celah sempit di tengah.
			const gateH = h * 0.21;
			const halfW = w * 0.17;
			const gapW = w * 0.035;
			for (const side of [-1, 1]) {
				const innerX = cx + side * gapW;
				const outerX = cx + side * (gapW + halfW);
				let d = `M${num(innerX)} ${num(baseY)}L${num(innerX)} ${num(baseY - gateH)}`;
				const steps = 4;
				for (let i = 1; i <= steps; i++) {
					const sx = innerX + ((outerX - innerX) * i) / steps;
					const sy = baseY - gateH * (1 - (i - 0.55) / steps);
					d += `L${num(sx)} ${num(sy)}L${num(sx)} ${num(baseY - gateH * (1 - i / steps))}`;
				}
				d += `L${num(outerX)} ${num(baseY)}Z`;
				s += el('path', { d, fill: carveFill, 'fill-opacity': 0.88 });
				// Relung gelap di badan menara.
				s += el('path', {
					d:
						`M${num(cx + side * (gapW + halfW * 0.38))} ${num(baseY)}` +
						`L${num(cx + side * (gapW + halfW * 0.38))} ${num(baseY - gateH * 0.42)}` +
						`Q${num(cx + side * (gapW + halfW * 0.55))} ${num(baseY - gateH * 0.55)} ` +
						`${num(cx + side * (gapW + halfW * 0.72))} ${num(baseY - gateH * 0.42)}` +
						`L${num(cx + side * (gapW + halfW * 0.72))} ${num(baseY)}Z`,
					fill: dark ? background : gununganFill,
					'fill-opacity': 0.95
				});
			}
			return s;
		};

		// Satu susunan lengkap; salinan bayangan memakai skala membesar,
		// bergeser menjauhi lampu, tanpa ukiran, dan jauh lebih pudar.
		const scene = (grow: number, dx: number, opacity: number, detailed: boolean) =>
			gunungan(
				centerX + dx,
				gununganH * grow,
				gununganW * grow,
				detailed ? gununganFill : shadowFill,
				opacity * (detailed ? gununganOpacity : 1),
				detailed
			) +
			figure(
				centerX - offsets[0] + dx,
				1,
				heights[0] * grow,
				0,
				detailed ? silhouette : shadowFill,
				opacity * 0.97,
				detailed
			) +
			figure(
				centerX + offsets[1] + dx,
				-1,
				heights[1] * grow,
				1,
				detailed ? silhouette : shadowFill,
				opacity * 0.97,
				detailed
			);

		// Bayangan lunak berlapis di belakang susunan utama.
		const lampSide = lampJitter >= 0 ? 1 : -1;
		out += scene(1 + softness * 0.04, blur * lampSide, softness * 0.16, false);
		out += scene(1 + softness * 0.02, blur * 0.55 * lampSide, softness * 0.24, false);

		// Gedebog pisang tempat tokoh dan gunungan ditancapkan, dengan ruas
		// dan bayangan tanah yang melebar mengikuti softness.
		const trunkH = clamp(unit * 0.055, 8, height * 0.05);
		const groundRy = trunkH * (0.45 + softness * 0.4);
		out += el('ellipse', {
			cx: centerX,
			cy: Math.min(height - groundRy - 2, baseY + trunkH * 0.95),
			rx: width * (0.3 + softness * 0.13),
			ry: groundRy,
			fill: silhouette,
			opacity: 0.14 + softness * 0.12
		});
		out += el('rect', {
			x: width * 0.07,
			y: baseY - trunkH * 0.22,
			width: width * 0.86,
			height: trunkH,
			rx: trunkH / 2,
			fill: silhouette,
			'fill-opacity': 0.94
		});
		for (let i = 1; i < 9; i++) {
			const x = width * (0.07 + (0.86 * i) / 9);
			out += el('path', {
				d: `M${num(x)} ${num(baseY - trunkH * 0.12)}L${num(x)} ${num(baseY + trunkH * 0.68)}`,
				fill: 'none',
				stroke: carveFill,
				'stroke-width': Math.max(0.8, unit * 0.003),
				opacity: 0.22
			});
		}
		// Tusuk penyangga tokoh dan gunungan ke gedebog.
		for (const x of [centerX - offsets[0], centerX + offsets[1]]) {
			out += el('path', {
				d: `M${num(x)} ${num(baseY - figureH * 0.06)}L${num(x)} ${num(baseY + trunkH * 0.5)}`,
				fill: 'none',
				stroke: silhouette,
				'stroke-width': Math.max(1, unit * 0.005),
				opacity: 0.85
			});
		}

		out += scene(1, 0, 1, true);
		return out;
	}
};

export default wayangKulit;
