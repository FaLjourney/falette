import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 10, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.25, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.75, max: 1.2, step: 0.05, default: 1 };

const COLORS = 5;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Kind = 'drum' | 'cymbal' | 'hihat' | 'china';

interface Piece {
	kind: Kind;
	/** Posisi dalam satuan kit: x ke kanan, y ke bawah, bass di sekitar pusat. */
	x: number;
	y: number;
	r: number;
	lugs: number;
}

/**
 * Susunan set drum baku dilihat dari atas, urut penambahan kepingnya:
 * bass, snare, hi-hat, tom, dan crash dulu (kit terkecil yang tetap
 * dikenali), lalu tom kedua, floor tom, ride, splash, dan china.
 * Kiri-kanan mengikuti sudut pandang drummer: snare dan hi-hat di kiri,
 * floor tom dan ride di kanan, simbal crash di baris atas.
 */
const PIECES: readonly Piece[] = [
	{ kind: 'drum', x: 0, y: 0.2, r: 0.34, lugs: 10 },
	{ kind: 'drum', x: -0.52, y: 0.3, r: 0.23, lugs: 8 },
	{ kind: 'hihat', x: -0.82, y: 0.02, r: 0.25, lugs: 0 },
	{ kind: 'drum', x: -0.21, y: -0.24, r: 0.19, lugs: 6 },
	{ kind: 'cymbal', x: -0.6, y: -0.5, r: 0.29, lugs: 0 },
	{ kind: 'drum', x: 0.23, y: -0.26, r: 0.22, lugs: 7 },
	{ kind: 'drum', x: 0.6, y: 0.24, r: 0.26, lugs: 8 },
	{ kind: 'cymbal', x: 0.74, y: -0.34, r: 0.33, lugs: 0 },
	{ kind: 'cymbal', x: -0.04, y: -0.64, r: 0.17, lugs: 0 },
	{ kind: 'china', x: -0.9, y: -0.28, r: 0.23, lugs: 0 }
];

interface Placed extends Piece {
	cx: number;
	cy: number;
	rPx: number;
	color: number;
	phase: number;
}

/**
 * Set drum dari atas: tiap drum lingkaran bercincin tepi (shell), muka
 * (head) sewarna latar, baut lug mengelilingi tepi, dan titik tengah;
 * simbal lingkaran lebih tipis dengan alur konsentris, kubah (bell) di
 * tengah, dan kaki stand menjulur keluar. density menambah keping kit,
 * size memperbesar drum/simbalnya, spread merenggangkan susunannya.
 */
