import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 14, step: 1, default: 7 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.1, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Luminansi relatif kasar, untuk memilah peran warna dari palet apa pun. */
function luminance(hex: string): number {
	const n = parseInt(hex.slice(1), 16);
	return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
}

interface Boat {
	cx: number;
	hullY: number;
	/** Tinggi tiang; semua ukuran perahu diturunkan darinya. */
	s: number;
	depth: number;
	dir: 1 | -1;
	heel: number;
	wobble: number;
	/** Indeks pasangan warna layar, bergilir agar kelima warna selalu tampil. */
	pair: number;
}

/**
 * Perahu layar segitiga di air beriak: horizon lurus menentukan di 62%
 * tinggi, matahari rendah terpotong horizon dengan kolom pantulan di
 * bawahnya, dan perahu berstrata dari siluet kecil di horizon sampai
 * perahu depan besar. Softness melengkungkan layar, mengaburkan yang
 * jauh, dan melembutkan riak serta pantulan.
 */
const sailboats: PatternModule = {
	id: 'sailboats',
	name: 'Sailboats',
	category: 'landscape',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Lebih sedikit dan lebih besar di thumbnail supaya layar terbaca.
	thumbParams: { density: 5, size: 1.25, softness: 0.45 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		const horizon = height * 0.62;
		const waterH = height - horizon;

		// Palet diurutkan gelap ke terang: air dan lambung mengambil separuh
		// gelap, layar dan riak separuh terang, di varian mana pun.
		const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b));
		const [deep, water, mid, sun, pale] = sorted;
		const sailPairs: Array<[string, string]> = [
			[pale, mid],
			[mid, sun],
			[sun, pale]
		];

		const pt = (x: number, y: number) => `${num(x)} ${num(y)}`;

		let out = el('rect', { width, height, fill: background });

		// Awan tipis memanjang di langit tengah, jauh dari jam layar kunci.
		for (let i = 0; i < 3; i++) {
			const cy = height * (0.17 + i * 0.13 + lerp(-0.03, 0.03, rng()));
			const cx = width * (0.22 + i * 0.28 + lerp(-0.14, 0.14, rng()));
			const rx = Math.min(unit * lerp(0.14, 0.26, rng()), width * 0.11);
			const ry = rx * lerp(0.09, 0.14, rng());
			const opacity = lerp(0.34, 0.18, softness);
			out += el('ellipse', { cx, cy, rx, ry, fill: mid, 'fill-opacity': opacity });
			out += el('ellipse', {
				cx: cx + rx * 0.42,
				cy: cy - ry * 0.7,
				rx: rx * 0.55,
				ry: ry * 0.85,
				fill: mid,
				'fill-opacity': opacity
			});
		}

		// Matahari rendah: cakram penuh digambar dulu, air menutup bagian
		// bawah horizon sehingga matahari terpotong tepat di garis horizon.
		const sunR = unit * 0.105;
		const sunX = width * lerp(0.3, 0.7, rng());
		const sunY = horizon - sunR * 0.38;
		out += el('circle', {
			cx: sunX,
			cy: sunY,
			r: sunR * lerp(1.18, 1.55, softness),
			fill: 'none',
			stroke: sun,
			'stroke-width': Math.max(1, unit * lerp(0.006, 0.02, softness)),
			'stroke-opacity': lerp(0.55, 0.18, softness)
		});
		out += el('circle', { cx: sunX, cy: sunY, r: sunR, fill: sun });

		// Tanjung rendah dari satu sisi, siluet penanda horizon.
		const headSide = rng() < 0.5 ? -1 : 1;
		const headW = width * lerp(0.2, 0.42, rng());
		const headH = unit * lerp(0.03, 0.07, rng());
		const edgeX = headSide < 0 ? 0 : width;
		const headDir = headSide < 0 ? 1 : -1;
		out += el('path', {
			d: [
				`M ${pt(edgeX, horizon)}`,
				`Q ${pt(edgeX + headDir * headW * 0.45, horizon - headH * 1.6)} ${pt(edgeX + headDir * headW * 0.72, horizon - headH * 0.55)}`,
				`Q ${pt(edgeX + headDir * headW * 0.9, horizon - headH * 0.18)} ${pt(edgeX + headDir * headW, horizon)}`,
				'Z'
			].join(' '),
			fill: deep,
			'fill-opacity': lerp(0.75, 0.45, softness)
		});

		// Air: bidang utama, garis horizon terang yang tegas, lalu pita
		// terang dekat horizon dan pita gelap di depan untuk kedalaman.
		out += el('rect', { x: 0, y: horizon, width, height: waterH, fill: water });
		const band = (topY: number, amp: number, fill: string, opacity: number) => {
			const pts: string[] = [];
			for (let i = 0; i <= 24; i++) {
				const x = (i / 24) * width;
				const y = topY + Math.sin(i * 1.7 + topY) * amp;
				pts.push(`${i === 0 ? 'M' : 'L'} ${pt(x, y)}`);
			}
			return el('path', {
				d: `${pts.join(' ')} L ${pt(width, height)} L ${pt(0, height)} Z`,
				fill,
				'fill-opacity': opacity
			});
		};
		out += band(horizon + unit * 0.045, softness * unit * 0.006, mid, 0.34);
		out += band(horizon + waterH * 0.68, softness * unit * 0.01, deep, 0.32);
		out += el('rect', {
			x: 0,
			y: horizon - Math.max(1, unit * 0.004) / 2,
			width,
			height: Math.max(1, unit * 0.004),
			fill: pale,
			'fill-opacity': 0.65
		});

		// Kolom pantulan matahari: goresan mendatar yang melebar, menebal,
		// dan memudar ke bawah; softness menggeser dan melengkungkannya.
		for (let i = 0; i < 13; i++) {
			const t = i / 12;
			const y = horizon + waterH * (0.03 + 0.93 * t ** 1.25);
			const halfW = sunR * lerp(0.55, 1.5, t) * (1 + softness * 0.3);
			const len = halfW * 2 * lerp(0.45, 1, rng());
			const cx = sunX + (rng() - 0.5) * halfW * softness;
			const sag = softness * unit * 0.008 * (0.5 + t);
			out += el('path', {
				d: `M ${pt(cx - len / 2, y)} Q ${pt(cx, y + sag)} ${pt(cx + len / 2, y)}`,
				fill: 'none',
				stroke: sun,
				'stroke-width': Math.max(1.2, unit * 0.006 * (0.6 + t * 1.4)),
				'stroke-opacity': lerp(0.75, 0.08, t) * (1 - softness * 0.35),
				'stroke-linecap': 'round'
			});
		}

		// Perahu berstrata kedalaman: selalu ada yang jauh di horizon dan
		// yang dekat di depan. Posisi dicoba beberapa kali agar perahu
		// sedalam tidak saling menumpuk.
		const boats: Boat[] = [];
		for (let i = 0; i < density; i++) {
			const depth = (i + lerp(0.2, 0.8, rng())) / density;
			const s = unit * 0.34 * size * lerp(0.16, 1, depth ** 1.25) * lerp(0.88, 1.12, rng());
			const hullY = horizon + waterH * lerp(0.04, 0.78, depth ** 1.6);
			const dir = rng() < 0.5 ? -1 : 1;
			const heel = lerp(-0.04, 0.04, rng());
			const wobble = lerp(-1, 1, rng());
			const margin = Math.min(s * 0.46, width * 0.45);
			let bestX = width / 2;
			let bestScore = -Infinity;
			for (let attempt = 0; attempt < 12; attempt++) {
				const cx = lerp(margin, width - margin, rng());
				let score = Infinity;
				for (const other of boats) {
					const dx = (cx - other.cx) / ((s + other.s) * 0.42);
					score = Math.min(score, Math.hypot(dx, (depth - other.depth) * 2.2));
				}
				if (score > bestScore) {
					bestScore = score;
					bestX = cx;
				}
			}
			boats.push({ cx: bestX, hullY, s, depth, dir, heel, wobble, pair: i % 3 });
		}
		boats.sort((a, b) => a.depth - b.depth);

		const farOpacity = lerp(0.95, 0.5, softness);
		const boatOpacity = (boat: Boat) => lerp(farOpacity, 1, boat.depth ** 0.7);

		// Pantulan layar terbalik dan gepeng di bawah lambung, digambar
		// sebelum riak dan perahu agar riak memecahnya dan perahu dekat
		// menimpa pantulan yang jauh.
		for (const boat of boats) {
			const { cx, hullY, s, dir } = boat;
			const [mainColor, jibColor] = sailPairs[boat.pair];
			const reflH = s * lerp(0.5, 0.34, softness);
			const shift = boat.wobble * softness * s * 0.06;
			const opacity = lerp(0.42, 0.16, softness) * boatOpacity(boat);
			const baseY = hullY + s * 0.1;
			out += el('path', {
				d: [
					`M ${pt(cx - dir * s * 0.42, baseY)}`,
					`L ${pt(cx, baseY)}`,
					`L ${pt(cx - dir * s * 0.06 + shift, baseY + reflH)}`,
					'Z'
				].join(' '),
				fill: mainColor,
				'fill-opacity': opacity
			});
			out += el('path', {
				d: [
					`M ${pt(cx, baseY)}`,
					`L ${pt(cx + dir * s * 0.38, baseY)}`,
					`L ${pt(cx + dir * s * 0.05 + shift, baseY + reflH * 0.85)}`,
					'Z'
				].join(' '),
				fill: jibColor,
				'fill-opacity': opacity
			});
			out += el('path', {
				d: [
					`M ${pt(cx - dir * s * 0.4, baseY)}`,
					`L ${pt(cx + dir * s * 0.4, baseY)}`,
					`L ${pt(cx + dir * s * 0.28, baseY + s * 0.07)}`,
					`L ${pt(cx - dir * s * 0.28, baseY + s * 0.07)}`,
					'Z'
				].join(' '),
				fill: deep,
				'fill-opacity': 0.3 * boatOpacity(boat)
			});
		}

		// Riak mendatar di seluruh air: baris makin renggang, goresan makin
		// panjang dan tebal ke depan, lengkungnya mengikuti softness.
		const rows = 9;
		const perRow = clamp(Math.round((width / unit) * 2.5), 3, 16);
		for (let r = 0; r < rows; r++) {
			const t = (r + 0.5) / rows;
			const y = horizon + waterH * t ** 1.35;
			for (let i = 0; i < perRow; i++) {
				const len = unit * lerp(0.05, 0.13, rng()) * (0.6 + t);
				const x = rng() * Math.max(1, width - len);
				const sag = (rng() < 0.5 ? -1 : 1) * softness * unit * 0.008 * (0.5 + t);
				const dark = (r * perRow + i) % 3 === 2;
				out += el('path', {
					d: `M ${pt(x, y)} Q ${pt(x + len / 2, y + sag)} ${pt(x + len, y)}`,
					fill: 'none',
					stroke: dark ? deep : pale,
					'stroke-width': Math.max(1, unit * 0.004 * (0.7 + t)),
					'stroke-opacity': dark ? 0.25 : lerp(0.5, 0.3, t),
					'stroke-linecap': 'round'
				});
			}
		}

		// Perahu dari jauh ke dekat: layar utama segitiga berleech melengkung
		// di belakang tiang, layar depan lebih kecil, lambung trapesium.
		for (const boat of boats) {
			const { cx, hullY, s, dir } = boat;
			const [mainColor, jibColor] = sailPairs[boat.pair];
			const opacity = boatOpacity(boat);
			const mastTopX = cx + boat.heel * s;
			const mastTopY = hullY - s;
			const boomY = hullY - s * 0.08;
			const belly = softness * s * 0.1;

			// Layar utama: tepi belakang melengkung keluar mengikuti softness.
			const sternX = cx - dir * s * 0.42;
			out += el('path', {
				d: [
					`M ${pt(mastTopX - dir * s * 0.015, mastTopY)}`,
					`Q ${pt((mastTopX + sternX) / 2 - dir * belly, (mastTopY + boomY) / 2)} ${pt(sternX, boomY)}`,
					`L ${pt(cx - dir * s * 0.015, boomY)}`,
					'Z'
				].join(' '),
				fill: mainColor,
				'fill-opacity': opacity
			});
			// Layar depan (jib), sedikit lebih rendah dari puncak tiang.
			const bowX = cx + dir * s * 0.38;
			const jibTopY = hullY - s * 0.92;
			out += el('path', {
				d: [
					`M ${pt(mastTopX + dir * s * 0.015, jibTopY)}`,
					`Q ${pt((mastTopX + bowX) / 2 + dir * belly * 0.8, (jibTopY + boomY) / 2)} ${pt(bowX, boomY)}`,
					`L ${pt(cx + dir * s * 0.015, boomY)}`,
					'Z'
				].join(' '),
				fill: jibColor,
				'fill-opacity': opacity
			});
			// Tiang dan bendera kecil di puncaknya.
			out += el('line', {
				x1: mastTopX,
				y1: mastTopY,
				x2: cx,
				y2: hullY,
				stroke: deep,
				'stroke-width': Math.max(1, s * 0.018),
				'stroke-opacity': opacity,
				'stroke-linecap': 'round'
			});
			out += el('path', {
				d: [
					`M ${pt(mastTopX, mastTopY)}`,
					`L ${pt(mastTopX + dir * s * 0.11, mastTopY + s * 0.028)}`,
					`L ${pt(mastTopX, mastTopY + s * 0.055)}`,
					'Z'
				].join(' '),
				fill: jibColor,
				'fill-opacity': opacity
			});
			// Lambung trapesium berdasar melengkung, garis air terang di atasnya.
			out += el('path', {
				d: [
					`M ${pt(cx - dir * s * 0.44, hullY - s * 0.06)}`,
					`L ${pt(cx + dir * s * 0.44, hullY - s * 0.06)}`,
					`Q ${pt(cx + dir * s * 0.34, hullY + s * 0.08)} ${pt(cx + dir * s * 0.26, hullY + s * 0.09)}`,
					`L ${pt(cx - dir * s * 0.26, hullY + s * 0.09)}`,
					`Q ${pt(cx - dir * s * 0.34, hullY + s * 0.08)} ${pt(cx - dir * s * 0.44, hullY - s * 0.06)}`,
					'Z'
				].join(' '),
				fill: deep,
				'fill-opacity': opacity
			});
			out += el('line', {
				x1: cx - dir * s * 0.4,
				y1: hullY - s * 0.015,
				x2: cx + dir * s * 0.4,
				y2: hullY - s * 0.015,
				stroke: pale,
				'stroke-width': Math.max(1, s * 0.022),
				'stroke-opacity': 0.75 * opacity,
				'stroke-linecap': 'round'
			});
			// Jejak air di buritan dan gelombang haluan.
			const wakeY = hullY + s * 0.12;
			const wakeSag = softness * s * 0.03;
			out += el('path', {
				d: `M ${pt(cx - dir * s * 0.78, wakeY)} Q ${pt(cx - dir * s * 0.58, wakeY + wakeSag)} ${pt(cx - dir * s * 0.38, wakeY)}`,
				fill: 'none',
				stroke: pale,
				'stroke-width': Math.max(1, s * 0.02),
				'stroke-opacity': 0.5 * opacity,
				'stroke-linecap': 'round'
			});
			out += el('path', {
				d: `M ${pt(cx + dir * s * 0.36, wakeY)} Q ${pt(cx + dir * s * 0.5, wakeY + wakeSag)} ${pt(cx + dir * s * 0.64, wakeY)}`,
				fill: 'none',
				stroke: pale,
				'stroke-width': Math.max(1, s * 0.02),
				'stroke-opacity': 0.5 * opacity,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default sailboats;
