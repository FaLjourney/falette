import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1, step: 0.05, default: 0.88 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
/** Rasio badan kaset kompak sungguhan, kira-kira 100 × 64 mm. */
const ASPECT = 1.56;

/** Luminansi kasar dari `#rrggbb`, cukup untuk memilah peran warna kaset. */
function luminance(hex: string): number {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Kaset pita dari depan sebagai satu benda ikonik utuh: badan membulat,
 * label bergaris, jendela bening dengan dua gulungan pita yang tak sama
 * besar (pita sudah berpindah ke satu sisi), hub bergigi, bidang trapesium
 * berlubang di bawah, dan sekrup di empat sudut. `spread` mengatur seberapa
 * jauh pita berpindah antar gulungan, `drift` memiringkan dan menggeser
 * kasetnya. Seed menentukan sisi yang penuh, urutan warna garis label,
 * sudut celah sekrup, dan panjang garis tulis di label.
 */
const cassetteTape: PatternModule = {
	id: 'cassette-tape',
	name: 'Cassette Tape',
	category: 'retro-digital',
	params: { size: SIZE, spread: SPREAD, drift: DRIFT },
	// Kaset sebesar mungkin, lurus, dan gulungan timpang jelas supaya
	// siluetnya langsung terbaca di thumbnail pemilih.
	thumbParams: { size: 1, spread: 0.8, drift: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const drift = Number(params.drift);

		// Undian seed, urutan tetap: sisi penuh, rotasi warna garis label,
		// kemiringan sisa, celah sekrup, garis tulis, batang equalizer,
		// dan fase gigi hub.
		const fullOnLeft = rng() < 0.5;
		const colorOffset = Math.floor(rng() * COLORS);
		const angleJitter = (rng() - 0.5) * 3;
		const screwAngles = [rng() * 180, rng() * 180, rng() * 180, rng() * 180];
		const lineWidths = [0.3 + rng() * 0.22, 0.18 + rng() * 0.2];
		const eqHeights = [0.4 + rng() * 0.6, 0.4 + rng() * 0.6, 0.4 + rng() * 0.6];
		const hubPhases = [rng() * 60, rng() * 60];

		// Peran warna dari luminansi: tergelap jadi pita dan isi jendela,
		// tengah jadi badan, terterang jadi label kertas dan hub. Pita
		// garis label berputar di empat warna selain warna label sendiri,
		// supaya tak ada segmen yang hilang menyatu dengan kertasnya.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const tapeFill = sorted[0];
		const shellFill = sorted[2];
		const labelFill = sorted[COLORS - 1];
		const accentFill = sorted[1 + (colorOffset % 2)];

		// Badan kaset muat utuh di kanvas apa pun, termasuk saat miring
		// penuh: lebar dibatasi 84% kanvas dan tinggi 68%.
		const fitW = Math.min(width * 0.84, height * 0.68 * ASPECT);
		const cw = fitW * size;
		const ch = cw / ASPECT;
		const angle = (drift - 0.5) * 14 + angleJitter * (0.3 + drift);
		const cx = width / 2 + (drift - 0.5) * width * 0.03;
		const cy = height / 2 + (drift - 0.5) * height * 0.03;
		const x0 = cx - cw / 2;
		const y0 = cy - ch / 2;
		const edge = Math.max(1.2, cw * 0.004);

		let out = el('rect', { width, height, fill: background });

		// Halo lembut di belakang kaset supaya bidang kosong di sekelilingnya
		// tetap terasa bagian dari komposisi, bukan sisa.
		out += el('circle', { cx, cy, r: cw * 0.5, fill: accentFill, 'fill-opacity': 0.09 });

		let body = '';
		// Bayangan jatuh: salinan badan bergeser, tanpa filter.
		body += el('rect', {
			x: x0 + cw * 0.012,
			y: y0 + ch * 0.035,
			width: cw,
			height: ch,
			rx: cw * 0.045,
			fill: '#000000',
			'fill-opacity': 0.18
		});
		// Badan kaset dan garis bevel di dalamnya.
		body += el('rect', {
			x: x0,
			y: y0,
			width: cw,
			height: ch,
			rx: cw * 0.045,
			fill: shellFill,
			stroke: '#000000',
			'stroke-width': edge,
			'stroke-opacity': 0.3
		});
		body += el('rect', {
			x: x0 + cw * 0.018,
			y: y0 + ch * 0.028,
			width: cw * 0.964,
			height: ch * 0.944,
			rx: cw * 0.036,
			fill: 'none',
			stroke: '#ffffff',
			'stroke-width': edge,
			'stroke-opacity': 0.2
		});
		// Takik pelindung tulis di tepi atas.
		for (const side of [-1, 1]) {
			body += el('rect', {
				x: cx + side * cw * 0.28 - cw * 0.035,
				y: y0 + ch * 0.012,
				width: cw * 0.07,
				height: ch * 0.03,
				rx: cw * 0.008,
				fill: '#000000',
				'fill-opacity': 0.28
			});
		}

		// Label kertas: bidang terang, pita garis kelima warna di atasnya,
		// dan garis tulis di bawah jendela.
		const labelX = x0 + cw * 0.06;
		const labelY = y0 + ch * 0.07;
		const labelW = cw * 0.88;
		const labelH = ch * 0.6;
		body += el('rect', {
			x: labelX,
			y: labelY,
			width: labelW,
			height: labelH,
			rx: cw * 0.02,
			fill: labelFill,
			stroke: '#000000',
			'stroke-width': edge,
			'stroke-opacity': 0.18
		});
		const stripeH = ch * 0.055;
		const segW = labelW / COLORS;
		const labelR = cw * 0.02;
		for (let i = 0; i < COLORS; i++) {
			const sx = labelX + segW * i;
			const fill = sorted[(i + colorOffset) % (COLORS - 1)];
			// Segmen ujung mengikuti sudut membulat label; tengah cukup rect.
			if (i === 0) {
				body += el('path', {
					d: `M ${sx + labelR} ${labelY} L ${sx + segW} ${labelY} L ${sx + segW} ${labelY + stripeH} L ${sx} ${labelY + stripeH} L ${sx} ${labelY + labelR} Q ${sx} ${labelY} ${sx + labelR} ${labelY} Z`,
					fill
				});
			} else if (i === COLORS - 1) {
				body += el('path', {
					d: `M ${sx} ${labelY} L ${sx + segW - labelR} ${labelY} Q ${sx + segW} ${labelY} ${sx + segW} ${labelY + labelR} L ${sx + segW} ${labelY + stripeH} L ${sx} ${labelY + stripeH} Z`,
					fill
				});
			} else {
				body += el('rect', { x: sx, y: labelY, width: segW, height: stripeH, fill });
			}
		}
		// Penutup sudut membulat pita garis mengikuti label.
		body += el('rect', {
			x: labelX,
			y: labelY,
			width: labelW,
			height: labelH,
			rx: cw * 0.02,
			fill: 'none',
			stroke: '#000000',
			'stroke-width': edge,
			'stroke-opacity': 0.18
		});
		for (let i = 0; i < lineWidths.length; i++) {
			const ly = y0 + ch * (0.585 + i * 0.045);
			body += el('rect', {
				x: cx - cw * lineWidths[i],
				y: ly,
				width: cw * lineWidths[i] * 2,
				height: Math.max(1.2, ch * 0.012),
				rx: ch * 0.006,
				fill: tapeFill,
				'fill-opacity': 0.35
			});
		}

		// Lencana sisi A (segitiga putar) di kiri jendela dan batang
		// equalizer di kanan, keduanya tanpa huruf.
		const badgeX = x0 + cw * 0.125;
		const badgeY = y0 + ch * 0.39;
		const badgeR = cw * 0.032;
		body += el('circle', { cx: badgeX, cy: badgeY, r: badgeR, fill: accentFill });
		body += el('path', {
			d: `M ${badgeX - badgeR * 0.32} ${badgeY - badgeR * 0.45} L ${badgeX + badgeR * 0.52} ${badgeY} L ${badgeX - badgeR * 0.32} ${badgeY + badgeR * 0.45} Z`,
			fill: labelFill
		});
		for (let i = 0; i < eqHeights.length; i++) {
			const barH = ch * 0.11 * eqHeights[i];
			body += el('rect', {
				x: x0 + cw * (0.838 + i * 0.026),
				y: badgeY - barH / 2,
				width: cw * 0.014,
				height: barH,
				rx: cw * 0.007,
				fill: accentFill,
				'fill-opacity': 0.75
			});
		}

		// Jendela bening: bingkai gelap tempat gulungan pita terlihat.
		const winX = cx - cw * 0.31;
		const winY = y0 + ch * 0.24;
		const winW = cw * 0.62;
		const winH = ch * 0.3;
		body += el('rect', {
			x: winX,
			y: winY,
			width: winW,
			height: winH,
			rx: cw * 0.03,
			fill: tapeFill,
			stroke: '#000000',
			'stroke-width': Math.max(1.2, cw * 0.006),
			'stroke-opacity': 0.35
		});

		// Dua gulungan: spread 0 sama besar, spread 1 satu penuh dan satu
		// nyaris tinggal hub-nya. Sisi penuh ditentukan seed.
		const reelY = winY + winH / 2;
		const reelXs = [cx - cw * 0.185, cx + cw * 0.185];
		const hubR = cw * 0.04;
		const midR = cw * 0.066;
		const maxR = cw * 0.088;
		const bigR = midR + (maxR - midR) * spread;
		const smallR = midR - (midR - hubR - cw * 0.004) * spread;
		const packRs = fullOnLeft ? [bigR, smallR] : [smallR, bigR];

		// Untai pita yang menghubungkan kedua gulungan, di atas dan bawah.
		for (const side of [-1, 1]) {
			const sy = reelY + side * Math.min(packRs[0], packRs[1]) * 0.92;
			body += el('line', {
				x1: reelXs[0],
				y1: sy,
				x2: reelXs[1],
				y2: sy,
				stroke: sorted[1],
				'stroke-width': Math.max(1, cw * 0.008),
				'stroke-opacity': side < 0 ? 0.45 : 0.8
			});
		}

		for (let i = 0; i < 2; i++) {
			const rx = reelXs[i];
			const packR = packRs[i];
			// Gulungan pita dengan cincin lapisan lilitannya.
			body += el('circle', {
				cx: rx,
				cy: reelY,
				r: packR,
				fill: tapeFill,
				stroke: sorted[1],
				'stroke-width': Math.max(1, cw * 0.004),
				'stroke-opacity': 0.9
			});
			for (const frac of [0.82, 0.64]) {
				if (packR * frac > hubR + cw * 0.006) {
					body += el('circle', {
						cx: rx,
						cy: reelY,
						r: packR * frac,
						fill: 'none',
						stroke: sorted[2],
						'stroke-width': Math.max(0.8, cw * 0.0035),
						'stroke-opacity': 0.5
					});
				}
			}
			// Hub terang bergigi enam: takik gelap mengelilingi lubang tengah.
			body += el('circle', { cx: rx, cy: reelY, r: hubR, fill: labelFill });
			for (let k = 0; k < 6; k++) {
				const toothAngle = hubPhases[i] + k * 60;
				const rad = (toothAngle * Math.PI) / 180;
				const tx = rx + Math.cos(rad) * hubR * 0.74;
				const ty = reelY + Math.sin(rad) * hubR * 0.74;
				body += el('rect', {
					x: tx - hubR * 0.17,
					y: ty - hubR * 0.3,
					width: hubR * 0.34,
					height: hubR * 0.6,
					rx: hubR * 0.1,
					fill: tapeFill,
					transform: `rotate(${toothAngle + 90} ${tx} ${ty})`
				});
			}
			body += el('circle', { cx: rx, cy: reelY, r: hubR * 0.34, fill: tapeFill });
			body += el('circle', { cx: rx, cy: reelY, r: hubR * 0.13, fill: labelFill });
		}

		// Kilau kaca jendela: dua bidang miring tipis di atas gulungan.
		body += el('path', {
			d: `M ${winX + winW * 0.56} ${winY} L ${winX + winW * 0.72} ${winY} L ${winX + winW * 0.5} ${winY + winH} L ${winX + winW * 0.34} ${winY + winH} Z`,
			fill: '#ffffff',
			'fill-opacity': 0.09
		});
		body += el('path', {
			d: `M ${winX + winW * 0.78} ${winY} L ${winX + winW * 0.84} ${winY} L ${winX + winW * 0.62} ${winY + winH} L ${winX + winW * 0.56} ${winY + winH} Z`,
			fill: '#ffffff',
			'fill-opacity': 0.06
		});

		// Bidang trapesium bawah khas kaset, dengan dua lubang besar,
		// celah tengah, dan dua lubang kecil.
		const trapTop = y0 + ch * 0.74;
		const trapBottom = y0 + ch * 0.965;
		body += el('path', {
			d: `M ${x0 + cw * 0.18} ${trapTop} L ${x0 + cw * 0.82} ${trapTop} L ${x0 + cw * 0.92} ${trapBottom} L ${x0 + cw * 0.08} ${trapBottom} Z`,
			fill: '#000000',
			'fill-opacity': 0.16,
			stroke: '#000000',
			'stroke-width': edge,
			'stroke-opacity': 0.22
		});
		for (const side of [-1, 1]) {
			const holeX = cx + side * cw * 0.24;
			const holeY = y0 + ch * 0.855;
			body += el('circle', {
				cx: holeX,
				cy: holeY,
				r: cw * 0.045,
				fill: tapeFill,
				stroke: labelFill,
				'stroke-width': Math.max(1, cw * 0.005),
				'stroke-opacity': 0.55
			});
			body += el('circle', { cx: holeX, cy: holeY, r: cw * 0.02, fill: sorted[1] });
			body += el('circle', {
				cx: cx + side * cw * 0.1,
				cy: y0 + ch * 0.92,
				r: cw * 0.014,
				fill: tapeFill,
				'fill-opacity': 0.85
			});
		}
		body += el('rect', {
			x: cx - cw * 0.08,
			y: y0 + ch * 0.8,
			width: cw * 0.16,
			height: ch * 0.07,
			rx: cw * 0.012,
			fill: tapeFill,
			'fill-opacity': 0.85
		});

		// Sekrup empat sudut dengan celah yang sudutnya dari seed.
		const screwR = Math.max(2, cw * 0.016);
		const screwPts: [number, number][] = [
			[x0 + cw * 0.035, y0 + ch * 0.07],
			[x0 + cw * 0.965, y0 + ch * 0.07],
			[x0 + cw * 0.035, y0 + ch * 0.93],
			[x0 + cw * 0.965, y0 + ch * 0.93]
		];
		for (let i = 0; i < screwPts.length; i++) {
			const [sx, sy] = screwPts[i];
			body += el('circle', {
				cx: sx,
				cy: sy,
				r: screwR,
				fill: labelFill,
				stroke: '#000000',
				'stroke-width': Math.max(0.8, cw * 0.003),
				'stroke-opacity': 0.35
			});
			body += el('line', {
				x1: sx - screwR * 0.7,
				y1: sy,
				x2: sx + screwR * 0.7,
				y2: sy,
				stroke: tapeFill,
				'stroke-width': Math.max(0.8, screwR * 0.35),
				'stroke-linecap': 'round',
				transform: `rotate(${screwAngles[i]} ${sx} ${sy})`
			});
		}

		out += el('g', { transform: `rotate(${angle} ${cx} ${cy})` }, body);
		return out;
	}
};

export default cassetteTape;
