import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

// Genap saja supaya ekuator dan meridian tengah selalu ikut tergambar.
const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 2, default: 8 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 3, step: 0.25, default: 1 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

const COLORS = 4;
const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Orthographic globe: curved meridians and parallels with one hatched abstract continent. */
const globeGraticule: PatternModule = {
	id: 'globe-graticule',
	name: 'Globe Graticule',
	category: 'geometry',
	params: { density: DENSITY, thickness: THICKNESS, drift: DRIFT },
	// Garis lebih sedikit dan lebih tebal supaya bola terbaca di thumbnail.
	thumbParams: { density: 6, thickness: 2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const drift = Number(params.drift);
		const min = Math.min(width, height);
		const radius = min * 0.43;
		// Drift menggeser bola sedikit, memiringkan sumbunya, dan menyeret
		// benua melintasi garis bujur, seperti bola yang diputar perlahan.
		const cx = width / 2 + (drift - 0.5) * min * 0.1;
		const cy = height / 2 - (drift - 0.5) * min * 0.06;
		const tilt = (drift - 0.5) * 0.55;
		const cosT = Math.cos(tilt);
		const sinT = Math.sin(tilt);
		const stroke = Math.max(0.6, radius * 0.0038 * thickness);

		// Seed: geseran warna, letak dan bentuk benua, titik-titik latar.
		// Jumlah panggilan rng tetap, tak tergantung parameter.
		const colorOffset = Math.floor(rng() * COLORS);
		const continentLonBase = lerp(-18, 4, rng());
		const continentLat = lerp(4, 20, rng());
		const phase1 = rng() * Math.PI * 2;
		const phase2 = rng() * Math.PI * 2;
		const peninsulaAngle = rng() * Math.PI * 2;
		const coastJitter = Array.from({ length: 28 }, () => lerp(0.95, 1.05, rng()));
		const dots = Array.from({ length: 56 }, () => ({
			x: rng() * width,
			y: rng() * height,
			r: lerp(0.35, 1, rng()),
			opacity: lerp(0.2, 0.55, rng())
		}));
		const color = (i: number) => colors[(colorOffset + i) % COLORS];
		const graticule = color(0);
		const continentFill = color(1);
		const hatch = color(2);
		const accent = color(3);

		// Proyeksi ortografik: lat/lon di permukaan bola depan diputar
		// sebesar kemiringan sumbu, jadi garis bujur-lintang melengkung
		// mengikuti bola dan merapat di dekat tepinya.
		const proj = (lat: number, lon: number): [number, number] => {
			const phi = lat * DEG;
			const x = Math.cos(phi) * Math.sin(lon * DEG);
			const y = Math.sin(phi);
			return [cx + radius * (x * cosT + y * sinT), cy + radius * (x * sinT - y * cosT)];
		};
		const path = (points: [number, number][], close = false) =>
			points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join(' ') +
			(close ? ' Z' : '');
		// Sampel garis lat/lon tetap tiap 5 derajat supaya lengkungnya halus.
		const meridian = (lon: number) =>
			path(Array.from({ length: 37 }, (_, i) => proj(-90 + i * 5, lon)));
		const parallel = (lat: number, from = -90, to = 90) => {
			const steps = Math.max(2, Math.ceil((to - from) / 5));
			return path(
				Array.from({ length: steps + 1 }, (_, i) => proj(lat, from + ((to - from) * i) / steps))
			);
		};

		let out = el('rect', { width, height, fill: background });

		// Titik koordinat samar di luar bola, mengisi bidang wallpaper.
		for (const [i, dot] of dots.entries()) {
			if (Math.hypot(dot.x - cx, dot.y - cy) < radius * 1.18) continue;
			out += el('circle', {
				cx: dot.x,
				cy: dot.y,
				r: Math.max(0.8, min * 0.004 * dot.r),
				fill: i % 3 === 0 ? accent : graticule,
				opacity: dot.opacity
			});
		}

		// Tanda derajat mengelilingi bola, sejajar kemiringan sumbu.
		for (let i = 0; i < 24; i++) {
			const angle = tilt + (i / 24) * Math.PI * 2;
			const long = i % 6 === 0;
			const r1 = radius * 1.055;
			const r2 = radius * (long ? 1.11 : 1.085);
			out += el('line', {
				x1: cx + Math.sin(angle) * r1,
				y1: cy - Math.cos(angle) * r1,
				x2: cx + Math.sin(angle) * r2,
				y2: cy - Math.cos(angle) * r2,
				stroke: accent,
				'stroke-width': stroke * (long ? 1.1 : 0.75),
				opacity: long ? 0.75 : 0.45
			});
		}

		// Cakram samudra tipis sebagai alas bola.
		out += el('circle', { cx, cy, r: radius, fill: graticule, opacity: 0.12 });

		// Garis lintang dan bujur; ekuator dan meridian tengah ditegaskan.
		for (let i = 1; i < density; i++) {
			const lat = -90 + (i * 180) / density;
			const equator = lat === 0;
			out += el('path', {
				d: parallel(lat),
				fill: 'none',
				stroke: equator ? accent : graticule,
				'stroke-width': stroke * (equator ? 1.5 : 1),
				opacity: equator ? 0.9 : 0.55
			});
		}
		for (let i = 1; i < density; i++) {
			const lon = -90 + (i * 180) / density;
			const central = lon === 0;
			out += el('path', {
				d: meridian(lon),
				fill: 'none',
				stroke: graticule,
				'stroke-width': stroke * (central ? 1.4 : 1),
				opacity: central ? 0.85 : 0.55
			});
		}

		// Satu benua abstrak di ruang lat/lon: elips berharmonik dengan satu
		// semenanjung, jadi tepinya ikut menyempit mengikuti bola.
		const centerLon = clamp(continentLonBase + (drift - 0.5) * 36, -26, 26);
		const coast: [number, number][] = [];
		for (let k = 0; k < 28; k++) {
			const theta = (k / 28) * Math.PI * 2;
			let f = 0.82 + 0.16 * Math.sin(2 * theta + phase1) + 0.1 * Math.sin(3 * theta + phase2);
			const d = Math.atan2(Math.sin(theta - peninsulaAngle), Math.cos(theta - peninsulaAngle));
			f += 0.38 * Math.exp(-(d * d) / 0.18);
			f *= coastJitter[k];
			coast.push([
				clamp(centerLon + Math.cos(theta) * 27 * f, -80, 80),
				clamp(continentLat + Math.sin(theta) * 20 * f, -60, 66)
			]);
		}
		out += el('path', {
			d: path(
				coast.map(([lon, lat]) => proj(lat, lon)),
				true
			),
			fill: continentFill,
			opacity: 0.78
		});

		// Arsir benua: segmen garis lintang di dalam pantai, dipotong persis
		// oleh perpotongan tepi poligon, jadi arsirnya melengkung bersama bola.
		const lats = coast.map(([, lat]) => lat);
		const latMin = Math.min(...lats);
		const latMax = Math.max(...lats);
		for (let row = Math.ceil(latMin / 4.2) * 4.2; row < latMax; row += 4.2) {
			const crossings: number[] = [];
			for (let k = 0; k < coast.length; k++) {
				const [lon1, lat1] = coast[k];
				const [lon2, lat2] = coast[(k + 1) % coast.length];
				if (lat1 > row !== lat2 > row) {
					crossings.push(lerp(lon1, lon2, (row - lat1) / (lat2 - lat1)));
				}
			}
			crossings.sort((a, b) => a - b);
			for (let k = 0; k + 1 < crossings.length; k += 2) {
				const from = crossings[k] + 1.2;
				const to = crossings[k + 1] - 1.2;
				if (to - from < 3) continue;
				out += el('path', {
					d: parallel(row, from, to),
					fill: 'none',
					stroke: hatch,
					'stroke-width': stroke * 1.15,
					'stroke-linecap': 'round',
					opacity: 0.85
				});
			}
		}
		out += el('path', {
			d: path(
				coast.map(([lon, lat]) => proj(lat, lon)),
				true
			),
			fill: 'none',
			stroke: hatch,
			'stroke-width': stroke * 1.8,
			'stroke-linejoin': 'round',
			opacity: 0.95
		});

		// Tepi bola, ujung sumbu yang menonjol keluar, dan titik kutub.
		out += el('circle', {
			cx,
			cy,
			r: radius,
			fill: 'none',
			stroke: accent,
			'stroke-width': stroke * 2.2,
			opacity: 0.95
		});
		for (const sign of [1, -1]) {
			out += el('line', {
				x1: cx + sign * sinT * radius * 1.02,
				y1: cy - sign * cosT * radius * 1.02,
				x2: cx + sign * sinT * radius * 1.16,
				y2: cy - sign * cosT * radius * 1.16,
				stroke: accent,
				'stroke-width': stroke * 1.2,
				'stroke-linecap': 'round',
				opacity: 0.8
			});
		}
		const [poleX, poleY] = proj(90, 0);
		out += el('circle', { cx: poleX, cy: poleY, r: stroke * 2.2, fill: accent });

		return out;
	}
};

export default globeGraticule;
