import { gamutMap, hexToOklab, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 5, step: 0.5, default: 2 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.4, max: 2.4, step: 0.1, default: 1 };

const COLORS = 5;
const STRINGS = 6;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah warna lubang dan senar. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Gelapkan warna ke lightness OKLab tujuan sambil menjaga hue-nya: chroma
 * ikut menyusut sebanding supaya hasilnya hitam berwarna, bukan neon gelap.
 * Warna yang sudah lebih gelap dari tujuan dibiarkan apa adanya.
 */
function darkenTo(hex: string, targetL: number): string {
	const lab = hexToOklab(hex.slice(1));
	if (lab.L <= targetL) return hex;
	const scale = targetL / lab.L;
	return `#${oklabToHex(gamutMap({ L: targetL, a: lab.a * scale, b: lab.b * scale }))}`;
}

/**
 * Enam senar gitar vertikal bergetar di atas lubang suara gelap berosette,
 * terpin di nut (atas) dan bridge (bawah). Senar rendah di kiri paling tebal
 * dan beramplitudo terbesar, senar tinggi di kanan paling tipis dan tenang;
 * dua gema samar di sisi tiap senar membaca sebagai blur getaran.
 */
const guitarStrings: PatternModule = {
	id: 'guitar-strings',
	name: 'Guitar Strings',
	category: 'lines-flow',
	params: { amplitude: AMPLITUDE, frequency: FREQUENCY, thickness: THICKNESS },
	// Getaran lebih lebar dan senar lebih tebal supaya enam senar dan
	// lubang suaranya tetap terbaca di thumbnail.
	thumbParams: { amplitude: 0.8, frequency: 1.5, thickness: 1.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const amplitude = Number(params.amplitude);
		const frequency = Number(params.frequency);
		const thickness = Number(params.thickness);

		// Warna tergelap jadi lubang suara, nut, dan bridge; empat warna
		// sisanya bergilir di senar, jadi senar selalu lebih terang dari
		// lubang yang dilewatinya. Kelima warna selalu terpakai.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const stringColors = sorted.slice(1);
		// Lubang suara harus benar-benar gelap di kedua varian. Warna palet
		// saja tidak cukup: di varian gelap engine mencerminkan semua warna
		// ke atas latar, jadi warna tergelap pun lebih terang dari latar dan
		// lubangnya menyala; di varian terang palet pastel warna tergelapnya
		// masih terang. Jadi hue warna tergelap dipertahankan, tetapi
		// lightness-nya diturunkan ke bawah latar sekaligus ke hitam
		// berwarna absolut: pusat paling gelap, tepi lubang dan nut/bridge
		// sedikit di atasnya supaya gradasi dan barnya tetap terbaca.
		const bgL = hexToOklab(background.slice(1)).L;
		const holeCenter = darkenTo(sorted[0], clamp(bgL - 0.1, 0.12, 0.17));
		const holeEdge = darkenTo(sorted[1], clamp(bgL - 0.045, 0.19, 0.3));
		const bar = darkenTo(sorted[0], clamp(bgL - 0.065, 0.16, 0.27));

		// Seed: fase, kekuatan, dan laju getar tiap senar, satu senar yang
		// dipetik paling keras, dan putaran rosette.
		const featured = Math.floor(rng() * STRINGS);
		const rosetteTurn = rng() * Math.PI * 2;
		const voices = Array.from({ length: STRINGS }, (_, i) => ({
			phase: (rng() * 2 - 1) * 0.7,
			strength: (0.8 + rng() * 0.4) * (i === featured ? 1.25 : 1),
			rate: 0.85 + rng() * 0.33
		}));

		const minDim = Math.min(width, height);
		const cx = width / 2;
		const cy = height / 2;
		const holeR = Math.min(width * 0.38, height * 0.35);
		// Rentang senar mengikuti lubang suara, bukan lebar penuh kanvas,
		// supaya di layar lebar senarnya tetap berkumpul di atas badan gitar.
		const span = Math.min(width * 0.56, holeR * 2.3);
		const spacing = span / (STRINGS - 1);
		const nutY = height * 0.09;
		const bridgeY = height * 0.91;
		const stringLen = bridgeY - nutY;
		// Amplitudo penuh menggeser senar 48% jarak antar senar sebelum
		// faktor gauge dan kekuatan; ayunan tiap senar dibatasi 45% jarak
		// antar senar di bawah supaya tidak menyeberangi garis tengah
		// tetangganya. Di default 0,55 senar terlebar berayun sekitar
		// seperempat jarak antar senar: terbaca bergetar, tidak berantakan.
		const maxSwing = spacing * 0.48 * amplitude;
		const baseStroke = clamp(minDim * 0.006, 1.1, 7) * thickness;

		let out = el('rect', { width, height, fill: background });

		// Lubang suara: gradasi radial dari tepi yang sedikit lebih terang
		// ke pusat tergelap, jadi lubangnya terasa dalam, bukan cakram datar.
		// Rosette cincin putus-putus mengelilinginya seperti gitar akustik.
		out += el(
			'defs',
			{},
			el(
				'radialGradient',
				{ id: 'guitar-strings-hole' },
				el('stop', { offset: 0, 'stop-color': holeCenter }) +
					el('stop', { offset: 0.72, 'stop-color': holeCenter }) +
					el('stop', { offset: 1, 'stop-color': holeEdge })
			)
		);
		out += el('circle', { cx, cy, r: holeR, fill: 'url(#guitar-strings-hole)' });
		const rosette = [
			{ r: holeR * 1.045, stroke: sorted[3], w: holeR * 0.028, dash: '' },
			{
				r: holeR * 1.1,
				stroke: sorted[2],
				w: holeR * 0.055,
				dash: `${num(holeR * 0.09)} ${num(holeR * 0.045)}`
			},
			{
				r: holeR * 1.16,
				stroke: sorted[4],
				w: holeR * 0.024,
				dash: `${num(holeR * 0.035)} ${num(holeR * 0.035)}`
			}
		];
		for (const ring of rosette) {
			out += el('circle', {
				cx,
				cy,
				r: ring.r,
				fill: 'none',
				stroke: ring.stroke,
				'stroke-width': Math.max(1, ring.w),
				...(ring.dash
					? {
							'stroke-dasharray': ring.dash,
							'stroke-dashoffset': num(rosetteTurn * ring.r)
						}
					: {})
			});
		}

		// Nut tipis di atas dan bridge lebih lebar di bawah menahan ujung senar.
		const barW = span + spacing * 0.9;
		const nutH = clamp(minDim * 0.014, 2, 10);
		const bridgeH = clamp(minDim * 0.03, 4, 22);
		out += el('rect', {
			x: cx - barW / 2,
			y: nutY - nutH / 2,
			width: barW,
			height: nutH,
			rx: nutH / 2,
			fill: bar
		});
		out += el('rect', {
			x: cx - barW / 2,
			y: bridgeY - bridgeH / 2,
			width: barW,
			height: bridgeH,
			rx: bridgeH * 0.28,
			fill: bar
		});

		// Bentuk getaran senar terpin: sin(pi*t) satu lengkungan di frekuensi
		// 1, lalu cos yang dipusatkan di tengah senar menambah simpul seiring
		// frekuensi naik. Pemusatan itu penting: cos dari ujung membuat
		// simpulnya jatuh di tengah senar pada frekuensi default, sehingga
		// simpangan puncaknya hanya sekitar separuh amplitudo dan getarannya
		// nyaris tak terbaca. Ujung senar selalu diam di nut dan bridge.
		const steps = 72;
		const shape = (t: number, voice: (typeof voices)[number]) =>
			Math.sin(Math.PI * t) *
			Math.cos((frequency * voice.rate - 1) * Math.PI * (t - 0.5) + voice.phase);
		const path = (x0: number, swing: number, voice: (typeof voices)[number]) => {
			const points: string[] = [];
			for (let s = 0; s <= steps; s++) {
				const t = s / steps;
				points.push(
					`${s === 0 ? 'M' : 'L'}${num(x0 + swing * shape(t, voice))},${num(nutY + t * stringLen)}`
				);
			}
			return points.join(' ');
		};

		for (let i = 0; i < STRINGS; i++) {
			const x0 = cx - span / 2 + i * spacing;
			// Senar rendah (kiri) tebal dan berayun lebar; senar tinggi
			// (kanan) tipis dan berayun sempit, seperti gitar sungguhan.
			const gauge = 1.5 - (i / (STRINGS - 1)) * 0.9;
			const swing = Math.min(
				spacing * 0.45,
				maxSwing * (1 - (i / (STRINGS - 1)) * 0.55) * voices[i].strength
			);
			const stroke = Math.max(0.6, baseStroke * gauge);
			const color = stringColors[i % stringColors.length];
			// Gema getaran di kedua sisi, lalu halo sewarna latar supaya senar
			// terpisah bersih dari lubang dan rosette yang dilewatinya.
			for (const echo of [-0.62, 0.62]) {
				out += el('path', {
					d: path(x0, swing * echo, voices[i]),
					fill: 'none',
					stroke: color,
					'stroke-width': stroke * 0.8,
					'stroke-linecap': 'round',
					'stroke-opacity': 0.2
				});
			}
			out += el('path', {
				d: path(x0, swing, voices[i]),
				fill: 'none',
				stroke: background,
				'stroke-width': stroke + clamp(minDim * 0.004, 1, 4),
				'stroke-linecap': 'round'
			});
			out += el('path', {
				d: path(x0, swing, voices[i]),
				fill: 'none',
				stroke: color,
				'stroke-width': stroke,
				'stroke-linecap': 'round'
			});
			// Pin bridge di titik senar menancap.
			out += el('circle', {
				cx: x0,
				cy: bridgeY,
				r: clamp(bridgeH * 0.2, 1.2, 4.5),
				fill: background
			});
		}
		return out;
	}
};

export default guitarStrings;
