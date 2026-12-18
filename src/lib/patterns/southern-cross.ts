import { el, num } from '../engine/svg';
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
		const spikeMax = unit * 0.0155 * size * (3.1 + 1.5 * softness);
		const pad = unit * 0.012 + spikeMax * 0.45;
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

		// Pita Bima Sakti: tiga sapuan tebal bertumpuk yang menanjak
		// melintasi rasi. Kelembutan melebarkan pita dan menurunkan
		// kepekatannya; tanpa kelembutan pitanya sempit dan lebih tegas.
		const bandCos = Math.cos(bandAngle);
		const bandSin = Math.sin(bandAngle);
		const bandCenterX = centerX - bandSin * bandShift;
		const bandCenterY = centerY + bandCos * bandShift;
		const reach = Math.hypot(width, height) * 0.62;
		const bandPath =
			`M${num(bandCenterX - bandCos * reach)} ${num(bandCenterY - bandSin * reach)} ` +
			`L${num(bandCenterX + bandCos * reach)} ${num(bandCenterY + bandSin * reach)}`;
		const bandLayers = [
			{ width: unit * lerp(0.3, 0.62, softness), opacity: lerp(0.1, 0.045, softness) },
			{ width: unit * lerp(0.18, 0.38, softness), opacity: lerp(0.12, 0.07, softness) },
			{ width: unit * lerp(0.08, 0.18, softness), opacity: lerp(0.14, 0.09, softness) }
		];
		bandLayers.forEach((layer, i) => {
			out += el('path', {
				d: bandPath,
				fill: 'none',
				stroke: colors[(colorOffset + i + 1) % COLORS],
				'stroke-width': layer.width,
				'stroke-linecap': 'round',
				opacity: layer.opacity
			});
		});

		// Debu bintang yang merapat di sepanjang pita: sebarannya tegak
		// lurus pita mengikuti kelembutan, makin lembut makin menyebar.
		const dustCount = Math.round(130 * area);
		const dustSpread = unit * lerp(0.05, 0.17, softness);
		for (let i = 0; i < dustCount; i++) {
			const along = (rng() * 2 - 1) * reach;
			const across = ((rng() + rng() + rng()) / 1.5 - 1) * dustSpread;
			out += el('circle', {
				cx: bandCenterX + bandCos * along - bandSin * across,
				cy: bandCenterY + bandSin * along + bandCos * across,
				r: unit * (0.001 + rng() * rng() * 0.0026) * (0.75 + 0.25 * size),
				fill: colors[(i + colorOffset) % COLORS],
				opacity: lerp(0.25, 0.8, rng())
			});
		}

		// Bintang lapangan yang jarang di seluruh langit.
		const fieldCount = Math.round(84 * area);
		for (let i = 0; i < fieldCount; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.0011 + rng() * rng() * 0.003) * (0.75 + 0.25 * size),
				fill: colors[(i + colorOffset + 2) % COLORS],
				opacity: lerp(0.2, 0.75, rng())
			});
		}

		// Kantung Arang: nebula gelap di sisi Mimosa–Acrux. Digambar
		// berwarna latar di atas pita dan bintang latar sehingga jadi
		// bidang kosong yang menelan cahaya di belakangnya; lapisannya
		// makin lebar dan tipis ke luar mengikuti kelembutan, jadi
		// tepinya berbulu, bukan potongan keras.
		const coalsackLocal = rotate(-0.68, 0.48);
		const coalsackX = centerX + coalsackLocal.x * half;
		const coalsackY = centerY + coalsackLocal.y * half;
		const coalsackLayers = [
			{ scale: 1 + 0.55 * softness, opacity: lerp(0.55, 0.28, softness) },
			{ scale: 0.82 + 0.3 * softness, opacity: lerp(0.7, 0.5, softness) },
			{ scale: 0.62 + 0.16 * softness, opacity: lerp(0.85, 0.72, softness) },
			{ scale: 0.42, opacity: lerp(0.95, 0.88, softness) }
		];
		for (const layer of coalsackLayers) {
			out += el('ellipse', {
				cx: coalsackX,
				cy: coalsackY,
				rx: half * 0.52 * layer.scale,
				ry: half * 0.36 * layer.scale,
				fill: background,
				opacity: layer.opacity,
				transform: `rotate(${num(((tilt - 0.5) * 180) / Math.PI)} ${num(coalsackX)} ${num(coalsackY)})`
			});
		}

		// Garis penghubung sangat samar pada kedua sumbu salib supaya
		// bentuknya terbaca sekilas, tanpa jadi diagram yang ramai.
		const axisPairs: readonly (readonly [number, number])[] = [
			[0, 4],
			[2, 1]
		];
		for (const [from, to] of axisPairs) {
			out += el('path', {
				d: `M${num(stars[from].x)} ${num(stars[from].y)} L${num(stars[to].x)} ${num(stars[to].y)}`,
				fill: 'none',
				stroke: colors[(colorOffset + 2) % COLORS],
				'stroke-width': Math.max(1, unit * 0.0018),
				'stroke-linecap': 'round',
				opacity: 0.2
			});
		}

		// Lima bintang utama, yang redup dulu supaya Acrux paling depan.
		// Tiap bintang: halo lembut berlapis, duri empat arah, inti padat.
		// Ukuran menskalakan inti dan durinya; kelembutan memanjangkan
		// duri, melebarkan halo, dan menipiskan keduanya.
		const drawOrder = [3, 1, 0, 2, 4];
		for (const index of drawOrder) {
			const star = stars[index];
			const r = unit * 0.0155 * size * star.brightness * star.jitter;
			out += el('circle', {
				cx: star.x,
				cy: star.y,
				r: r * (2 + 2.6 * softness),
				fill: star.color,
				opacity: 0.05 + 0.09 * softness
			});
			out += el('circle', {
				cx: star.x,
				cy: star.y,
				r: r * (1.35 + 1.1 * softness),
				fill: star.color,
				opacity: 0.1 + 0.1 * softness
			});
			const long = r * (3.1 + 1.5 * softness);
			const short = long * 0.78;
			const waist = r * 0.42;
			const spike =
				`M0 ${num(-long)} L${num(waist)} ${num(-waist)} L${num(short)} 0 ` +
				`L${num(waist)} ${num(waist)} L0 ${num(long)} L${num(-waist)} ${num(waist)} ` +
				`L${num(-short)} 0 L${num(-waist)} ${num(-waist)} Z`;
			out += el('path', {
				d: spike,
				fill: star.color,
				opacity: lerp(0.95, 0.75, softness),
				transform:
					`translate(${num(star.x)} ${num(star.y)}) ` +
					`rotate(${num((star.spin * 180) / Math.PI)})`
			});
			out += el('circle', { cx: star.x, cy: star.y, r, fill: star.color });
		}
		return out;
	}
};

export default southernCross;
