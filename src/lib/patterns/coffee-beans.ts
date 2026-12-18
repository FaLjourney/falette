import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 9 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Proporsi warna biji: dua warna sangrai dominan, sisanya penyeimbang,
// tapi kelimanya selalu muncul berapa pun seed-nya.
const COLOR_SEQUENCE = [0, 1, 0, 2, 1, 0, 3, 2, 1, 4];
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Biji kopi elips berbelah tengah, tersebar berputar acak seperti tumpahan
 * di atas bidang hangat: belahan berbentuk S sewarna latar, sorotan tipis
 * di satu lobus, dan bubuk kopi halus di sela-selanya. Spread rendah
 * mengumpulkan biji di tengah, spread tinggi menyebarkannya sampai tepi.
 */
const coffeeBeans: PatternModule = {
	id: 'coffee-beans',
	name: 'Coffee Beans',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Biji lebih sedikit dan lebih besar di thumbnail supaya belahan
	// tengahnya terbaca pada ukuran kecil.
	thumbParams: { density: 6, size: 1.25, spread: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const aspect = width / height;
		// Jumlah biji mengikuti luas relatif terhadap sisi terpendek, jadi
		// kerapatan terasa sama di potret maupun lanskap. Dibatasi supaya
		// jumlah elemen tetap aman di rasio ekstrem.
		const count = Math.min(
			600,
			Math.max(12, Math.round(density * density * Math.max(aspect, 1 / aspect)))
		);
		const cols = Math.max(1, Math.ceil(Math.sqrt(count * aspect)));
		const rows = Math.max(1, Math.ceil(count / cols));
		const cellW = width / cols;
		const cellH = height / rows;
		const cell = Math.sqrt(cellW * cellH);
		const colorOffset = Math.floor(rng() * COLOR_SEQUENCE.length);
		// Spread memetakan posisi kisi: rendah mengerut ke tengah kanvas,
		// tinggi meregang melewati tepi. Saat terkumpul sudut-sudutnya
		// ditarik lebih dalam, jadi tumpukannya membulat, bukan persegi.
		const reach = 0.64 + spread * 0.66;
		const jitter = 0.16 + spread * 0.34;
		const place = (u: number, v: number) => {
			const dx = u - 0.5;
			const dy = v - 0.5;
			const pull = (1 - spread) * 0.38;
			return {
				x: (0.5 + dx * reach * (1 - pull * (2 * dy) ** 2)) * width,
				y: (0.5 + dy * reach * (1 - pull * (2 * dx) ** 2)) * height
			};
		};

		interface Bean {
			x: number;
			y: number;
			angle: number;
			length: number;
			widthRatio: number;
			bend: number;
			flip: number;
			color: string;
		}
		const beans: Bean[] = [];
		for (let i = 0; i < count; i++) {
			const col = i % cols;
			const row = Math.floor(i / cols);
			const u = (col + 0.5 + (rng() * 2 - 1) * jitter) / cols;
			const v = (row + 0.5 + (rng() * 2 - 1) * jitter) / rows;
			// Kebanyakan biji seukuran, sesekali satu yang menonjol besar.
			const scale = lerp(0.78, 1.2, rng()) * (rng() < 0.08 ? 1.3 : 1);
			const pos = place(u, v);
			beans.push({
				x: pos.x,
				y: pos.y,
				angle: rng() * 180,
				length: cell * 1.08 * size * scale,
				// Sebagian biji lebih bulat (peaberry), sebagian lebih ramping.
				widthRatio: lerp(0.62, 0.84, rng()),
				bend: (rng() * 2 - 1) * 0.55,
				flip: rng() < 0.5 ? 1 : -1,
				color: colors[COLOR_SEQUENCE[(i + colorOffset) % COLOR_SEQUENCE.length]]
			});
		}
		// Biji kecil digambar dulu (di belakang, sedikit pudar), yang besar
		// di depan, supaya tumpukannya terasa berlapis.
		beans.sort((a, b) => a.length - b.length);

		let out = el('rect', { width, height, fill: background });
		// Bidang hangat: gradien radial lembut dari warna palet, berlapis
		// beberapa bercak besar di bawah biji-bijinya.
		out += el(
			'defs',
			{},
			el(
				'radialGradient',
				{ id: 'coffee-beans-warm' },
				el('stop', { offset: '0%', 'stop-color': colors[3], 'stop-opacity': 0.3 }) +
					el('stop', { offset: '55%', 'stop-color': colors[1], 'stop-opacity': 0.14 }) +
					el('stop', { offset: '100%', 'stop-color': colors[1], 'stop-opacity': 0 })
			)
		);
		for (let i = 0; i < 3; i++) {
			const ex = width * lerp(0.15, 0.85, rng());
			const ey = height * lerp(0.15, 0.85, rng());
			const erx = Math.max(width, height) * lerp(0.42, 0.62, rng());
			out += el('ellipse', {
				cx: ex,
				cy: ey,
				rx: erx,
				ry: erx * lerp(0.6, 0.85, rng()),
				fill: 'url(#coffee-beans-warm)',
				transform: `rotate(${num(rng() * 180)} ${num(ex)} ${num(ey)})`
			});
		}
		// Bubuk kopi: titik-titik halus satu path di sela biji, mengikuti
		// sebaran yang sama supaya tidak mengotori tepi saat terkumpul.
		let grounds = '';
		const groundCount = Math.round(count * 1.4);
		for (let i = 0; i < groundCount; i++) {
			const { x: gx, y: gy } = place(rng(), rng());
			const len = cell * lerp(0.02, 0.05, rng()) * size;
			const a = rng() * Math.PI * 2;
			grounds += `M${num(gx)} ${num(gy)}L${num(gx + Math.cos(a) * len)} ${num(gy + Math.sin(a) * len)}`;
		}
		out += el('path', {
			d: grounds,
			fill: 'none',
			stroke: colors[4],
			'stroke-width': Math.max(1, cell * 0.035 * size),
			'stroke-linecap': 'round',
			'stroke-opacity': 0.45
		});

		beans.forEach((bean, index) => {
			const h = bean.length / 2;
			const w = (bean.length * bean.widthRatio) / 2;
			const opacity = beans.length === 1 ? 1 : lerp(0.86, 1, index / (beans.length - 1));
			// Badan biji: oval berujung agak runcing di kedua kutubnya.
			const body =
				`M0 ${num(-h)}` +
				`C${num(w * 0.78)} ${num(-h * 0.92)} ${num(w)} ${num(-h * 0.35)} ${num(w)} 0` +
				`C${num(w)} ${num(h * 0.35)} ${num(w * 0.78)} ${num(h * 0.92)} 0 ${num(h)}` +
				`C${num(-w * 0.78)} ${num(h * 0.92)} ${num(-w)} ${num(h * 0.35)} ${num(-w)} 0` +
				`C${num(-w)} ${num(-h * 0.35)} ${num(-w * 0.78)} ${num(-h * 0.92)} 0 ${num(-h)}Z`;
			// Belahan tengah khas biji kopi: kurva S sewarna latar dari
			// kutub ke kutub, lengkungnya beda tiap biji.
			const crease =
				`M${num(bean.bend * w * 0.3)} ${num(-h * 0.84)}` +
				`C${num(bean.bend * w)} ${num(-h * 0.34)} ` +
				`${num(-bean.bend * w)} ${num(h * 0.34)} ` +
				`${num(-bean.bend * w * 0.3)} ${num(h * 0.84)}`;
			// Sorotan mengikuti lobus kiri, memberi rasa cembung.
			const highlight =
				`M${num(-w * 0.52)} ${num(-h * 0.56)}` +
				`Q${num(-w * 0.8)} 0 ${num(-w * 0.48)} ${num(h * 0.56)}`;
			const children =
				el('path', {
					d: body,
					fill: bean.color,
					'fill-opacity': opacity,
					stroke: background,
					'stroke-width': Math.max(0.8, bean.length * 0.018),
					'stroke-opacity': 0.35
				}) +
				el('path', {
					d: highlight,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1, w * 0.14),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.22
				}) +
				el('path', {
					d: crease,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1.2, w * 0.17),
					'stroke-linecap': 'round',
					'stroke-opacity': 0.92
				});
			out += el(
				'g',
				{
					transform:
						`translate(${num(bean.x)} ${num(bean.y)}) ` +
						`rotate(${num(bean.angle)}) scale(${bean.flip} 1)`
				},
				children
			);
		});
		return out;
	}
};

export default coffeeBeans;
