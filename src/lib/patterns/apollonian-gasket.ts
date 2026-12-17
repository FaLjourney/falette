import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 4, step: 0.25, default: 1.5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

const COLORS = 5;
// Kedalaman maksimum menghasilkan 2.189 lingkaran; batas ini pengaman
// tambahan supaya SVG tidak pernah meledak berapa pun parameternya.
const MAX_CIRCLES = 2600;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Circle {
	x: number;
	y: number;
	r: number;
	/** Kelengkungan bertanda 1/r; lingkaran luar negatif. */
	k: number;
}

interface Complex {
	re: number;
	im: number;
}

const mul = (a: Complex, b: Complex): Complex => ({
	re: a.re * b.re - a.im * b.im,
	im: a.re * b.im + a.im * b.re
});

const csqrt = (a: Complex): Complex => {
	const r = Math.hypot(a.re, a.im);
	return {
		re: Math.sqrt((r + a.re) / 2),
		im: Math.sign(a.im || 1) * Math.sqrt(Math.max(0, (r - a.re) / 2))
	};
};

/**
 * Dua lingkaran Soddy yang menyinggung tiga lingkaran yang saling singgung,
 * dari teorema Descartes versi kompleks. Satu solusi adalah lingkaran
 * keempat yang sudah dikenal, satunya lagi mengisi celah di antaranya.
 */
function soddy(a: Circle, b: Circle, c: Circle): Circle[] {
	const trio = [a, b, c];
	const kSum = a.k + b.k + c.k;
	const kRoot = 2 * Math.sqrt(Math.max(0, a.k * b.k + b.k * c.k + c.k * a.k));
	// S = Σ kᵢzᵢ dan Q = Σ kᵢkⱼzᵢzⱼ atas pusat z sebagai bilangan kompleks.
	let s: Complex = { re: 0, im: 0 };
	let q: Complex = { re: 0, im: 0 };
	for (let i = 0; i < 3; i++) {
		s = { re: s.re + trio[i].k * trio[i].x, im: s.im + trio[i].k * trio[i].y };
		const j = (i + 1) % 3;
		const term = mul({ re: trio[i].x, im: trio[i].y }, { re: trio[j].x, im: trio[j].y });
		const w = trio[i].k * trio[j].k;
		q = { re: q.re + w * term.re, im: q.im + w * term.im };
	}
	const qRoot = csqrt(q);
	// Tanda pada kelengkungan dan pada pusat tidak selalu berpasangan sama
	// karena cabang akar kompleksnya, jadi keempat kombinasi diuji dan
	// hanya yang benar-benar singgung ketiga lingkaran yang diambil:
	// jarak pusat harus |1/k + 1/kᵢ|, berlaku untuk singgungan luar
	// maupun lingkaran luar yang melingkupi.
	const solutions: Circle[] = [];
	for (const signK of [1, -1]) {
		for (const signZ of [1, -1]) {
			const k = kSum + signK * kRoot;
			if (k === 0) continue;
			const circle: Circle = {
				x: (s.re + signZ * 2 * qRoot.re) / k,
				y: (s.im + signZ * 2 * qRoot.im) / k,
				r: Math.abs(1 / k),
				k
			};
			const tangent = trio.every(
				(t) =>
					Math.abs(Math.hypot(circle.x - t.x, circle.y - t.y) - Math.abs(1 / k + 1 / t.k)) <
					0.001 + circle.r * 0.001
			);
			const duplicate = solutions.some(
				(other) => Math.hypot(circle.x - other.x, circle.y - other.y) < 0.001
			);
			if (tangent && !duplicate) solutions.push(circle);
		}
	}
	return solutions;
}

