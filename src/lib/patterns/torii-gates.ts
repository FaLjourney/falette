import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.45 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Satu gerbang torii berpusat di cx, berdiri di baseY. dir = 1 untuk gerbang
 * asli, dir = -1 untuk pantulannya di air (semua jarak di atas alas dibalik
 * ke bawah alas, jadi lengkung kasagi ikut terbalik seperti cermin).
 */
function gate(
	cx: number,
	baseY: number,
	w: number,
	h: number,
	fill: string,
	opacity: number,
	dir: 1 | -1
): string {
	const y = (d: number) => baseY - dir * d;
	const pillarW = w * 0.085;
	const foot = w * 0.335;
	const shoulder = w * 0.295;
	let out = '';
	// Dua tiang miring sedikit ke dalam, menembus palang nuki.
	for (const side of [-1, 1]) {
		const bx = cx + side * foot;
		const tx = cx + side * shoulder;
		const points = [
			`${bx - pillarW / 2},${y(0)}`,
			`${bx + pillarW / 2},${y(0)}`,
			`${tx + pillarW / 2},${y(h * 0.94)}`,
			`${tx - pillarW / 2},${y(h * 0.94)}`
		].join(' ');
		out += el('polygon', { points, fill, 'fill-opacity': opacity });
	}
	// Nuki: palang melintang bawah, ujungnya menonjol melewati tiang.
	out += el('rect', {
		x: cx - w * 0.42,
		y: Math.min(y(h * 0.7), y(h * 0.745)),
		width: w * 0.84,
		height: h * 0.045,
		fill,
		'fill-opacity': opacity
	});
	// Gakuzuka: tiang kecil di tengah, antara nuki dan shimaki.
	out += el('rect', {
		x: cx - w * 0.026,
		y: Math.min(y(h * 0.745), y(h * 0.86)),
		width: w * 0.052,
		height: h * 0.115,
		fill,
		'fill-opacity': opacity
	});
	// Shimaki: balok kedua di bawah kasagi.
	out += el('rect', {
		x: cx - w * 0.44,
		y: Math.min(y(h * 0.86), y(h * 0.915)),
		width: w * 0.88,
		height: h * 0.055,
		fill,
		'fill-opacity': opacity
	});
	// Kasagi: balok teratas, ujungnya melengkung naik (sorimashi).
	const top = h;
	const thick = h * 0.075;
	const rise = h * 0.045;
	const d = [
		`M ${cx - w / 2} ${y(top - thick + rise)}`,
		`L ${cx - w / 2} ${y(top + rise)}`,
		`Q ${cx} ${y(top - rise)} ${cx + w / 2} ${y(top + rise)}`,
		`L ${cx + w / 2} ${y(top - thick + rise)}`,
		`Q ${cx} ${y(top - thick - rise)} ${cx - w / 2} ${y(top - thick + rise)}`,
		'Z'
	].join(' ');
	out += el('path', { d, fill, 'fill-opacity': opacity });
	return out;
}