const drumKit: PatternModule = {
	id: 'drum-kit',
	name: 'Drum Kit',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Drum sedikit lebih besar dan susunan sedikit rapat supaya cincin
	// tepi dan titik tengahnya tetap terbaca di thumbnail.
	thumbParams: { density: 8, size: 1.1, spread: 0.95 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);

		// Seed: geseran warna, putaran halus seluruh kit, dan sudut stik.
		const colorOffset = Math.floor(rng() * COLORS);
		const rotation = (rng() - 0.5) * 0.1;
		const stickAngle = -0.65 + (rng() - 0.5) * 0.35;
		const cosR = Math.cos(rotation);
		const sinR = Math.sin(rotation);

		// Skala kit mengikuti sisi terpendek; posisi direnggangkan mengikuti
		// rasio kanvas (dibatasi) supaya kit mengisi bidang potret maupun
		// lanskap tanpa lingkaran ikut lonjong.
		const unit = Math.min(width, height);
		const scale = unit * 0.42;
		const stretchX = clamp(width / height, 1, 1.55);
		const stretchY = clamp(height / width, 1, 1.55);
		// Kit sedikit keping condong ke kiri, kit penuh ke kanan; geser
		// pusatnya supaya susunan tetap seimbang di tengah bidang.
		const xShift = density < 8 ? (8 - density) * 0.045 : -(density - 8) * 0.02;
		const place = (x: number, y: number): [number, number] => {
			x += xShift;
			const dy = y - 0.06;
			const rx = x * cosR - dy * sinR;
			const ry = x * sinR + dy * cosR;
			return [
				width / 2 + rx * scale * spread * stretchX,
				height / 2 + ry * scale * spread * stretchY
			];
		};

		const placed: Placed[] = PIECES.slice(0, density).map((piece, i) => {
			const [cx, cy] = place(piece.x + (rng() - 0.5) * 0.03, piece.y + (rng() - 0.5) * 0.03);
			return {
				...piece,
				cx,
				cy,
				rPx: piece.r * scale * size,
				color: (i + colorOffset) % COLORS,
				phase: rng() * TAU
			};
		});
		const bass = placed[0];
		const snare = placed[1];

		let out = el('rect', { width, height, fill: background });

		// Karpet panggung elips di bawah kit: mengisi bidang mengikuti
		// rasio kanvas dan menambatkan susunan lingkaran di tengahnya.
		const rug = colors[(colorOffset + 3) % COLORS];
		out += el('ellipse', {
			cx: width / 2,
			cy: height / 2,
			rx: width * 0.46,
			ry: height * 0.44,
			fill: rug,
			'fill-opacity': 0.09,
			stroke: rug,
			'stroke-width': Math.max(1.5, unit * 0.008),
			'stroke-opacity': 0.4
		});
		out += el('ellipse', {
			cx: width / 2,
			cy: height / 2,
			rx: width * 0.425,
			ry: height * 0.405,
			fill: 'none',
			stroke: rug,
			'stroke-width': Math.max(1, unit * 0.004),
			'stroke-opacity': 0.22
		});

		// Bayangan lembut tiap keping, digeser ke bawah.
		for (const piece of placed) {
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy + piece.rPx * 0.07,
				r: piece.rPx,
				fill: '#000000',
				'fill-opacity': 0.14
			});
		}

		// Dudukan tom menempel ke bass, kaki stand simbal/snare menjulur
		// keluar dari bawah lingkaran, dan pedal bass di depan throne.
		const standWidth = Math.max(1.5, unit * 0.007);
		for (const piece of placed.slice(3)) {
			if (piece.kind !== 'drum' || piece.y > 0) continue;
			out += el('line', {
				x1: bass.cx,
				y1: bass.cy,
				x2: piece.cx,
				y2: piece.cy,
				stroke: '#000000',
				'stroke-width': standWidth,
				'stroke-opacity': 0.35,
				'stroke-linecap': 'round'
			});
		}
		for (const piece of placed) {
			if (piece.kind === 'drum' && piece !== snare) continue;
			for (let leg = 0; leg < 3; leg++) {
				const angle = piece.phase + (leg * TAU) / 3;
				const footX = piece.cx + Math.cos(angle) * piece.rPx * 1.12;
				const footY = piece.cy + Math.sin(angle) * piece.rPx * 1.18;
				out += el('line', {
					x1: piece.cx,
					y1: piece.cy,
					x2: footX,
					y2: footY,
					stroke: '#000000',
					'stroke-width': standWidth,
					'stroke-opacity': 0.35,
					'stroke-linecap': 'round'
				});
				out += el('circle', {
					cx: footX,
					cy: footY,
					r: Math.max(1.2, unit * 0.006),
					fill: '#000000',
					'fill-opacity': 0.4
				});
			}
		}
		const pedal = [place(0.09, 0.57), place(0.19, 0.57), place(0.22, 0.7), place(0.06, 0.7)]
			.map(([x, y]) => `${num(x)} ${num(y)}`)
			.join('L');
		out += el('path', {
			d: `M${pedal}Z`,
			fill: '#000000',
			'fill-opacity': 0.32,
			stroke: '#000000',
			'stroke-width': Math.max(1, unit * 0.004),
			'stroke-opacity': 0.25
		});

		// Throne (kursi drummer) di bawah bass: bantalan bundar bercincin.
		const [throneX, throneY] = place(0, 0.84);
		const throneR = 0.16 * scale * size;
		for (let leg = 0; leg < 3; leg++) {
			const angle = rotation + Math.PI / 2 + (leg * TAU) / 3;
			out += el('line', {
				x1: throneX,
				y1: throneY,
				x2: throneX + Math.cos(angle) * throneR * 1.3,
				y2: throneY + Math.sin(angle) * throneR * 1.3,
				stroke: '#000000',
				'stroke-width': standWidth,
				'stroke-opacity': 0.35,
				'stroke-linecap': 'round'
			});
		}
		out += el('circle', {
			cx: throneX,
			cy: throneY + throneR * 0.08,
			r: throneR,
			fill: '#000000',
			'fill-opacity': 0.14
		});
		out += el('circle', {
			cx: throneX,
			cy: throneY,
			r: throneR,
			fill: colors[(colorOffset + 1) % COLORS],
			stroke: '#000000',
			'stroke-width': Math.max(1, throneR * 0.05),
			'stroke-opacity': 0.22
		});
		out += el('circle', {
			cx: throneX,
			cy: throneY,
			r: throneR * 0.68,
			fill: 'none',
			stroke: background,
			'stroke-width': Math.max(1, throneR * 0.07),
			'stroke-opacity': 0.55
		});
		out += el('circle', {
			cx: throneX,
			cy: throneY,
			r: Math.max(1.5, throneR * 0.12),
			fill: background
		});

		// Drum dulu, simbal di atasnya karena simbal memang menggantung
		// menutupi tepi tom dan snare.
		for (const piece of placed.filter((p) => p.kind === 'drum')) {
			const fill = colors[piece.color];
			const accent = colors[(piece.color + 2) % COLORS];
			// Shell berwarna, muka sewarna latar di dalamnya.
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx,
				fill,
				stroke: '#000000',
				'stroke-width': Math.max(1, piece.rPx * 0.045),
				'stroke-opacity': 0.22
			});
			out += el('circle', { cx: piece.cx, cy: piece.cy, r: piece.rPx * 0.84, fill: background });
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx * 0.84,
				fill: 'none',
				stroke: fill,
				'stroke-width': Math.max(1, piece.rPx * 0.05),
				'stroke-opacity': 0.6
			});
			// Cincin putus-putus di muka, seperti lingkaran peredam.
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx * 0.6,
				fill: 'none',
				stroke: fill,
				'stroke-width': Math.max(1, piece.rPx * 0.045),
				'stroke-opacity': 0.35,
				'stroke-dasharray': `${num(piece.rPx * 0.16)} ${num(piece.rPx * 0.11)}`
			});
			// Baut lug mengelilingi cincin tepi.
			for (let lug = 0; lug < piece.lugs; lug++) {
				const angle = piece.phase + (lug * TAU) / piece.lugs;
				out += el('circle', {
					cx: piece.cx + Math.cos(angle) * piece.rPx * 0.92,
					cy: piece.cy + Math.sin(angle) * piece.rPx * 0.92,
					r: Math.max(1.1, piece.rPx * 0.05),
					fill: background,
					stroke: '#000000',
					'stroke-width': Math.max(0.6, piece.rPx * 0.02),
					'stroke-opacity': 0.25
				});
			}
			if (piece === bass) {
				// Lubang port di muka bass dan lengkung aksen di atasnya.
				const portAngle = rotation + 0.8;
				out += el('circle', {
					cx: piece.cx + Math.cos(portAngle) * piece.rPx * 0.48,
					cy: piece.cy + Math.sin(portAngle) * piece.rPx * 0.48,
					r: piece.rPx * 0.17,
					fill: '#000000',
					'fill-opacity': 0.55,
					stroke: accent,
					'stroke-width': Math.max(1, piece.rPx * 0.04),
					'stroke-opacity': 0.8
				});
				const arcR = piece.rPx * 0.42;
				const a0 = rotation + Math.PI * 1.15;
				const a1 = rotation + Math.PI * 1.85;
				out += el('path', {
					d:
						`M${num(piece.cx + Math.cos(a0) * arcR)} ${num(piece.cy + Math.sin(a0) * arcR)}` +
						`A${num(arcR)} ${num(arcR)} 0 0 1 ` +
						`${num(piece.cx + Math.cos(a1) * arcR)} ${num(piece.cy + Math.sin(a1) * arcR)}`,
					fill: 'none',
					stroke: accent,
					'stroke-width': Math.max(1.5, piece.rPx * 0.07),
					'stroke-linecap': 'round'
				});
			}
			// Titik tengah dan cincin kecil mengelilinginya.
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx * 0.17,
				fill: 'none',
				stroke: accent,
				'stroke-width': Math.max(1, piece.rPx * 0.04),
				'stroke-opacity': 0.55
			});
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: Math.max(1.5, piece.rPx * 0.09),
				fill: accent
			});
		}

		for (const piece of placed.filter((p) => p.kind !== 'drum')) {
			const fill = colors[piece.color];
			const accent = colors[(piece.color + 2) % COLORS];
			if (piece.kind === 'hihat') {
				// Simbal bawah hi-hat mengintip bergeser dari yang atas.
				out += el('circle', {
					cx: piece.cx - piece.rPx * 0.09,
					cy: piece.cy + piece.rPx * 0.09,
					r: piece.rPx * 0.97,
					fill: accent,
					'fill-opacity': 0.75,
					stroke: '#000000',
					'stroke-width': Math.max(1, piece.rPx * 0.04),
					'stroke-opacity': 0.2
				});
			}
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx,
				fill,
				stroke: '#000000',
				'stroke-width': Math.max(1, piece.rPx * 0.04),
				'stroke-opacity': 0.22
			});
			if (piece.kind === 'china') {
				// Tepi china terangkat: cincin tebal di kelilingnya.
				out += el('circle', {
					cx: piece.cx,
					cy: piece.cy,
					r: piece.rPx * 0.9,
					fill: 'none',
					stroke: accent,
					'stroke-width': Math.max(1.5, piece.rPx * 0.13),
					'stroke-opacity': 0.75
				});
			}
			// Alur bubut konsentris di badan simbal.
			for (const groove of [0.78, 0.6, 0.43]) {
				out += el('circle', {
					cx: piece.cx,
					cy: piece.cy,
					r: piece.rPx * groove,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1, piece.rPx * 0.035),
					'stroke-opacity': 0.35
				});
			}
			// Kubah bell dan baut tengahnya.
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx * 0.27,
				fill: accent,
				stroke: '#000000',
				'stroke-width': Math.max(1, piece.rPx * 0.035),
				'stroke-opacity': 0.2
			});
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: piece.rPx * 0.15,
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(1, piece.rPx * 0.04),
				'stroke-opacity': 0.5
			});
			out += el('circle', {
				cx: piece.cx,
				cy: piece.cy,
				r: Math.max(1.5, piece.rPx * 0.08),
				fill: background,
				stroke: '#000000',
				'stroke-width': Math.max(0.6, piece.rPx * 0.02),
				'stroke-opacity': 0.3
			});
		}

		// Sepasang stik menyilang di atas snare, ujungnya mengarah ke tom.
		const stickFill = colors[(colorOffset + 4) % COLORS];
		for (const side of [-1, 1]) {
			const angle = stickAngle + side * 0.22 + rotation;
			const ux = Math.cos(angle);
			const uy = Math.sin(angle);
			const px = -uy;
			const py = ux;
			const length = scale * 0.52 * size;
			const startX = snare.cx + px * side * scale * 0.05 - ux * length * 0.2;
			const startY = snare.cy + py * side * scale * 0.05 - uy * length * 0.2;
			const endX = startX + ux * length;
			const endY = startY + uy * length;
			const buttHalf = Math.max(1.2, scale * 0.02 * size);
			const tipHalf = Math.max(0.7, scale * 0.01 * size);
			out += el('path', {
				d:
					`M${num(startX + px * buttHalf)} ${num(startY + py * buttHalf)}` +
					`L${num(endX + px * tipHalf)} ${num(endY + py * tipHalf)}` +
					`L${num(endX - px * tipHalf)} ${num(endY - py * tipHalf)}` +
					`L${num(startX - px * buttHalf)} ${num(startY - py * buttHalf)}Z`,
				fill: stickFill,
				stroke: '#000000',
				'stroke-width': Math.max(0.6, unit * 0.003),
				'stroke-opacity': 0.25,
				'stroke-linejoin': 'round'
			});
			out += el('circle', {
				cx: endX,
				cy: endY,
				r: Math.max(1.5, scale * 0.03 * size),
				fill: background,
				stroke: stickFill,
				'stroke-width': Math.max(1, scale * 0.012 * size)
			});
		}
		return out;
	}
};

export default drumKit;
