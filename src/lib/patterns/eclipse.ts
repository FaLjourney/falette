import { hexToOklch, oklchToHex } from '../engine/color';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 0.7, step: 0.01, default: 0.42 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.15, max: 1, step: 0.05, default: 0.55 };

const COLORS = 4;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Gerhana matahari total: cakram bulan yang selalu nyaris hitam, korona
 * streamer asimetris (lobus ekuator panjang, sikat kutub pendek), dan
 * cincin berlian yang menyala di satu titik tepi cakram.
 *
 * Warna palet tidak pernah cukup gelap untuk cakram — di varian gelap
 * semua warna palet justru lebih terang dari langitnya — jadi cakram dan
 * cahaya korona diturunkan ke terang absolut dari hue palet, bukan dipakai
 * apa adanya.
 */
const eclipse: PatternModule = {
	id: 'eclipse',
	name: 'Eclipse',
	category: 'sky-weather',
	params: { size: SIZE, softness: SOFTNESS, spread: SPREAD },
	// Cakram dan korona lebih besar di thumbnail supaya gerhananya terbaca kecil.
	thumbParams: { size: 0.52, spread: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const softness = Number(params.softness);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);

		// Urutkan warna menurut terang: aksen dan bintang dari tengah palet,
		// hue cakram dari yang tergelap, hue korona dari yang terterang.
		const sorted = [...colors].sort((a, b) => hexToOklch(a.slice(1)).l - hexToOklch(b.slice(1)).l);
		const [, accent, star] = sorted;
		const darkest = hexToOklch(sorted[0].slice(1));
		const brightest = hexToOklch(sorted[COLORS - 1].slice(1));
		const bgL = hexToOklch(background.slice(1)).l;
		const lightSky = bgL > 0.5;

		// Cakram gelap absolut di kedua varian: jauh di bawah terang langit
		// (langit gelap L≈0,24 → cakram L≈0,10), kroma ditekan supaya tidak
		// terbaca planet berwarna. Korona sebaliknya dipaksa terang; di
		// langit terang sedikit ditahan supaya tetap terlihat di atas halo.
		const disc = `#${oklchToHex({
			l: clamp(bgL - 0.14, 0.04, 0.1),
			c: Math.min(darkest.c, 0.025),
			h: darkest.h
		})}`;
		const corona = `#${oklchToHex({
			l: clamp(brightest.l, lightSky ? 0.76 : 0.9, 0.93),
			c: Math.min(brightest.c, 0.09),
			h: brightest.h
		})}`;
		const diamond = `#${oklchToHex({
			l: 0.98,
			c: Math.min(brightest.c, 0.03),
			h: brightest.h
		})}`;

		// Seed diambil semua di awal dengan jumlah tetap, supaya mengubah
		// parameter tidak mengocok ulang komposisinya.
		const cx = width / 2 + (rng() - 0.5) * width * 0.08;
		const cy = height / 2 + (rng() - 0.5) * height * 0.08;
		const diamondAngle = lerp(-2.4, -0.5, rng());
		// Sumbu ekuator korona: streamer terpanjang sejajar sumbu ini,
		// terpendek tegak lurusnya, seperti gerhana total sungguhan.
		const axis = rng() * Math.PI;
		const phases = [rng() * Math.PI * 2, rng() * Math.PI * 2];
		const prominences = Array.from({ length: 3 }, () => ({
			angle: rng() * Math.PI * 2,
			radius: lerp(0.025, 0.05, rng())
		}));
		const streamers = Array.from({ length: 56 }, (_, i) => ({
			angle: (i / 56) * Math.PI * 2 + (rng() - 0.5) * 0.08,
			length: lerp(0.72, 1.28, rng()) * (rng() < 0.15 ? 1.25 : 1),
			bend: (rng() - 0.5) * 0.16,
			width: lerp(0.7, 1.3, rng())
		}));
		const stars = Array.from({ length: 48 }, () => ({
			x: rng() * width,
			y: rng() * height,
			r: unit * lerp(0.0012, 0.0032, rng()),
			twinkle: rng()
		}));

		const radius = (size * unit) / 2;
		// Jangkauan streamer ekuator dari tepi cakram; dibatasi supaya
		// ujungnya tidak menelan kanvas.
		const reach = radius * lerp(0.3, 1.4, spread);
		const outer = Math.min(radius + reach, unit * 0.74);
		const dec = unit >= 500 ? 0 : 1;
		const pt = (angle: number, r: number) =>
			`${(cx + Math.cos(angle) * r).toFixed(dec)} ${(cy + Math.sin(angle) * r).toFixed(dec)}`;

		let out = el('rect', { width, height, fill: background });

		// Langit menggelap di sekitar gerhana: lingkaran nyaris hitam tembus
		// pandang bertumpuk, makin pekat ke arah cakram. Softness melebarkan
		// dan melembutkan tepinya.
		const haloLayers = 28;
		const haloOuter = Math.min(unit * 0.88, outer * lerp(1.05, 1.35, softness));
		for (let i = 0; i < haloLayers; i++) {
			const t = i / (haloLayers - 1);
			out += el('circle', {
				cx,
				cy,
				r: lerp(haloOuter, radius * 1.2, t ** 1.2),
				fill: disc,
				'fill-opacity': lightSky ? 0.026 : 0.01
			});
		}

		// Bintang muncul di langit yang menggelap, memudar dekat korona.
		for (const s of stars) {
			const dist = Math.hypot(s.x - cx, s.y - cy);
			if (dist < radius * 1.08) continue;
			const fade = clamp((dist - radius) / Math.max(1, outer - radius), 0, 1);
			out += el('circle', {
				cx: s.x,
				cy: s.y,
				r: s.r,
				fill: s.twinkle < 0.25 ? accent : star,
				'fill-opacity': lerp(0.15, 0.85, fade) * lerp(0.5, 1, s.twinkle) * (lightSky ? 0.6 : 1)
			});
		}

		// Streamer korona: pita meruncing melengkung dari tepi cakram,
		// panjangnya didominasi kedekatan ke sumbu ekuator (pangkat tiga,
		// jadi kutubnya pendek) plus jitter seed. Dua lapis per streamer —
		// selubung aksen lebar dan redup, inti korona sempit dan terang —
		// menggantikan cincin konsentris yang terbaca seperti target.
		// Softness melebarkan dan meredupkan keduanya.
		const streamerPath = (angle: number, tipR: number, bend: number, halfW: number) => {
			const baseR = radius * 0.96;
			const halfAngle = halfW / radius;
			const midR = lerp(baseR, tipR, 0.5);
			const tipAngle = angle + bend;
			return (
				`M${pt(angle - halfAngle, baseR)}` +
				`Q${pt(angle - halfAngle * 0.5 + bend * 0.4, midR)} ${pt(tipAngle, tipR)}` +
				`Q${pt(angle + halfAngle * 0.5 + bend * 0.4, midR)} ${pt(angle + halfAngle, baseR)}Z`
			);
		};
		const streamerGeom = streamers.map((s) => {
			const equatorial = Math.abs(Math.cos(s.angle - axis));
			const len = reach * (0.22 + 0.9 * equatorial ** 3) * s.length;
			return {
				...s,
				equatorial,
				tipR: Math.min(radius + len, unit * 0.74),
				halfW: radius * lerp(0.03, 0.075, softness) * (0.7 + 0.5 * equatorial) * s.width
			};
		});
		for (const s of streamerGeom) {
			out += el('path', {
				d: streamerPath(s.angle, s.tipR, s.bend, s.halfW * 2.8),
				fill: accent,
				'fill-opacity': lerp(0.045, 0.025, softness) * (0.5 + 0.5 * s.equatorial)
			});
		}
		for (const s of streamerGeom) {
			out += el('path', {
				d: streamerPath(s.angle, s.tipR, s.bend, s.halfW),
				fill: corona,
				'fill-opacity': lerp(0.2, 0.09, softness) * (0.45 + 0.55 * s.equatorial)
			});
		}

		// Pijar korona dalam: sedikit lapisan menumpuk makin terang ke tepi
		// cakram, membengkak ke arah ekuator mengikuti sumbu streamer.
		const glowLayers = 8;
		const glowPoints = 36;
		for (let i = 0; i < glowLayers; i++) {
			const t = i / (glowLayers - 1);
			const base = radius * lerp(1.55, 1.03, t ** 1.25);
			let d = '';
			for (let j = 0; j < glowPoints; j++) {
				const theta = (j / glowPoints) * Math.PI * 2;
				const bulge =
					1 +
					lerp(0.17, 0.02, t) * Math.cos(2 * (theta - axis)) +
					0.035 * Math.sin(3 * theta + phases[0]) +
					0.02 * Math.sin(5 * theta + phases[1]);
				d += `${j === 0 ? 'M' : 'L'}${pt(theta, base * bulge)}`;
			}
			out += el('path', {
				d: `${d}Z`,
				fill: t < 0.4 ? accent : corona,
				'fill-opacity': lerp(0.02, lerp(0.26, 0.15, softness), t ** 2.2)
			});
		}

		// Prominensa: tonjolan aksen kecil di tepi, separuhnya tertutup cakram.
		for (const p of prominences) {
			out += el('circle', {
				cx: cx + Math.cos(p.angle) * radius * 0.99,
				cy: cy + Math.sin(p.angle) * radius * 0.99,
				r: radius * p.radius,
				fill: accent,
				'fill-opacity': 0.85
			});
		}

		// Cakram bulan nyaris hitam menutup pusat korona.
		out += el('circle', { cx, cy, r: radius, fill: disc });

		// Kromosfer aksen tipis tepat di luar tepi, lalu rim korona terang
		// yang menegaskan siluet cakram; softness menebalkan rimnya.
		out += el('circle', {
			cx,
			cy,
			r: radius * 1.012,
			fill: 'none',
			stroke: accent,
			'stroke-width': Math.max(1, radius * 0.012),
			'stroke-opacity': 0.5
		});
		out += el('circle', {
			cx,
			cy,
			r: radius,
			fill: 'none',
			stroke: corona,
			'stroke-width': radius * lerp(0.016, 0.045, softness),
			'stroke-opacity': lerp(0.95, 0.7, softness)
		});

		// Cincin berlian: busur terang di tepi cakram, manik Baily di
		// sisinya, halo bertumpuk, dan kilau empat ujung yang memanjang
		// searah garis singgung tepi — satu titik cahaya terakhir.
		const dx = cx + Math.cos(diamondAngle) * radius;
		const dy = cy + Math.sin(diamondAngle) * radius;
		out += el('path', {
			d:
				`M${pt(diamondAngle - 0.38, radius * 1.005)}` +
				`A${(radius * 1.005).toFixed(1)} ${(radius * 1.005).toFixed(1)} 0 0 1 ${pt(diamondAngle + 0.38, radius * 1.005)}`,
			fill: 'none',
			stroke: diamond,
			'stroke-width': radius * 0.04,
			'stroke-linecap': 'round',
			'stroke-opacity': 0.95
		});
		for (const [offset, r, opacity] of [
			[-0.52, 0.016, 0.75],
			[0.52, 0.013, 0.65],
			[0.66, 0.009, 0.5]
		] as const) {
			out += el('circle', {
				cx: cx + Math.cos(diamondAngle + offset) * radius * 1.005,
				cy: cy + Math.sin(diamondAngle + offset) * radius * 1.005,
				r: radius * r,
				fill: diamond,
				'fill-opacity': opacity
			});
		}
		for (const [r, opacity] of [
			[0.2, 0.1],
			[0.12, 0.2],
			[0.06, 0.4]
		] as const) {
			out += el('circle', { cx: dx, cy: dy, r: radius * r, fill: corona, 'fill-opacity': opacity });
		}
		const tangent = diamondAngle + Math.PI / 2;
		const sparkle = (
			alongTangent: number,
			alongRadial: number,
			waist: number,
			fill: string,
			opacity: number
		) => {
			let d = '';
			for (let j = 0; j < 8; j++) {
				const theta = tangent + (j / 8) * Math.PI * 2;
				const along = j % 2 === 0 ? (j % 4 === 0 ? alongTangent : alongRadial) : waist;
				const x = dx + Math.cos(theta) * along;
				const y = dy + Math.sin(theta) * along;
				d += `${j === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
			}
			return el('path', { d: `${d}Z`, fill, 'fill-opacity': opacity });
		};
		out += sparkle(radius * 0.52, radius * 0.34, radius * 0.04, corona, 0.95);
		out += sparkle(radius * 0.34, radius * 0.22, radius * 0.024, diamond, 0.95);
		out += el('circle', { cx: dx, cy: dy, r: radius * 0.038, fill: diamond });

		return out;
	}
};

export default eclipse;