/** Gerbang torii berderet mengecil ke kejauhan di atas air, dengan pantulan samar. */
const toriiGates: PatternModule = {
	id: 'torii-gates',
	name: 'Torii Gates',
	category: 'landscape',
	params: { layers: LAYERS, spread: SPREAD, softness: SOFTNESS },
	// Gerbang lebih sedikit dan pantulan lebih tegas supaya deretnya terbaca kecil.
	thumbParams: { layers: 5, spread: 0.35, softness: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		const horizon = height * 0.6;
		// Seed: titik hilang bergeser sedikit dan arah lengkung deretan gerbang.
		const vx = width * (0.5 + (rng() - 0.5) * 0.07);
		const curveDir = rng() < 0.5 ? -1 : 1;
		const sunR = unit * lerp(0.09, 0.125, rng());

		let out = el('rect', { width, height, fill: background });

		// Matahari rendah di ujung deretan; softness melebarkan halonya.
		if (softness > 0) {
			out += el('circle', {
				cx: vx,
				cy: horizon - sunR * 1.15,
				r: sunR * (1.5 + softness * 1.6),
				fill: colors[3],
				'fill-opacity': softness * 0.22
			});
		}
		out += el('circle', {
			cx: vx,
			cy: horizon - sunR * 1.15,
			r: sunR,
			fill: colors[3],
			'fill-opacity': 0.92
		});

		// Bukit jauh di kiri-kanan horizon, puncak dari seed.
		for (const side of [-1, 1]) {
			const edgeX = side < 0 ? 0 : width;
			const innerX = vx + side * width * 0.16;
			const peak1 = horizon - height * lerp(0.05, 0.11, rng());
			const peak2 = horizon - height * lerp(0.02, 0.07, rng());
			const points = [
				`${edgeX},${horizon}`,
				`${edgeX},${peak1}`,
				`${lerp(edgeX, innerX, 0.55)},${peak2}`,
				`${innerX},${horizon}`
			].join(' ');
			out += el('polygon', { points, fill: colors[0], 'fill-opacity': 0.32 });
		}

		// Air di bawah horizon.
		out += el('rect', {
			x: 0,
			y: horizon,
			width,
			height: height - horizon,
			fill: colors[4],
			'fill-opacity': 0.3 + softness * 0.12
		});

		// Geometri deretan: ukuran membesar eksponensial dari jauh ke dekat,
		// alasnya turun mengikuti perspektif, pusatnya melengkung sejauh spread.
		const wNear = Math.min(width * 0.86, height * 1.08);
		const wFar = wNear * 0.13;
		const nearBase = height * 0.965;
		const gates: { cx: number; baseY: number; w: number; h: number; t: number }[] = [];
		for (let i = 0; i < layers; i++) {
			const t = layers === 1 ? 1 : i / (layers - 1);
			const w = wFar * Math.pow(wNear / wFar, t);
			const p = (w - wFar) / (wNear - wFar);
			const baseY = horizon + (nearBase - horizon) * Math.pow(p, 0.85);
			const cx =
				vx + curveDir * spread * width * 0.13 * Math.pow(t, 1.6) + (rng() - 0.5) * w * 0.03;
			gates.push({ cx, baseY, w, h: w * 0.8, t });
		}

		// Jalur air terang menuju titik hilang, mengikuti lengkung deretan.
		const near = gates[gates.length - 1];
		const far = gates[0];
		const channel = [
			`${far.cx - far.w * 0.5},${horizon}`,
			`${far.cx + far.w * 0.5},${horizon}`,
			`${near.cx + near.w * 0.52},${height}`,
			`${near.cx - near.w * 0.52},${height}`
		].join(' ');
		out += el('polygon', { points: channel, fill: background, 'fill-opacity': 0.45 });

		// Pantulan dulu (jauh ke dekat), makin samar dan pecah seiring softness.
		for (const g of gates) {
			const colorIndex = Math.min(2, Math.floor(g.t * 3));
			const opacity = lerp(0.36, 0.1, softness) * lerp(0.6, 1, g.t);
			out += gate(g.cx, g.baseY, g.w, g.h * 0.62, colors[colorIndex], opacity, -1);
		}

		// Riak air: garis-garis pendek dari seed, melebar dan memudar oleh softness.
		for (let i = 0; i < 42; i++) {
			const ry = horizon + Math.pow(rng(), 1.4) * (height - horizon) * 0.97;
			const rw = unit * lerp(0.03, 0.16, rng()) * (0.6 + softness * 0.9);
			const rx = rng() * width - rw / 2;
			out += el('rect', {
				x: rx,
				y: ry,
				width: rw,
				height: Math.max(1, unit * 0.0035),
				rx: Math.max(0.5, unit * 0.0018),
				fill: colors[4],
				'fill-opacity': lerp(0.5, 0.22, softness) * lerp(0.5, 1, rng())
			});
		}

		// Gerbang asli jauh ke dekat; yang jauh memudar oleh softness (kabut).
		for (const g of gates) {
			const colorIndex = Math.min(2, Math.floor(g.t * 3));
			const opacity = lerp(0.58, 1, g.t) * (1 - softness * 0.28 * (1 - g.t));
			// Batu alas di kaki tiap tiang.
			for (const side of [-1, 1]) {
				out += el('ellipse', {
					cx: g.cx + side * g.w * 0.335,
					cy: g.baseY,
					rx: g.w * 0.085,
					ry: Math.max(1, g.h * 0.018),
					fill: colors[colorIndex],
					'fill-opacity': opacity * 0.55
				});
			}
			out += gate(g.cx, g.baseY, g.w, g.h, colors[colorIndex], opacity, 1);
		}
		return out;
	}
};

export default toriiGates;
