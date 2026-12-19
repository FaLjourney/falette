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

		// Posisi direnggangkan mengikuti rasio kanvas supaya kit mengisi
		// bidang potret maupun lanskap tanpa lingkaran ikut lonjong:
		// sumbu panjang direnggangkan, sumbu pendek sedikit dirapatkan
		// (lantai 0,88) supaya skala bisa naik dan kit potret tidak
		// berhenti di separuh tinggi bidang.
		const unit = Math.min(width, height);
		const aspect = width / height;
		const stretchX = clamp(aspect ** 0.65, 0.88, 1.68);
		const stretchY = clamp((1 / aspect) ** 0.65, 0.88, 1.68);
		const rotate = (x: number, y: number): [number, number] => {
			const dy = y - 0.06;
			return [x * cosR - dy * sinR, x * sinR + dy * cosR];
		};

		// Jitter dan fase digambar dulu (urutan rng sama seperti semula)
		// supaya ekstensi kit sebenarnya bisa dihitung sebelum skala
		// ditetapkan.
		const raw = PIECES.slice(0, density).map((piece, i) => ({
			piece,
			i,
			rot: rotate(piece.x + (rng() - 0.5) * 0.03, piece.y + (rng() - 0.5) * 0.03),
			phase: rng() * TAU
		}));

		// Ujung stik relatif pusat snare, dalam satuan skala.
		const sticks = [-1, 1].map((side) => {
			const angle = stickAngle + side * 0.22 + rotation;
			const ux = Math.cos(angle);
			const uy = Math.sin(angle);
			const length = 0.52 * size;
			const start: [number, number] = [
				-uy * side * 0.05 - ux * length * 0.2,
				ux * side * 0.05 - uy * length * 0.2
			];
			return {
				px: -uy,
				py: ux,
				start,
				end: [start[0] + ux * length, start[1] + uy * length] as [number, number]
			};
		});

		// Ekstensi penuh kit dalam koefisien skala (piksel = pusat bidang
		// + skala × koefisien): tiap keping termasuk kaki stand simbal/
		// snare (1,12r × 1,18r), bayangan drum, throne beserta kakinya,
		// pedal, dan stik. Lebar stroke dan titik kaki stand yang
		// berukuran piksel tetap ditampung margin + bantalan karpet di
		// bawah, jadi tidak ada elemen yang terpotong tepi kanvas pada
		// kombinasi density/size/spread sah mana pun, termasuk simbal
		// terluar pada spread dan size maksimum.
		interface Extent {
			x: number;
			y: number;
			hx: number;
			hy: number;
		}
		const extents: Extent[] = [];
		const coeff = (rot: [number, number]): [number, number] => [
			rot[0] * spread * stretchX,
			rot[1] * spread * stretchY
		];
		for (const { piece, i, rot } of raw) {
			const [x, y] = coeff(rot);
			const r = piece.r * size;
			const legs = piece.kind !== 'drum' || i === 1;
			extents.push({ x, y, hx: legs ? 1.12 * r : r, hy: legs ? 1.18 * r : 1.07 * r });
		}
		const [throneCoeffX, throneCoeffY] = coeff(rotate(0, 0.84));
		extents.push({ x: throneCoeffX, y: throneCoeffY, hx: 0.208 * size, hy: 0.208 * size });
		for (const [px, py] of [
			[0.09, 0.57],
			[0.19, 0.57],
			[0.22, 0.7],
			[0.06, 0.7]
		] as const) {
			const [x, y] = coeff(rotate(px, py));
			extents.push({ x, y, hx: 0, hy: 0 });
		}
		const [snareCoeffX, snareCoeffY] = coeff(raw[1].rot);
		for (const stick of sticks) {
			for (const [ox, oy] of [stick.start, stick.end]) {
				extents.push({
					x: snareCoeffX + ox,
					y: snareCoeffY + oy,
					hx: 0.03 * size,
					hy: 0.03 * size
				});
			}
		}

		// Kotak pembatas kit ditambah bantalan karpet; skala nominal
		// mengikuti sisi terpendek (sedikit lebih besar di bidang bukan
		// persegi) lalu di-clamp ke skala muat kotak itu. Di bawah clamp,
		// size/spread/density mengubah ukuran kit secara mutlak; di
		// atasnya proporsi yang berubah, bukan tepinya terpotong. Pusat
		// kotak ditaruh di pusat bidang, jadi kit sedikit maupun penuh
		// tetap seimbang tanpa geseran tebakan.
		const RUG_PAD = 0.06;
		let minX = Infinity;
		let minY = Infinity;
		let maxX = -Infinity;
		let maxY = -Infinity;
		for (const e of extents) {
			minX = Math.min(minX, e.x - e.hx);
			minY = Math.min(minY, e.y - e.hy);
			maxX = Math.max(maxX, e.x + e.hx);
			maxY = Math.max(maxY, e.y + e.hy);
		}
		minX -= RUG_PAD;
		minY -= RUG_PAD;
		maxX += RUG_PAD;
		maxY += RUG_PAD;
		const margin = clamp(unit * 0.026, 10, 30);
		const nominalScale = unit * 0.42 * (1 + 0.12 * clamp(Math.abs(Math.log2(aspect)), 0, 1));
		const scale = Math.min(
			nominalScale,
			(width - 2 * margin) / (maxX - minX),
			(height - 2 * margin) / (maxY - minY)
		);
		const originX = width / 2 - (scale * (minX + maxX)) / 2;
		const originY = height / 2 - (scale * (minY + maxY)) / 2;
		const place = (x: number, y: number): [number, number] => {
			const [rx, ry] = rotate(x, y);
			return [originX + rx * scale * spread * stretchX, originY + ry * scale * spread * stretchY];
		};

		const placed: Placed[] = raw.map(({ piece, i, rot, phase }) => ({
			...piece,
			cx: originX + rot[0] * scale * spread * stretchX,
			cy: originY + rot[1] * scale * spread * stretchY,
			rPx: piece.r * scale * size,
			color: (i + colorOffset) % COLORS,
			phase
		}));
		const bass = placed[0];
		const snare = placed[1];

		let out = el('rect', { width, height, fill: background });

		// Karpet panggung persegi membulat mengikuti kotak pembatas kit
		// (karpet drum memang persegi): menambatkan susunan tanpa jadi
		// elips telur kosong yang jauh lebih tinggi/lebar dari kitnya.
		const rug = colors[(colorOffset + 3) % COLORS];
		const rugX = originX + scale * minX;
		const rugY = originY + scale * minY;
		const rugW = scale * (maxX - minX);
		const rugH = scale * (maxY - minY);
		const rugRadius = Math.min(scale * 0.14, rugW / 4, rugH / 4);
		out += el('rect', {
			x: rugX,
			y: rugY,
			width: rugW,
			height: rugH,
			rx: rugRadius,
			fill: rug,
			'fill-opacity': 0.09,
			stroke: rug,
			'stroke-width': Math.max(1.5, unit * 0.008),
			'stroke-opacity': 0.4
		});
		const rugInset = scale * 0.032;
		out += el('rect', {
			x: rugX + rugInset,
			y: rugY + rugInset,
			width: rugW - 2 * rugInset,
			height: rugH - 2 * rugInset,
			rx: Math.max(0, rugRadius - rugInset),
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
		for (const stick of sticks) {
			const { px, py } = stick;
			const startX = snare.cx + stick.start[0] * scale;
			const startY = snare.cy + stick.start[1] * scale;
			const endX = snare.cx + stick.end[0] * scale;
			const endY = snare.cy + stick.end[1] * scale;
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
