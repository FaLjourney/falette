import { circleEl, polygonEl, ribbon, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.3, max: 1, step: 0.05, default: 0.65 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface CruxStar {
	/** Posisi baku relatif terhadap pusat rasi, y ke bawah. */
	x: number;
	y: number;
	/** Kecerahan relatif: Acrux paling terang, Epsilon paling redup. */
	brightness: number;
}

// Posisi baku Crux (utara di atas): Gacrux di puncak, Acrux di kaki
// sedikit ke kanan sehingga sumbu panjangnya miring, Mimosa di kiri,
// Imai di kanan lebih tinggi, dan Epsilon kecil di bawah Mimosa.
// Koordinat diturunkan dari asensio rekta dan deklinasi kelimanya.
const CRUX: readonly CruxStar[] = [
	{ x: -0.05, y: -0.97, brightness: 0.84 }, // Gacrux (gamma)
	{ x: 0.63, y: -0.43, brightness: 0.66 }, // Imai (delta)
	{ x: -0.73, y: -0.1, brightness: 0.94 }, // Mimosa (beta)
	{ x: -0.98, y: 0.13, brightness: 0.5 }, // Epsilon
	{ x: 0.15, y: 1.03, brightness: 1 } // Acrux (alpha)
];

/**
 * Salib Selatan di dalam pita Bima Sakti yang tipis: lima bintang Crux
 * pada posisi bakunya dengan sumbu miring, Kantung Arang sebagai bidang
 * kosong berwarna latar di sisi Mimosa–Acrux yang menelan bintang latar
 * dan cahaya pita di belakangnya, dan bintang lapangan yang jarang.
 */
const southernCross: PatternModule = {
	id: 'southern-cross',
	name: 'Southern Cross',
	category: 'sky-weather',
	params: { size: SIZE, spread: SPREAD, softness: SOFTNESS },
	// Bintang diperbesar dan rasi dilebarkan supaya salibnya langsung
	// terbaca di thumbnail; kelembutan diturunkan agar halo tidak
	// menelan bintang kecilnya.
	thumbParams: { size: 1.25, spread: 0.8, softness: 0.45 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		const area = Math.min(2.2, (width * height) / (unit * unit));

		// Seed: rotasi palet, kemiringan rasi, letak pusatnya, dan arah
		// serta geseran pita Bima Sakti. Urutan pengambilan rng tetap,
		// tidak bergantung pada parameter.
		const colorOffset = Math.floor(rng() * COLORS);
		const tilt = -0.06 + lerp(-0.16, 0.1, rng());
		const preferredX = width * lerp(0.46, 0.54, rng());
		const preferredY = height * lerp(0.44, 0.54, rng());
		const bandAngle = tilt - 0.55 + lerp(-0.07, 0.07, rng());
		const bandShift = unit * lerp(-0.06, 0.06, rng());
		const cosTilt = Math.cos(tilt);
		const sinTilt = Math.sin(tilt);
		const rotate = (x: number, y: number) => ({
			x: x * cosTilt - y * sinTilt,
			y: x * sinTilt + y * cosTilt
		});

		// Sebaran mengatur bentangan rasi terhadap sisi terpendek. Bila
		// gabungan sebaran, ukuran, dan kelembutan ekstrem membuat duri
		// bintang utamanya keluar kanvas, bentangannya menyusut secukupnya
		// supaya kelima bintang tetap utuh di dalam bingkai.
		const rotated = CRUX.map((star) => rotate(star.x, star.y));
		const extentX = Math.max(...rotated.map((point) => Math.abs(point.x)));
		const extentY = Math.max(...rotated.map((point) => Math.abs(point.y)));
		// Jangkauan terjauh bintang terterang: duri panjang atau halo
		// luar, mana yang lebih besar, termasuk jitter ukuran maksimum
		// 1,06. Pad menampung jangkauan itu penuh ditambah margin kecil,
		// jadi duri dan halo tidak pernah terpotong tepi kanvas pada
		// kombinasi parameter dan bentuk kanvas apa pun.
		const spikeMax =
			unit * 0.0155 * size * 1.06 * Math.max(3.1 + 1.5 * softness, 2 + 2.6 * softness);
		const pad = unit * 0.012 + spikeMax;
		const half = Math.min(
			unit * lerp(0.23, 0.44, spread),
			Math.max(0, width / 2 - pad) / extentX,
			Math.max(0, height / 2 - pad) / extentY
		);
		const centerX = clamp(
			preferredX,
			half * extentX + pad,
			Math.max(half * extentX + pad, width - half * extentX - pad)
		);
		const centerY = clamp(
			preferredY,
			half * extentY + pad,
			Math.max(half * extentY + pad, height - half * extentY - pad)
		);
		const stars = CRUX.map((star, i) => ({
			x: centerX + rotated[i].x * half,
			y: centerY + rotated[i].y * half,
			brightness: star.brightness,
			color: colors[(i + colorOffset) % COLORS],
			// Seed: tiap bintang sedikit berbeda ukuran dan arah durinya.
			jitter: lerp(0.94, 1.06, rng()),
			spin: lerp(-0.12, 0.12, rng())
		}));

		let out = el('rect', { width, height, fill: background });

		// Pita Bima Sakti: tujuh sapuan melengkung tipis bertumpuk yang
		// menanjak melintasi rasi, lebarnya menyusut bertahap dan
		// sumbunya bergeser sedikit antarlapisan supaya tepinya larut
		// seperti cahaya, bukan jalan pastel bertangga. Kelembutan
		// melebarkan pita dan menurunkan kepekatannya; tanpa kelembutan
		// pitanya sempit dan lebih tegas.
		const bandCos = Math.cos(bandAngle);
		const bandSin = Math.sin(bandAngle);
		const bandCenterX = centerX - bandSin * bandShift;
		const bandCenterY = centerY + bandCos * bandShift;
		const reach = Math.hypot(width, height) * 0.62;
		const bandOuter = unit * lerp(0.3, 0.62, softness);
		const bandInner = unit * lerp(0.08, 0.18, softness);
		for (let i = 0; i < 7; i++) {
			const t = i / 6;
			// Geseran tegak lurus pita dan lengkung sumbunya; keduanya
			// diturunkan dari nilai seed yang sudah diambil, tanpa
			// menggeser urutan rng untuk debu dan bintang lapangan.
			const sway = Math.sin(i * 2.1 + bandShift) * unit * 0.014 * (0.4 + softness);
			const bend = bandShift * 0.8 + Math.cos(i * 1.7) * unit * 0.01;
			const px = -bandSin;
			const py = bandCos;
			// Sapuan yang sama sebagai bidang isi: sumbu lengkungnya
			// dipecah jadi ruas lurus yang menyimpang paling jauh
			// 0,05px dari kurva aslinya, lalu outline selebar sapuan
			// lama dipotong persis di tepi kanvas. Ujungnya jauh di
			// luar kanvas, jadi tutup bundar stroke lama tidak pernah
			// terlihat dan tidak perlu ditiru.
			const p0: Point = [
				bandCenterX - bandCos * reach + px * sway,
				bandCenterY - bandSin * reach + py * sway
			];
			const p1: Point = [bandCenterX + px * (sway + bend), bandCenterY + py * (sway + bend)];
			const p2: Point = [
				bandCenterX + bandCos * reach + px * sway,
				bandCenterY + bandSin * reach + py * sway
			];
			const bendSize = Math.hypot(p0[0] - 2 * p1[0] + p2[0], p0[1] - 2 * p1[1] + p2[1]);
			const steps = Math.max(1, Math.ceil(Math.sqrt(bendSize / (4 * 0.05))));
			const spine: Point[] = [p0];
			for (let s = 1; s <= steps; s++) {
				const u = s / steps;
				const v = 1 - u;
				spine.push([
					v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0],
					v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]
				]);
			}
			out += polygonEl(
				ribbon(spine, bandOuter * Math.pow(bandInner / bandOuter, t)),
				width,
				height,
				{
					fill: colors[(colorOffset + i + 1) % COLORS],
					opacity: lerp(lerp(0.04, 0.022, softness), lerp(0.075, 0.045, softness), t)
				}
			);
		}

		// Debu bintang yang merapat di sepanjang pita: sebarannya tegak
		// lurus pita mengikuti kelembutan, makin lembut makin menyebar.
		const dustCount = Math.round(130 * area);
		const dustSpread = unit * lerp(0.05, 0.17, softness);
		for (let i = 0; i < dustCount; i++) {
			const along = (rng() * 2 - 1) * reach;
			const across = ((rng() + rng() + rng()) / 1.5 - 1) * dustSpread;
			out += circleEl(
				bandCenterX + bandCos * along - bandSin * across,
				bandCenterY + bandSin * along + bandCos * across,
				unit * (0.001 + rng() * rng() * 0.0026) * (0.75 + 0.25 * size),
				width,
				height,
				{ fill: colors[(i + colorOffset) % COLORS], opacity: lerp(0.25, 0.8, rng()) }
			);
		}

		// Bintang lapangan yang jarang di seluruh langit.
		const fieldCount = Math.round(84 * area);
		for (let i = 0; i < fieldCount; i++) {
			out += circleEl(
				rng() * width,
				rng() * height,
				unit * (0.0011 + rng() * rng() * 0.003) * (0.75 + 0.25 * size),
				width,
				height,
				{ fill: colors[(i + colorOffset + 2) % COLORS], opacity: lerp(0.2, 0.75, rng()) }
			);
		}

		// Kantung Arang: nebula gelap di sisi Mimosa–Acrux. Digambar
		// berwarna latar di atas pita dan bintang latar sehingga jadi
		// bidang kosong yang menelan cahaya di belakangnya. Bentuknya
		// gabungan tiga lobus elips yang tumpang tindih dan sedikit
		// berbeda tiap seed, masing-masing berlapis enam tingkat yang
		// makin lebar dan tipis ke luar mengikuti kelembutan, jadi
		// siluetnya tidak beraturan dan tepinya berbulu — bukan telur
		// putih bertangga di palet terang. Pengambilan rng di sini
		// berjumlah tetap dan tidak menggeser unsur lain: bintang
		// utama sudah ditentukan dan sesudah ini tidak ada rng lagi.
		const coalsackLocal = rotate(-0.68, 0.48);
		const coalsackX = centerX + coalsackLocal.x * half;
		const coalsackY = centerY + coalsackLocal.y * half;
		const sackAngle = tilt - 0.5;
		const sackCos = Math.cos(sackAngle);
		const sackSin = Math.sin(sackAngle);
		const lobes = [
			{ along: -0.3, across: 0.08, rx: 0.34, ry: 0.26 },
			{ along: 0.02, across: -0.16, rx: 0.4, ry: 0.3 },
			{ along: 0.32, across: 0.1, rx: 0.3, ry: 0.24 }
		].map((lobe) => ({
			along: lobe.along + lerp(-0.05, 0.05, rng()),
			across: lobe.across + lerp(-0.05, 0.05, rng()),
			rx: lobe.rx * lerp(0.88, 1.12, rng()),
			ry: lobe.ry * lerp(0.88, 1.12, rng()),
			turn: lerp(-0.25, 0.25, rng())
		}));
		for (let step = 0; step < 6; step++) {
			const t = step / 5;
			const scale = lerp(1 + 0.55 * softness, 0.42, t);
			const opacity = lerp(lerp(0.3, 0.16, softness), lerp(0.72, 0.58, softness), t);
			for (const lobe of lobes) {
				const lx = coalsackX + (lobe.along * sackCos - lobe.across * sackSin) * half;
				const ly = coalsackY + (lobe.along * sackSin + lobe.across * sackCos) * half;
				// Elips yang sama sebagai poligon rapat (menyimpang
				// paling jauh 0,05px, seperti circleEl) supaya lobus
				// yang menyentuh tepi terpotong persis di tepi kanvas.
				const rx = half * lobe.rx * scale;
				const ry = half * lobe.ry * scale;
				const angle = sackAngle + lobe.turn;
				const cos = Math.cos(angle);
				const sin = Math.sin(angle);
				const sides = Math.min(
					720,
					Math.max(8, Math.ceil(Math.PI / Math.acos(1 - Math.min(1, 0.05 / Math.max(rx, ry)))))
				);
				const points: Point[] = [];
				for (let s = 0; s < sides; s++) {
					const a = (2 * Math.PI * s) / sides;
					const ex = rx * Math.cos(a);
					const ey = ry * Math.sin(a);
					points.push([lx + ex * cos - ey * sin, ly + ex * sin + ey * cos]);
				}
				out += polygonEl(points, width, height, { fill: background, opacity });
			}
		}

		// Garis penghubung sangat samar pada kedua sumbu salib supaya
		// bentuknya terbaca sekilas, tanpa jadi diagram yang ramai.
		const axisPairs: readonly (readonly [number, number])[] = [
			[0, 4],
			[2, 1]
		];
		for (const [from, to] of axisPairs) {
			// Outline selebar garis lama; ujung rata di pusat bintang
			// tertutup inti bintang yang digambar sesudahnya, sama
			// seperti tutup bundar stroke lama.
			out += polygonEl(
				ribbon(
					[
						[stars[from].x, stars[from].y],
						[stars[to].x, stars[to].y]
					],
					Math.max(1, unit * 0.0018)
				),
				width,
				height,
				{ fill: colors[(colorOffset + 2) % COLORS], opacity: 0.2 }
			);
		}

		// Lima bintang utama, yang redup dulu supaya Acrux paling depan.
		// Tiap bintang: halo lembut berlapis, duri empat arah, inti padat.
		// Ukuran menskalakan inti dan durinya; kelembutan memanjangkan
		// duri, melebarkan halo, dan menipiskan keduanya.
		const drawOrder = [3, 1, 0, 2, 4];
		for (const index of drawOrder) {
			const star = stars[index];
			const r = unit * 0.0155 * size * star.brightness * star.jitter;
			out += circleEl(star.x, star.y, r * (2 + 2.6 * softness), width, height, {
				fill: star.color,
				opacity: 0.05 + 0.09 * softness
			});
			out += circleEl(star.x, star.y, r * (1.35 + 1.1 * softness), width, height, {
				fill: star.color,
				opacity: 0.1 + 0.1 * softness
			});
			const long = r * (3.1 + 1.5 * softness);
			const short = long * 0.78;
			const waist = r * 0.42;
			const cosSpin = Math.cos(star.spin);
			const sinSpin = Math.sin(star.spin);
			const spike: Point[] = (
				[
					[0, -long],
					[waist, -waist],
					[short, 0],
					[waist, waist],
					[0, long],
					[-waist, waist],
					[-short, 0],
					[-waist, -waist]
				] as Point[]
			).map(([x, y]) => [star.x + x * cosSpin - y * sinSpin, star.y + x * sinSpin + y * cosSpin]);
			out += polygonEl(spike, width, height, {
				fill: star.color,
				opacity: lerp(0.95, 0.75, softness)
			});
			out += circleEl(star.x, star.y, r, width, height, { fill: star.color });
		}
		return out;
	}
};

export default southernCross;
