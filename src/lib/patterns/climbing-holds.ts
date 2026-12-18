import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 36, step: 1, default: 18 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.8, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Urutan warna sepanjang jalur: kelima warna selalu muncul berapa pun
// seed-nya, dan pegangan yang bertetangga tidak pernah sewarna.
const COLOR_SEQUENCE = [0, 1, 2, 3, 4, 2, 0, 3, 1, 4];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Pt = readonly [number, number];

/** Kurva tertutup mulus lewat titik tengah, titik jangkar jadi kontrol. */
function smoothPath(pts: readonly Pt[]): string {
	const n = pts.length;
	const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	let d = `M${num(mid(pts[n - 1], pts[0])[0])} ${num(mid(pts[n - 1], pts[0])[1])}`;
	for (let k = 0; k < n; k++) {
		const m = mid(pts[k], pts[(k + 1) % n]);
		d += ` Q${num(pts[k][0])} ${num(pts[k][1])} ${num(m[0])} ${num(m[1])}`;
	}
	return `${d} Z`;
}

/**
 * Pegangan panjat warna-warni di dinding: bentuk organik berlekuk
 * (jug, sloper, crimp memanjang, pocket berlubang jari) dengan lubang
 * baut hex di tengahnya, tersusun sebagai jalur-jalur yang berliku
 * dari bawah ke atas. Spread rendah menjaga jalur tetap rapi dalam
 * kolomnya, spread tinggi membiarkan pegangan menyimpang jauh dari
 * jalur sampai tersebar ke seluruh dinding.
 */
