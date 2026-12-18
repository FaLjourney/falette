import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 1, step: 0.05, default: 0.8 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 3;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilih warna tergelap. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Jam pasir berulang dalam grid: dua tabung kaca berhadapan di leher
 * sempit, kaca hanya digambar sebagai garis, pasir di tabung atas
 * mengalir sebagai benang tipis dan menumpuk jadi kerucut di bawah.
 * Tiap jam pasir berhenti di tingkat pasir berbeda dari seed, jadi
 * tumpukan bawahnya berbanding terbalik dengan sisa di atas. Softness
 * mengubah tabung bersudut lurus menjadi membulat menggembung, sekaligus
 * melunakkan puncak kerucut, kilau kaca, dan bayangan alasnya.
 */
const hourglass: PatternModule = {
	id: 'hourglass',
	name: 'Hourglass',
	category: 'geometry',
	params: { size: SIZE, spread: SPREAD, softness: SOFTNESS },
	// Lebih besar dan lebih renggang supaya leher, benang pasir, dan
	// kerucut tumpukannya tetap terbaca di thumbnail pemilih.
	thumbParams: { size: 0.95, spread: 1.35, softness: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = clamp(Number(params.size), SIZE.min, SIZE.max);
		const spread = clamp(Number(params.spread), SPREAD.min, SPREAD.max);
		const softness = clamp(Number(params.softness), SOFTNESS.min, SOFTNESS.max);

		// Seed: rotasi warna pasir/tutup; tingkat pasir tiap jam pasir
		// diambil dari rng di dalam loop.
		const colorOffset = Math.floor(rng() * 2);

		// Warna tergelap jadi garis kaca dan tiang rangka supaya siluetnya
		// kontras di kedua varian; dua warna lain bergantian jadi pasir
		// dan tutup, jadi ketiganya selalu terpakai di tiap jam pasir.
		let darkestIdx = 0;
		for (let i = 1; i < COLORS; i++) {
			if (luminance(colors[i]) < luminance(colors[darkestIdx])) darkestIdx = i;
		}
		const glass = colors[darkestIdx];
		const others = colors.filter((_, i) => i !== darkestIdx);

		// Jarak antar jam pasir dari sisi terpendek kanvas, dibatasi supaya
		// kanvas sangat lebar/tinggi tidak meledakkan jumlah elemen.
		const unit = Math.min(width, height);
		const pitchX = Math.max(unit * 0.26 * spread, width / 10, height / (10 * 1.42));
		const pitchY = pitchX * 1.42;
		const cols = Math.ceil(width / pitchX) + 1;
		const rows = Math.ceil(height / pitchY) + 1;
		const originX = (width - (cols - 1) * pitchX) / 2;
		const originY = (height - (rows - 1) * pitchY) / 2;

		const hgH = pitchY * 0.92 * size;
		const halfH = hgH / 2;
		const halfW = hgH * 0.31;
		const capH = hgH * 0.055;
		const neckHalf = halfW * 0.13;
		const edge = clamp(halfW * 0.045, 1.2, 4);

		// Softness: seberapa menggembung dinding tabung dan seberapa
		// melengkung jalan menuju leher.
		const bulge = lerp(0.62, 1.04, softness);
		const throatX = lerp(0.16, 0.44, softness);
		const throatY = lerp(0.3, 0.1, softness);

		let out = el('rect', { width, height, fill: background });

		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Tingkat pasir dari seed: sisa di atas 0.28–0.85, fase
				// butir jatuh di sepanjang benang pasir.
				const fillLevel = 0.28 + rng() * 0.57;
				const dropPhase = rng();

				const cx = originX + col * pitchX + (row % 2 === 0 ? 0 : pitchX / 2);
				const cy = originY + row * pitchY;
				const topY = cy - halfH;
				const botY = cy + halfH;
				const index = row * cols + col;
				const sand = others[(index + colorOffset) % 2];
				const cap = others[(index + colorOffset + 1) % 2];

				// Bayangan alas: makin lunak, makin lebar dan pudar.
				out += el('ellipse', {
					cx,
					cy: botY + hgH * 0.025,
					rx: halfW * lerp(0.95, 1.3, softness),
					ry: Math.max(1.2, hgH * 0.022),
					fill: glass,
					'fill-opacity': lerp(0.2, 0.08, softness)
				});

				// Tiang rangka di kedua sisi, di belakang kaca.
				for (const side of [-1, 1]) {
					out += el('line', {
						x1: cx + side * halfW * 1.04,
						y1: topY + capH / 2,
						x2: cx + side * halfW * 1.04,
						y2: botY - capH / 2,
						stroke: glass,
						'stroke-width': edge * 0.8,
						'stroke-opacity': 0.5,
						'stroke-linecap': 'round'
					});
				}

				// Kaca: satu garis keliling dua tabung yang bertemu di
				// leher, tanpa isi selain latar tembus pandang.
				const glassTop = topY + capH * 0.7;
				const glassBot = botY - capH * 0.7;
				const rimHalf = halfW * 0.86;
				const bulb = (side: number, fromY: number, toY: number) =>
					`C${num(cx + side * halfW * bulge)} ${num(lerp(fromY, cy, 0.42))} ` +
					`${num(cx + side * halfW * throatX)} ${num(cy + (fromY < cy ? -1 : 1) * hgH * throatY)} ` +
					`${num(cx + side * neckHalf)} ${num(cy)}` +
					`C${num(cx + side * halfW * throatX)} ${num(cy + (toY > cy ? 1 : -1) * hgH * throatY)} ` +
					`${num(cx + side * halfW * bulge)} ${num(lerp(toY, cy, 0.42))} ` +
					`${num(cx + side * rimHalf)} ${num(toY)}`;
				out += el('path', {
					d:
						`M${num(cx - rimHalf)} ${num(glassTop)}H${num(cx + rimHalf)}` +
						bulb(1, glassTop, glassBot) +
						`H${num(cx - rimHalf)}` +
						bulb(-1, glassBot, glassTop) +
						'Z',
					fill: background,
					'fill-opacity': 0.45,
					stroke: glass,
					'stroke-width': edge,
					'stroke-linejoin': 'round'
				});

				// Kilau kaca di dinding kiri tabung atas: makin lunak,
				// makin tebal dan terang.
				out += el('path', {
					d:
						`M${num(cx - halfW * lerp(0.52, 0.72, softness))} ${num(glassTop + hgH * 0.07)}` +
						`Q${num(cx - halfW * lerp(0.6, 0.88, softness))} ${num(cy - hgH * 0.24)} ` +
						`${num(cx - halfW * 0.34)} ${num(cy - hgH * 0.1)}`,
					fill: 'none',
					stroke: cap,
					'stroke-width': clamp(edge * lerp(0.7, 1.7, softness), 0.8, 5),
					'stroke-opacity': lerp(0.3, 0.75, softness),
					'stroke-linecap': 'round'
				});

				// Pasir atas: permukaan makin lebar dan tinggi seiring sisa
				// pasir, dindingnya menyempit mengikuti corong ke leher.
				const surfY = cy - halfH * (0.18 + fillLevel * 0.52);
				const surfHalf = halfW * lerp(0.34, 0.8, fillLevel);
				const dip = hgH * lerp(0.004, 0.03, softness);
				out += el('path', {
					d:
						`M${num(cx - surfHalf)} ${num(surfY)}` +
						`Q${num(cx)} ${num(surfY + dip * 2)} ${num(cx + surfHalf)} ${num(surfY)}` +
						`C${num(cx + surfHalf * lerp(0.55, 0.85, softness))} ${num(lerp(surfY, cy, 0.55))} ` +
						`${num(cx + neckHalf * 1.6)} ${num(cy - hgH * 0.06)} ${num(cx + neckHalf * 0.8)} ${num(cy)}` +
						`H${num(cx - neckHalf * 0.8)}` +
						`C${num(cx - neckHalf * 1.6)} ${num(cy - hgH * 0.06)} ` +
						`${num(cx - surfHalf * lerp(0.55, 0.85, softness))} ${num(lerp(surfY, cy, 0.55))} ` +
						`${num(cx - surfHalf)} ${num(surfY)}Z`,
					fill: sand
				});

				// Kerucut tumpukan bawah: makin banyak pasir turun, makin
				// tinggi dan lebar; softness membulatkan puncaknya.
				const pileH = halfH * lerp(0.62, 0.2, fillLevel);
				const pileHalf = halfW * lerp(0.8, 0.46, fillLevel);
				const apexY = glassBot - pileH;
				const shoulder = lerp(0.08, 0.42, softness);
				out += el('path', {
					d:
						`M${num(cx - pileHalf)} ${num(glassBot)}` +
						`Q${num(cx - pileHalf * shoulder)} ${num(lerp(glassBot, apexY, 0.72))} ` +
						`${num(cx)} ${num(apexY)}` +
						`Q${num(cx + pileHalf * shoulder)} ${num(lerp(glassBot, apexY, 0.72))} ` +
						`${num(cx + pileHalf)} ${num(glassBot)}Z`,
					fill: sand
				});

				// Benang pasir tipis dari leher ke puncak kerucut, dengan
				// tiga butir jatuh yang fasenya dari seed.
				out += el('line', {
					x1: cx,
					y1: cy,
					x2: cx,
					y2: apexY,
					stroke: cap,
					'stroke-width': clamp(halfW * 0.035, 1, 2.6),
					'stroke-linecap': 'round'
				});
				for (let drop = 0; drop < 3; drop++) {
					const t = (dropPhase + drop / 3) % 1;
					out += el('circle', {
						cx,
						cy: lerp(cy + hgH * 0.03, apexY - hgH * 0.015, t),
						r: clamp(halfW * 0.045, 0.9, 3),
						fill: sand
					});
				}

				// Tutup atas/bawah dan cincin leher.
				for (const capY of [topY, botY - capH]) {
					out += el('rect', {
						x: cx - halfW * 1.14,
						y: capY,
						width: halfW * 2.28,
						height: capH,
						rx: capH * lerp(0.08, 0.5, softness),
						fill: cap
					});
				}
				out += el('rect', {
					x: cx - neckHalf * 1.7,
					y: cy - hgH * 0.016,
					width: neckHalf * 3.4,
					height: hgH * 0.032,
					rx: hgH * 0.016 * softness,
					fill: cap
				});
			}
		}
		return out;
	}
};

export default hourglass;