/** Fraktal lingkaran saling singgung yang mengisi celahnya sendiri. */
const apollonianGasket: PatternModule = {
	id: 'apollonian-gasket',
	name: 'Apollonian Gasket',
	category: 'math',
	params: { layers: LAYERS, thickness: THICKNESS, spread: SPREAD },
	// Lebih dangkal dan bergaris lebih tebal di thumbnail supaya anyaman
	// lingkarannya terbaca kecil.
	thumbParams: { layers: 5, thickness: 2.25 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Seed: putaran medali, sisi lingkaran dalam yang lebih besar, dan
		// rotasi warna. Urutan panggilan tetap agar parameter tidak mengacak
		// ulang susunannya.
		const angle = rng() * Math.PI * 2;
		const side = rng() < 0.5 ? -1 : 1;
		const colorOffset = Math.floor(rng() * COLORS);

		// Spread memperbesar medali sampai sedikit terpotong bingkai dan
		// membuat dua lingkaran dalamnya tidak sama besar. Jumlah kedua
		// jari-jari dalam selalu R, syarat keduanya singgung satu sama lain
		// sekaligus singgung lingkaran luar dari dalam.
		const radius = unit * lerp(0.44, 0.64, spread);
		const share = 0.5 + side * spread * 0.3;
		const outer: Circle = { x: 0, y: 0, r: radius, k: -1 / radius };
		const innerA: Circle = {
			x: -(radius - radius * share),
			y: 0,
			r: radius * share,
			k: 1 / (radius * share)
		};
		const innerB: Circle = {
			x: radius - radius * (1 - share),
			y: 0,
			r: radius * (1 - share),
			k: 1 / (radius * (1 - share))
		};

		const placed: { circle: Circle; depth: number }[] = [
			{ circle: outer, depth: 0 },
			{ circle: innerA, depth: 1 },
			{ circle: innerB, depth: 1 }
		];
		const minR = unit * 0.0006;

		// Isi celah di antara tiga lingkaran, lalu tiga celah baru yang
		// terbentuk di sekeliling lingkaran pengisinya, sampai kedalaman
		// `layers`. Solusi Soddy yang sama dengan lingkaran seberang celah
		// (`excluded`) adalah lingkaran lama, jadi yang diambil lawannya.
		const fill = (a: Circle, b: Circle, c: Circle, excluded: Circle, depth: number) => {
			if (depth > layers || placed.length >= MAX_CIRCLES) return;
			const solutions = soddy(a, b, c);
			if (solutions.length === 0) return;
			const gap = (s: Circle) =>
				Math.hypot(s.x - excluded.x, s.y - excluded.y) + Math.abs(s.r - excluded.r);
			const circle = solutions.reduce((best, s) => (gap(s) > gap(best) ? s : best));
			if (!Number.isFinite(circle.r) || circle.r < minR) return;
			placed.push({ circle, depth });
			fill(a, b, circle, c, depth + 1);
			fill(b, c, circle, a, depth + 1);
			fill(a, c, circle, b, depth + 1);
		};

		// Dua celah pertama, di atas dan di bawah pasangan lingkaran dalam,
		// adalah kedua solusi Soddy dari trio awal.
		for (const circle of soddy(outer, innerA, innerB)) {
			if (layers < 2 || placed.length >= MAX_CIRCLES || circle.r < minR) continue;
			placed.push({ circle, depth: 2 });
			fill(outer, innerA, circle, innerB, 3);
			fill(innerA, innerB, circle, outer, 3);
			fill(outer, innerB, circle, innerA, 3);
		}

		const stroke = (Number(params.thickness) * unit) / 600;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		let out = el('rect', { width, height, fill: background });
		for (const { circle, depth } of placed) {
			out += el('circle', {
				cx: width / 2 + circle.x * cos - circle.y * sin,
				cy: height / 2 + circle.x * sin + circle.y * cos,
				r: circle.r,
				fill: colors[(colorOffset + depth) % COLORS],
				stroke: background,
				// Garis pemisah tidak boleh menelan lingkaran terkecil.
				'stroke-width': Math.min(stroke, circle.r * 0.55)
			});
		}
		return out;
	}
};

export default apollonianGasket;
