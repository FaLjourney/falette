import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const HEIGHT: NumberParamDef = { type: 'number', min: 0.3, max: 0.75, step: 0.05, default: 0.52 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Half-pipe dari samping: dua dek datar dengan pagar dan coping pipa di
 * bibirnya, dinding vert lalu transisi melengkung turun ke dasar datar,
 * dan badan struktur bertiang serta brace diagonal di bawahnya. Satu papan
 * meluncur naik di satu dinding, rodanya menempel permukaan, dengan garis
 * gerak mengikuti lengkung di belakangnya — jadi tak terbaca mangkuk kosong.
 * `height` meninggikan dinding, `curve` mengetatkan transisi (0 landai
 * lebar, 1 vert curam berdasar datar lebar), `spread` melebarkan ramp.
 */
const skateRamp: PatternModule = {
	id: 'skate-ramp',
	name: 'Skate Ramp',
	category: 'landscape',
	params: { height: HEIGHT, curve: CURVE, spread: SPREAD },
	// Lebih tinggi, curam, dan lebar supaya dek, coping, dan papan terbaca kecil.
	thumbParams: { height: 0.62, curve: 0.65, spread: 0.85 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const unit = Math.min(width, height);
		const curve = Number(params.curve);
		const spread = Number(params.spread);

		// Seed: semua undian tetap di muka, urutannya tak tergantung parameter,
		// jadi mengubah satu parameter tak mengacak sisi papan atau mataharinya.
		const colorOffset = Math.floor(rng() * COLORS);
		const centerJitter = (rng() - 0.5) * 0.04;
		const boardSide = rng() < 0.5 ? -1 : 1;
		const boardV = lerp(0.3, 0.58, rng());
		const sunSide = rng() < 0.5 ? -1 : 1;
		const sunLift = lerp(0.1, 0.2, rng());
		const clouds = Array.from({ length: 3 }, () => ({
			x: rng(),
			y: rng(),
			w: lerp(0.1, 0.2, rng())
		}));
		const ticks = Array.from({ length: 7 }, () => ({ x: rng(), w: lerp(0.02, 0.06, rng()) }));

		const surface = colors[colorOffset % COLORS];
		const body = colors[(colorOffset + 1) % COLORS];
		const deck = colors[(colorOffset + 2) % COLORS];
		const accent = colors[(colorOffset + 3) % COLORS];
		const sky = colors[(colorOffset + 4) % COLORS];

		// Dinding dibatasi lebar kanvas supaya di potret tak jadi sumur sempit;
		// tanah ikut naik-turun mengikuti tinggi dinding agar komposisi seimbang
		// di semua rasio, bukan menempel dasar dengan langit kosong raksasa.
		const desiredWallH = height * Number(params.height);
		const wallCap = width * 0.78;
		// Batas lunak: di potret slider tetap mengubah tinggi, tidak mati di cap.
		const wallH =
			desiredWallH <= wallCap
				? desiredWallH
				: Math.min(width * 0.95, wallCap + (desiredWallH - wallCap) * 0.12);
		const groundY = clamp(height * 0.5 + wallH * 0.62, height * 0.62, height * 0.88);
		const topY = groundY - wallH;
		const centerX = width * (0.5 + centerJitter);
		const desiredHalf = Math.min(
			width * lerp(0.38, 0.49, spread),
			height * lerp(0.62, 1.02, spread)
		);
		// Cap lunak selebar kanvas: di bawah 94% cap lebar persis seperti
		// sebelumnya (default tak berubah), di atasnya mendekati cap secara
		// asimtotik — spread ekor atas tetap melebarkan ramp tiap langkah,
		// tidak mati menabrak cap keras seperti sebelumnya di 0,85–1.
		const spreadCap = width / 2 - unit * 0.03;
		const softStart = spreadCap * 0.94;
		const outerHalf =
			desiredHalf <= softStart
				? desiredHalf
				: softStart +
					(spreadCap - softStart) *
						(1 - Math.exp(-(desiredHalf - softStart) / (spreadCap - softStart)));
		const deckW = clamp(outerHalf * 0.21, unit * 0.055, unit * 0.13);
		const innerHalf = outerHalf - deckW;
		const baseThick = clamp(unit * 0.045, 3, wallH * 0.14);
		const bottomY = groundY - baseThick;
		const depth = bottomY - topY;

		// Profil permukaan: vert tegak di bibir, transisi pangkat, dasar datar.
		// Curve landai memakai transisi lebar berdasar sempit; curve curam
		// mengetatkan transisi, memanjangkan vert, dan melebarkan dasar datar.
		const flatHalf = innerHalf * lerp(0.16, 0.52, curve);
		const transW = innerHalf - flatHalf;
		const vertFrac = lerp(0.03, 0.3, curve);
		const exponent = lerp(1.45, 3.4, curve);
		const lipX = (side: number) => centerX + side * innerHalf;
		/** Titik permukaan pada kedalaman v (0 bibir, 1 dasar datar) di satu sisi. */
		const pointAt = (side: number, v: number): [number, number] => {
			const y = topY + depth * v;
			if (v <= vertFrac) return [lipX(side), y];
			const vv = (v - vertFrac) / (1 - vertFrac);
			const u = 1 - (1 - vv) ** (1 / exponent);
			return [lipX(side) - side * transW * u, y];
		};
		/** Garis permukaan penuh: bibir kiri turun, dasar datar, naik ke bibir kanan. */
		const profile = (samples = 28) => {
			const pts: [number, number][] = [];
			for (let i = 0; i <= samples; i++) pts.push(pointAt(-1, i / samples));
			pts.push([centerX + flatHalf, bottomY]);
			for (let i = samples; i >= 0; i--) pts.push(pointAt(1, i / samples));
			return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join(' ');
		};
		/** Normal satuan menunjuk ke ruang mangkuk, dari turunan numerik profil. */
		const frameAt = (side: number, v: number) => {
			const e = 0.01;
			const [x1, y1] = pointAt(side, Math.max(0, v - e));
			const [x2, y2] = pointAt(side, Math.min(1, v + e));
			const len = Math.hypot(x2 - x1, y2 - y1) || 1;
			const tx = (x2 - x1) / len;
			const ty = (y2 - y1) / len;
			return {
				tangent: [tx, ty] as [number, number],
				normal: [-side * ty, side * tx] as [number, number]
			};
		};

		let out = el('rect', { width, height, fill: background });

		// Langit: matahari berlingkar dan tiga batang awan tipis, semuanya di
		// belakang ramp sehingga tertutup badan bila bersinggungan.
		const sunR = unit * 0.07;
		const ringR = sunR * 1.45;
		const ringStroke = Math.max(1.5, unit * 0.008);
		const sunX = centerX + sunSide * outerHalf * 0.58;
		// Lantai sunY memperhitungkan cincin luar + setengah stroke-nya,
		// bukan cuma cakram matahari: di lanskap height maks cincinnya
		// sebelumnya terkliping tepi atas di semua seed.
		const sunY = Math.max(ringR + ringStroke / 2 + unit * 0.02, topY - unit * sunLift);
		out += el('circle', {
			cx: sunX,
			cy: sunY,
			r: ringR,
			fill: 'none',
			stroke: sky,
			'stroke-width': ringStroke,
			opacity: 0.55
		});
		out += el('circle', { cx: sunX, cy: sunY, r: sunR, fill: sky, opacity: 0.9 });
		for (const cloud of clouds) {
			const cw = unit * cloud.w;
			out += el('rect', {
				x: clamp(width * cloud.x, unit * 0.03, width - cw - unit * 0.03),
				y: Math.max(unit * 0.04, topY * (0.18 + cloud.y * 0.55)),
				width: cw,
				height: Math.max(2, unit * 0.016),
				rx: Math.max(1, unit * 0.008),
				fill: sky,
				opacity: 0.32
			});
		}

		// Tanah: pita di bawah garis tanah, bayangan ramp, dan goresan kecil.
		out += el('rect', {
			x: 0,
			y: groundY,
			width,
			height: height - groundY,
			fill: body,
			opacity: 0.22
		});
		out += el('ellipse', {
			cx: centerX,
			cy: groundY + unit * 0.018,
			rx: outerHalf * 1.04,
			ry: Math.max(2, unit * 0.024),
			fill: body,
			opacity: 0.32
		});
		for (const tick of ticks) {
			out += el('rect', {
				x: width * tick.x,
				y: groundY + (height - groundY) * 0.45,
				width: unit * tick.w,
				height: Math.max(1.5, unit * 0.008),
				rx: Math.max(0.75, unit * 0.004),
				fill: body,
				opacity: 0.35
			});
		}

		// Badan struktur: siluet persegi penuh dulu, detail tiang dan brace di
		// atasnya, lalu ruang mangkuk dicat ulang warna latar untuk memotong
		// detail yang menyeberang ke dalam — tanpa clipPath.
		const outerL = centerX - outerHalf;
		const outerR = centerX + outerHalf;
		out += el('rect', { x: outerL, y: topY, width: outerHalf * 2, height: wallH, fill: body });
		const postW = Math.max(1.5, unit * 0.011);
		const posts = 6;
		for (let i = 0; i <= posts; i++) {
			const x = lerp(outerL, outerR, i / posts);
			out += el('line', {
				x1: x,
				y1: topY,
				x2: x,
				y2: groundY,
				stroke: background,
				'stroke-width': postW,
				opacity: 0.4
			});
			if (i < posts) {
				const x2 = lerp(outerL, outerR, (i + 1) / posts);
				// Brace diagonal bergantian arah, seperti rangka perancah.
				out += el('line', {
					x1: i % 2 ? x2 : x,
					y1: topY + wallH * 0.12,
					x2: i % 2 ? x : x2,
					y2: groundY - baseThick,
					stroke: deck,
					'stroke-width': postW,
					opacity: 0.5
				});
			}
		}
		out += el('line', {
			x1: outerL,
			y1: groundY - baseThick,
			x2: outerR,
			y2: groundY - baseThick,
			stroke: background,
			'stroke-width': postW,
			opacity: 0.4
		});
		// Ruang mangkuk: profil ditutup garis bibir-ke-bibir, warna latar.
		out += el('path', { d: `${profile()} Z`, fill: background });

		// Permukaan luncur: goresan tebal mengikuti profil, lalu jahitan panel
		// tegak lurus permukaan di kedua transisi dan dasar datar.
		const surfThick = clamp(unit * 0.032, 3, depth * 0.09);
		out += el('path', {
			d: profile(),
			fill: 'none',
			stroke: surface,
			'stroke-width': surfThick,
			'stroke-linejoin': 'round',
			'stroke-linecap': 'round'
		});
		const seamW = Math.max(1.2, unit * 0.007);
		for (const side of [-1, 1]) {
			for (const v of [0.22, 0.45, 0.68, 0.88]) {
				const [x, y] = pointAt(side, v);
				const { normal } = frameAt(side, v);
				const half = surfThick * 0.62;
				out += el('line', {
					x1: x - normal[0] * half,
					y1: y - normal[1] * half,
					x2: x + normal[0] * half,
					y2: y + normal[1] * half,
					stroke: background,
					'stroke-width': seamW,
					opacity: 0.55,
					'stroke-linecap': 'round'
				});
			}
		}
		for (const t of [-0.5, 0, 0.5]) {
			const x = centerX + flatHalf * t;
			out += el('line', {
				x1: x,
				y1: bottomY - surfThick * 0.62,
				x2: x,
				y2: bottomY + surfThick * 0.62,
				stroke: background,
				'stroke-width': seamW,
				opacity: 0.55,
				'stroke-linecap': 'round'
			});
		}

		// Dek, pagar, dan coping di kedua bibir. Coping tampak samping adalah
		// lingkaran pipa tepat di sudut bibir — penanda half-pipe paling kuat.
		const deckThick = clamp(unit * 0.028, 3, wallH * 0.08);
		const copingR = clamp(unit * 0.028, 2.5, wallH * 0.06);
		const railH = Math.min(unit * 0.09, topY * 0.55);
		for (const side of [-1, 1]) {
			const deckX = side < 0 ? outerL : lipX(1);
			out += el('rect', {
				x: deckX,
				y: topY,
				width: deckW,
				height: deckThick,
				fill: deck
			});
			const postOuterX = centerX + side * (outerHalf - unit * 0.018);
			const postInnerX = lipX(side) - side * deckW * 0.35;
			for (const px of [postOuterX, postInnerX]) {
				out += el('line', {
					x1: px,
					y1: topY,
					x2: px,
					y2: topY - railH,
					stroke: deck,
					'stroke-width': postW,
					'stroke-linecap': 'round'
				});
			}
			out += el('line', {
				x1: postOuterX,
				y1: topY - railH,
				x2: postInnerX,
				y2: topY - railH,
				stroke: deck,
				'stroke-width': postW,
				'stroke-linecap': 'round'
			});
			out += el('line', {
				x1: postOuterX,
				y1: topY - railH * 0.52,
				x2: postInnerX,
				y2: topY - railH * 0.52,
				stroke: deck,
				'stroke-width': postW * 0.8,
				opacity: 0.75,
				'stroke-linecap': 'round'
			});
			out += el('circle', { cx: lipX(side), cy: topY, r: copingR, fill: accent });
			out += el('circle', { cx: lipX(side), cy: topY, r: copingR * 0.42, fill: background });
		}
		// Bendera kecil di pagar sisi berlawanan papan, penyeimbang komposisi.
		const flagSide = -boardSide;
		const flagX = centerX + flagSide * (outerHalf - unit * 0.018);
		const flagTop = Math.max(unit * 0.012, topY - railH - unit * 0.055);
		out += el('line', {
			x1: flagX,
			y1: topY - railH,
			x2: flagX,
			y2: flagTop,
			stroke: deck,
			'stroke-width': postW,
			'stroke-linecap': 'round'
		});
		out += el('path', {
			d:
				`M${num(flagX)} ${num(flagTop)} ` +
				`L${num(flagX - flagSide * unit * 0.075)} ${num(flagTop + unit * 0.026)} ` +
				`L${num(flagX)} ${num(flagTop + unit * 0.052)} Z`,
			fill: accent
		});

		// Garis tanah dan balok dasar menutup kaki struktur.
		out += el('rect', {
			x: outerL,
			y: groundY - baseThick * 0.55,
			width: outerHalf * 2,
			height: baseThick * 0.55,
			fill: deck,
			opacity: 0.85
		});
		out += el('line', {
			x1: 0,
			y1: groundY,
			x2: width,
			y2: groundY,
			stroke: deck,
			'stroke-width': Math.max(1.5, unit * 0.009),
			opacity: 0.8
		});

		// Papan meluncur naik satu dinding: sejajar tangen permukaan, roda
		// menyentuh permukaan, ujung papan menekuk menjauhi dinding.
		const [boardX, boardY] = pointAt(boardSide, boardV);
		const { tangent, normal } = frameAt(boardSide, boardV);
		const boardLen = clamp(innerHalf * 0.36, unit * 0.14, unit * 0.23);
		const boardThick = clamp(unit * 0.024, 2.5, boardLen * 0.16);
		const wheelR = clamp(unit * 0.021, 2, boardLen * 0.13);
		// Garis gerak di belakang papan (lebih rendah di dinding), sejajar profil.
		for (let k = 0; k < 3; k++) {
			const offset = surfThick * 0.7 + unit * (0.028 + k * 0.03);
			const pts: [number, number][] = [];
			const vStart = boardV + 0.1 + k * 0.035;
			const vEnd = Math.min(0.94, boardV + 0.36 + k * 0.035);
			for (let i = 0; i <= 10; i++) {
				const v = lerp(vStart, vEnd, i / 10);
				const [x, y] = pointAt(boardSide, v);
				const n = frameAt(boardSide, v).normal;
				pts.push([x + n[0] * offset, y + n[1] * offset]);
			}
			out += el('path', {
				d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join(' '),
				fill: 'none',
				stroke: accent,
				'stroke-width': Math.max(1.5, unit * (0.013 - k * 0.0025)),
				'stroke-linecap': 'round',
				opacity: 0.6 - k * 0.16
			});
		}
		const lift = surfThick / 2 + wheelR * 1.85 + boardThick * 0.9;
		const cx = boardX + normal[0] * lift;
		const cy = boardY + normal[1] * lift;
		const angle = (Math.atan2(tangent[1], tangent[0]) * 180) / Math.PI;
		const hl = boardLen / 2;
		const kick = boardThick * 1.15;
		let board = '';
		// Roda dan truck dulu (di bawah papan): sumbu lokal +y menuju ruang mangkuk.
		for (const s of [-0.32, 0.32]) {
			board += el('line', {
				x1: boardLen * s,
				y1: 0,
				x2: boardLen * s,
				y2: -(wheelR + boardThick * 0.9),
				stroke: deck,
				'stroke-width': Math.max(1.5, unit * 0.009),
				'stroke-linecap': 'round'
			});
			board += el('circle', {
				cx: boardLen * s,
				cy: -(wheelR + boardThick * 0.9),
				r: wheelR,
				fill: background,
				stroke: deck,
				'stroke-width': Math.max(1.5, unit * 0.009)
			});
		}
		board += el('path', {
			d:
				`M${num(-hl)} ${num(kick)} Q${num(-hl * 0.55)} ${num(-boardThick * 0.25)} ` +
				`0 ${num(-boardThick * 0.25)} Q${num(hl * 0.55)} ${num(-boardThick * 0.25)} ` +
				`${num(hl)} ${num(kick)}`,
			fill: 'none',
			stroke: accent,
			'stroke-width': boardThick,
			'stroke-linecap': 'round'
		});
		out += el('g', { transform: `translate(${num(cx)} ${num(cy)}) rotate(${num(angle)})` }, board);

		return out;
	}
};

export default skateRamp;