const climbingHolds: PatternModule = {
	id: 'climbing-holds',
	name: 'Climbing Holds',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Lebih sedikit dan lebih besar di thumbnail supaya lekukan dan
	// bautnya terbaca, bukan sekadar gumpalan warna.
	thumbParams: { density: 12, size: 1.15, spread: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);
		const aspect = width / height;
		const unit = Math.min(width, height);
		// Jumlah pegangan mengikuti luas relatif terhadap sisi terpendek,
		// jadi kerapatan terasa sama di potret maupun lanskap.
		const count = clamp(Math.round(density * clamp(aspect, 0.7, 1.8)), 6, 64);
		// Jalur vertikal: makin lebar kanvas dan makin banyak pegangan,
		// makin banyak jalur berdampingan.
		const routes = clamp(Math.round(Math.sqrt(count * aspect) * 0.9), 2, 5);
		const cellW = width / routes;
		// Pegangan mengecil perlahan saat kerapatan naik supaya dinding
		// tidak berubah jadi tumpukan yang saling menelan.
		const baseR = unit * 0.095 * size * Math.sqrt(18 / count);
		const colorOffset = Math.floor(rng() * COLOR_SEQUENCE.length);

		// Fase dan kelokan tiap jalur ditentukan seed lebih dulu, supaya
		// satu jalur berliku sebagai satu kesatuan, bukan per pegangan.
		const phases = Array.from({ length: routes }, () => rng() * Math.PI * 2);
		const turns = Array.from({ length: routes }, () => 0.7 + rng() * 0.9);
		const extraRoute = Math.floor(rng() * routes);

		let out = el('rect', { width, height, fill: background });

		// Lubang t-nut dinding: kisi titik samar tempat pegangan bisa
		// dipasang, penanda bahwa ini dinding panjat, bukan latar polos.
		// Langkah diperbesar pada rasio ekstrem supaya jumlah titik
		// t-nut tidak membengkak mengikuti luas kanvas.
		const nutStep = Math.max(unit * 0.11, Math.sqrt((width * height) / 900));
		const nutR = Math.max(1, unit * 0.005);
		for (let gx = nutStep / 2; gx < width; gx += nutStep) {
			for (let gy = nutStep / 2; gy < height; gy += nutStep) {
				out += el('circle', { cx: gx, cy: gy, r: nutR, fill: '#000000', 'fill-opacity': 0.09 });
			}
		}

		let index = 0;
		for (let route = 0; route < routes; route++) {
			const inRoute =
				Math.floor(count / routes) +
				((route - extraRoute + routes) % routes < count % routes ? 1 : 0);
			const cellH = height / Math.max(1, inRoute);
			for (let j = 0; j < inRoute; j++, index++) {
				// Posisi sepanjang jalur dari bawah (j=0) ke atas.
				const t = (j + 0.5) / inRoute;
				const wander =
					Math.sin(t * Math.PI * turns[route] + phases[route]) * cellW * (0.1 + spread * 0.45);
				const stray = (rng() * 2 - 1) * width * 0.15 * spread * spread;
				const radius = baseR * (0.78 + rng() * 0.45);
				const cx = clamp(
					(route + 0.5) * cellW + wander + stray,
					radius * 0.35,
					width - radius * 0.35
				);
				const cy = clamp(
					height * (1 - t) + (rng() * 2 - 1) * cellH * (0.08 + spread * 0.22),
					radius * 0.35,
					height - radius * 0.35
				);

				// Jenis pegangan: jug berlekuk dalam, sloper mulus membulat,
				// crimp memanjang pipih, pocket dengan lubang jari besar.
				const kind = rng();
				const isCrimp = kind >= 0.62 && kind < 0.82;
				const isPocket = kind >= 0.82;
				const isSloper = kind >= 0.4 && kind < 0.62;
				const rotation = rng() * Math.PI * 2;
				const stretchX = isCrimp ? 1.32 + rng() * 0.3 : 1 + rng() * 0.28;
				const stretchY = isCrimp ? 0.58 + rng() * 0.14 : 0.82 + rng() * 0.3;
				const anchors = 8 + Math.floor(rng() * 4);
				const notch = Math.floor(rng() * anchors);
				const cos = Math.cos(rotation);
				const sin = Math.sin(rotation);
				const pts: Pt[] = [];
				for (let k = 0; k < anchors; k++) {
					const angle = (k / anchors) * Math.PI * 2;
					let r = radius * (isSloper ? 0.88 + rng() * 0.2 : 0.76 + rng() * 0.42);
					// Satu lekukan cekung tempat jari mengait; sloper dan
					// crimp tidak berlekuk, permukaannya licin/pipih.
					if (k === notch && !isSloper && !isCrimp) r *= 0.52;
					if (k === (notch + 1) % anchors && !isSloper && !isCrimp) r *= 0.78;
					const lx = Math.cos(angle) * r * stretchX;
					const ly = Math.sin(angle) * r * stretchY;
					pts.push([cx + lx * cos - ly * sin, cy + lx * sin + ly * cos]);
				}
				const color = colors[COLOR_SEQUENCE[(index + colorOffset) % COLOR_SEQUENCE.length]];
				const shift = (scale: number, dx: number, dy: number): Pt[] =>
					pts.map(([x, y]) => [cx + (x - cx) * scale + dx, cy + (y - cy) * scale + dy]);

				// Bayangan jatuh, badan pegangan, lalu teduh bawah dan
				// sorotan atas supaya bentuknya terasa menonjol dari dinding.
				out += el('path', {
					d: smoothPath(shift(1, radius * 0.13, radius * 0.18)),
					fill: '#000000',
					'fill-opacity': 0.15
				});
				out += el('path', {
					d: smoothPath(pts),
					fill: color,
					stroke: background,
					'stroke-width': Math.max(1.2, radius * 0.055),
					'stroke-opacity': 0.55
				});
				out += el('path', {
					d: smoothPath(shift(0.8, radius * 0.05, radius * 0.1)),
					fill: '#000000',
					'fill-opacity': 0.1
				});
				out += el('path', {
					d: smoothPath(shift(0.62, -radius * 0.09, -radius * 0.12)),
					fill: '#ffffff',
					'fill-opacity': 0.18
				});

				// Lubang jari pocket: cekungan gelap besar di badan pegangan.
				if (isPocket) {
					out += el('circle', {
						cx: cx - radius * 0.08,
						cy: cy - radius * 0.05,
						r: radius * 0.34,
						fill: '#000000',
						'fill-opacity': 0.3
					});
					out += el('circle', {
						cx: cx - radius * 0.08,
						cy: cy - radius * 0.05,
						r: radius * 0.21,
						fill: '#000000',
						'fill-opacity': 0.28
					});
				}

				// Baut: ceruk gelap, kepala baut terang, soket hex di tengah.
				const boltAngle = rng() * Math.PI * 2;
				const boltDist = radius * (isPocket ? 0.52 : 0.16);
				const bx = cx + Math.cos(boltAngle) * boltDist;
				const by = cy + Math.sin(boltAngle) * boltDist;
				const boltR = Math.max(1.6, radius * 0.15);
				out += el('circle', {
					cx: bx,
					cy: by,
					r: boltR * 1.55,
					fill: '#000000',
					'fill-opacity': 0.24
				});
				out += el('circle', {
					cx: bx,
					cy: by,
					r: boltR,
					fill: '#ffffff',
					'fill-opacity': 0.55
				});
				let socket = '';
				for (let k = 0; k < 6; k++) {
					const angle = boltAngle + (k / 6) * Math.PI * 2;
					const x = bx + Math.cos(angle) * boltR * 0.48;
					const y = by + Math.sin(angle) * boltR * 0.48;
					socket += `${k === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`;
				}
				out += el('path', { d: `${socket}Z`, fill: '#000000', 'fill-opacity': 0.42 });
			}
		}
		return out;
	}
};

export default climbingHolds;
