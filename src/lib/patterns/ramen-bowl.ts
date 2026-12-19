import { hexToOklch, oklchToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.3, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Pt {
	x: number;
	y: number;
}

interface ColorProps {
	hex: string;
	lum: number;
	chroma: number;
	hue: number;
}

/** Terang kasar, kroma, dan hue dari `#rrggbb` untuk memilah peran warna. */
function colorProps(hex: string): ColorProps {
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	const max = Math.max(r, g, b);
	const chroma = max - Math.min(r, g, b);
	let hue = 0;
	if (chroma > 0) {
		if (max === r) hue = 60 * (((g - b) / chroma) % 6);
		else if (max === g) hue = 60 * ((b - r) / chroma + 2);
		else hue = 60 * ((r - g) / chroma + 4);
		hue = (hue + 360) % 360;
	}
	return { hex, lum: 0.2126 * r + 0.7152 * g + 0.0722 * b, chroma, hue };
}

const hueDist = (a: number, b: number) => {
	const d = Math.abs(a - b) % 360;
	return Math.min(d, 360 - d);
};

/** Semangkuk ramen dari atas, sumpit mengangkat mie dari kuahnya. */
const ramenBowl: PatternModule = {
	id: 'ramen-bowl',
	name: 'Ramen Bowl',
	category: 'organic',
	params: { size: SIZE, spread: SPREAD, curve: CURVE },
	// Mangkuk lebih besar dan gelombang mie lebih tegas di thumbnail.
	thumbParams: { size: 1.15, spread: 0.55, curve: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const curve = Number(params.curve);
		const unit = Math.min(width, height);
		// Portrait: mangkuk diperbesar dan digeser turun supaya ujung sumpit
		// dan alas mangkuk sama-sama punya ruang; tanpa ini sepertiga bawah
		// layar ponsel kosong. Persegi dan landscape tidak berubah.
		const portrait = clamp((height / width - 1) / 1.1, 0, 1);
		const R = Math.min(unit * 0.36 * size * (1 + 0.22 * portrait), width * 0.47);
		// Seed: geseran pusat, sudut sumpit, putaran susunan topping, fase mie.
		const cxJitter = (rng() - 0.5) * unit * 0.03;
		const cyJitter = (rng() - 0.5) * unit * 0.03;
		const liftAngle = -0.92 + (rng() - 0.5) * 0.28;
		const toppingSpin = (rng() - 0.5) * 0.9;
		const phase = rng() * Math.PI * 2;
		const cx = width / 2 - (width > height ? unit * 0.05 : 0) + cxJitter;
		// Isi membentang dari sumpit sampai alas mangkuk (1,1R di bawah
		// pusat). Ujung sumpit sering keluar tepi kanan, jadi bentangan atas
		// yang terlihat dibatasi titik keluarnya di tepi itu; pusat digeser
		// separuh selisih bentangan agar sisa ruang atas dan bawah seimbang.
		const topExtent = Math.min(
			2.45 * R * Math.abs(Math.sin(liftAngle)),
			(width - cx) * Math.tan(Math.abs(liftAngle)) + (0.06 * R) / Math.cos(liftAngle)
		);
		const contentShift = (topExtent - 1.1 * R) / 2;
		const cy = height / 2 + unit * 0.02 + portrait * contentShift + cyJitter;

		// Peran warna dipilah dari sifat warnanya, bukan urutan slot: hue
		// bertahan di varian gelap sedangkan terang terbalik, jadi mie tetap
		// kekuningan, kuning telur tetap hangat, dan nori/sumpit tetap yang
		// tergelap yang tersisa di kedua varian.
		const pool = colors.map(colorProps);
		const take = (score: (p: ColorProps) => number): string => {
			let best = 0;
			for (let i = 1; i < pool.length; i++) if (score(pool[i]) > score(pool[best])) best = i;
			return pool.splice(best, 1)[0].hex;
		};
		const warmBonus = (p: ColorProps, target: number) =>
			p.chroma > 25 ? Math.max(0, 90 - hueDist(p.hue, target)) * 1.2 : 0;
		const noodle = take((p) => p.lum * 0.6 + warmBonus(p, 55));
		const accent = take(
			(p) => Math.min(p.chroma, 140) + warmBonus(p, 30) * 1.25 - Math.abs(p.lum - 140) * 0.2
		);
		// Nori condong ke hue kehijauan bila ada yang terangnya mirip.
		const dark = take((p) => -p.lum + Math.max(0, 60 - hueDist(p.hue, 160)) * 0.3);
		pool.sort((a, b) => b.lum - a.lum);
		const [broth, bowl] = [pool[0].hex, pool[1].hex];
		// Daun bawang mengambil warna paling kehijauan bila ada, selain itu aksen.
		const greenish = colors
			.map(colorProps)
			.filter((p) => p.hex !== broth && p.chroma > 40 && hueDist(p.hue, 140) < 70)
			.sort((a, b) => hueDist(a.hue, 140) - hueDist(b.hue, 140))[0];
		const onion = greenish ? greenish.hex : accent;
		// Putih telur/narutomaki dari warna paling terang yang tersedia;
		// di varian gelap terang itu diangkat supaya tidak jadi cakram hitam
		// (latar gelap) atau menyatu dengan kuah.
		const lightest = [background, ...colors].map(colorProps).sort((a, b) => b.lum - a.lum)[0].hex;
		const lightestLch = hexToOklch(lightest.slice(1));
		const eggWhite =
			lightestLch.l >= 0.88
				? lightest
				: `#${oklchToHex({ l: 0.9, c: Math.min(lightestLch.c, 0.05), h: lightestLch.h })}`;

		// Arah angkat (ke kanan atas) dan tegak lurusnya.
		const u: Pt = { x: Math.cos(liftAngle), y: Math.sin(liftAngle) };
		const perp: Pt = { x: -u.y, y: u.x };
		const at = (along: number, side: number): Pt => ({
			x: cx + u.x * along + perp.x * side,
			y: cy + u.y * along + perp.y * side
		});
		// Titik polar dari pusat mangkuk; sudut topping diputar oleh seed.
		const polar = (angle: number, dist: number): Pt => ({
			x: cx + Math.cos(angle + toppingSpin) * dist,
			y: cy + Math.sin(angle + toppingSpin) * dist
		});
		const spreadDist = lerp(0.72, 1.14, spread);

		let out = el('rect', { width, height, fill: background });
		// Alas mangkuk dan bayangan lembut di meja.
		out += el('circle', { cx, cy, r: R * 1.1, fill: bowl, 'fill-opacity': 0.1 });
		out += el('circle', {
			cx,
			cy,
			r: R * 1.1,
			fill: 'none',
			stroke: bowl,
			'stroke-width': Math.max(1, R * 0.012),
			'stroke-opacity': 0.22
		});
		out += el('ellipse', {
			cx: cx + R * 0.03,
			cy: cy + R * 0.07,
			rx: R * 1.01,
			ry: R * 0.98,
			fill: dark,
			'fill-opacity': 0.16
		});
		// Badan mangkuk, celah latar di bibirnya, lalu permukaan kuah.
		out += el('circle', { cx, cy, r: R, fill: bowl });
		out += el('circle', { cx, cy, r: R * 0.9, fill: background });
		out += el('circle', { cx, cy, r: R * 0.855, fill: broth });
		// Tanda tick radial di bibir mangkuk, khas mangkuk ramen.
		for (let i = 0; i < 28; i++) {
			const a = (i / 28) * Math.PI * 2 + phase * 0.1;
			const p1 = { x: cx + Math.cos(a) * R * 0.925, y: cy + Math.sin(a) * R * 0.925 };
			const p2 = { x: cx + Math.cos(a) * R * 0.972, y: cy + Math.sin(a) * R * 0.972 };
			out += el('path', {
				d: `M${num(p1.x)} ${num(p1.y)}L${num(p2.x)} ${num(p2.y)}`,
				stroke: background,
				'stroke-width': Math.max(1.2, R * 0.02),
				'stroke-opacity': 0.65,
				'stroke-linecap': 'round'
			});
		}
		// Bayangan dalam kuah dan kilau permukaannya.
		out += el('circle', {
			cx,
			cy,
			r: R * 0.83,
			fill: 'none',
			stroke: dark,
			'stroke-width': R * 0.035,
			'stroke-opacity': 0.16
		});
		out += el('ellipse', {
			cx: cx - R * 0.34,
			cy: cy - R * 0.42,
			rx: R * 0.3,
			ry: R * 0.13,
			fill: eggWhite,
			'fill-opacity': 0.16,
			transform: `rotate(-32 ${num(cx - R * 0.34)} ${num(cy - R * 0.42)})`
		});

		// Mie di dalam kuah: busur terbuka bergelombang dari dekat pusat
		// sampai tepi, supaya tengah kuah tidak kosong seperti donat.
		const waveAmp = R * lerp(0.006, 0.052, curve);
		const noodleWidth = Math.max(2, R * 0.046);
		const strand = (d: string, w: number) =>
			el('path', {
				d,
				fill: 'none',
				stroke: background,
				'stroke-width': w + R * 0.02,
				'stroke-opacity': 0.4,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round'
			}) +
			el('path', {
				d,
				fill: 'none',
				stroke: noodle,
				'stroke-width': w,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round'
			});
		for (let i = 0; i < 9; i++) {
			const radius = R * lerp(0.1, 0.68, i / 8) * lerp(0.94, 1.05, rng());
			const start = lerp(0.5, 2.4, rng()) + i * 0.55;
			const span = lerp(2.6, 4.4, rng());
			const freq = 7 + Math.floor(rng() * 5);
			const arcPhase = phase + rng() * Math.PI * 2;
			const ox = cx - u.x * R * 0.07;
			const oy = cy - u.y * R * 0.07;
			let d = '';
			const steps = 44;
			for (let k = 0; k <= steps; k++) {
				const t = k / steps;
				const a = start + span * t;
				const rr = Math.max(R * 0.04, radius + Math.sin(a * freq + arcPhase) * waveAmp);
				d += `${k === 0 ? 'M' : 'L'}${num(ox + Math.cos(a) * rr)} ${num(oy + Math.sin(a) * rr)}`;
			}
			out += strand(d, noodleWidth * lerp(0.85, 1.05, rng()));
		}

		// Nori: dua lembar gelap terselip di tepi kiri atas kuah.
		for (let i = 0; i < 2; i++) {
			const p = polar(-2.35 + i * 0.34, R * 0.62 * spreadDist);
			const w = R * 0.44;
			const h = R * 0.32;
			const rot = -24 + i * 17 + toppingSpin * 30;
			out += el('rect', {
				x: p.x - w / 2,
				y: p.y - h / 2,
				width: w,
				height: h,
				rx: R * 0.03,
				fill: dark,
				'fill-opacity': 0.92,
				transform: `rotate(${num(rot)} ${num(p.x)} ${num(p.y)})`
			});
			out += el('rect', {
				x: p.x - w / 2 + R * 0.05,
				y: p.y - h / 2 + R * 0.045,
				width: w - R * 0.1,
				height: R * 0.035,
				fill: eggWhite,
				'fill-opacity': 0.18,
				transform: `rotate(${num(rot)} ${num(p.x)} ${num(p.y)})`
			});
		}

		// Telur belah sepasang: putih pucat, kuning aksen, di sisi kiri.
		for (let i = 0; i < 2; i++) {
			const p = polar(2.75 + i * 0.62, R * 0.52 * spreadDist);
			const rot = 28 + i * 64 + toppingSpin * 40;
			out += el('ellipse', {
				cx: p.x,
				cy: p.y,
				rx: R * 0.21,
				ry: R * 0.155,
				fill: eggWhite,
				stroke: dark,
				'stroke-width': Math.max(1, R * 0.012),
				'stroke-opacity': 0.35,
				transform: `rotate(${num(rot)} ${num(p.x)} ${num(p.y)})`
			});
			out += el('circle', {
				cx: p.x,
				cy: p.y,
				r: R * 0.098,
				fill: accent,
				stroke: dark,
				'stroke-width': Math.max(1, R * 0.01),
				'stroke-opacity': 0.25
			});
			out += el('circle', {
				cx: p.x - R * 0.032,
				cy: p.y - R * 0.034,
				r: R * 0.03,
				fill: eggWhite,
				'fill-opacity': 0.55
			});
		}

		// Narutomaki: cakram pucat berpusar aksen di kanan bawah.
		for (let i = 0; i < 2; i++) {
			const p = polar(0.85 + i * 0.58, R * 0.56 * spreadDist);
			const r = R * (i === 0 ? 0.145 : 0.115);
			out += el('circle', {
				cx: p.x,
				cy: p.y,
				r,
				fill: eggWhite,
				stroke: dark,
				'stroke-width': Math.max(1, R * 0.012),
				'stroke-opacity': 0.35
			});
			let d = '';
			for (let k = 0; k <= 30; k++) {
				const t = k / 30;
				const a = phase + t * Math.PI * 4.2;
				const rr = r * 0.78 * t;
				d += `${k === 0 ? 'M' : 'L'}${num(p.x + Math.cos(a) * rr)} ${num(p.y + Math.sin(a) * rr)}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: accent,
				'stroke-width': Math.max(1.6, R * 0.032),
				'stroke-linecap': 'round'
			});
		}

		// Daun bawang cincin dan titik minyak cabai, tersebar oleh seed
		// sampai dekat pusat kuah.
		for (let i = 0; i < 11; i++) {
			const a = rng() * Math.PI * 2;
			const dist = R * lerp(0.08, 0.74, rng()) * spreadDist;
			const p = { x: cx + Math.cos(a) * dist, y: cy + Math.sin(a) * dist };
			out += el('circle', {
				cx: p.x,
				cy: p.y,
				r: R * lerp(0.026, 0.04, rng()),
				fill: eggWhite,
				'fill-opacity': 0.35,
				stroke: onion,
				'stroke-width': Math.max(1.4, R * 0.02)
			});
		}
		for (let i = 0; i < 6; i++) {
			const a = rng() * Math.PI * 2;
			const dist = R * lerp(0.1, 0.76, rng());
			out += el('circle', {
				cx: cx + Math.cos(a) * dist,
				cy: cy + Math.sin(a) * dist,
				r: R * lerp(0.014, 0.026, rng()),
				fill: accent,
				'fill-opacity': 0.75
			});
		}

		// Untaian mie terangkat: dari jepitan sumpit menjuntai ke kuah.
		const grip = at(R * 1.04, 0);
		const entry = at(R * 0.42, R * 0.05);
		const fan = R * lerp(0.05, 0.3, spread);
		const gripSpread = R * lerp(0.015, 0.07, spread);
		const swayAmp = R * lerp(0.015, 0.15, curve);
		for (let i = 0; i < 7; i++) {
			const t = i / 6 - 0.5;
			const top = {
				x: grip.x + perp.x * t * 2 * gripSpread,
				y: grip.y + perp.y * t * 2 * gripSpread
			};
			let bottom = {
				x: entry.x + perp.x * t * 2 * fan + u.x * (rng() - 0.5) * R * 0.1,
				y: entry.y + perp.y * t * 2 * fan + u.y * (rng() - 0.5) * R * 0.1
			};
			// Dua untaian lebih pendek, ujungnya menggantung di atas kuah.
			if (i === 1 || i === 5) {
				bottom = {
					x: lerp(top.x, bottom.x, 0.76),
					y: lerp(top.y, bottom.y, 0.76) + R * 0.05
				};
			}
			const sway = Math.sin(i * 2.3 + phase) * swayAmp;
			const c1 = {
				x: lerp(top.x, bottom.x, 0.3) + perp.x * sway,
				y: lerp(top.y, bottom.y, 0.3) + perp.y * sway
			};
			const c2 = {
				x: lerp(top.x, bottom.x, 0.72) - perp.x * sway * 0.7,
				y: lerp(top.y, bottom.y, 0.72) - perp.y * sway * 0.7
			};
			const d =
				`M${num(top.x)} ${num(top.y)}` +
				`C${num(c1.x)} ${num(c1.y)} ${num(c2.x)} ${num(c2.y)} ${num(bottom.x)} ${num(bottom.y)}`;
			out += strand(d, noodleWidth * 0.92);
		}

		// Sumpit sepasang meruncing, ujungnya menjepit untaian mie.
		const gap = R * lerp(0.035, 0.085, spread);
		for (const side of [1, -1]) {
			const tip = at(R * 1.0, side * gap * 0.45);
			const butt = at(R * 2.45, side * gap * 1.2);
			const tipHalf = R * 0.011;
			const buttHalf = R * 0.03;
			const pts = [
				{ x: tip.x + perp.x * tipHalf, y: tip.y + perp.y * tipHalf },
				{ x: butt.x + perp.x * buttHalf, y: butt.y + perp.y * buttHalf },
				{ x: butt.x - perp.x * buttHalf, y: butt.y - perp.y * buttHalf },
				{ x: tip.x - perp.x * tipHalf, y: tip.y - perp.y * tipHalf }
			];
			out += el('path', {
				d: `M${pts.map((p) => `${num(p.x)} ${num(p.y)}`).join('L')}Z`,
				fill: dark
			});
		}
		return out;
	}
};

export default ramenBowl;
