import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Galaxy {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	/** Sudut sumbu panjang dalam derajat. */
	angle: number;
	/** Indeks warna pijar utama; warna lain untuk inti, bintik, dan bintang latar. */
	main: number;
	speckles: number;
	knots: number;
}

/** Gumpalan pijar tak beraturan di sepanjang sumbu galaksi: [sepanjang, tegak, skala, opacity]. */
const LOBES: readonly (readonly [number, number, number, number])[] = [
	[-0.58, 0.34, 0.52, 0.5],
	[-0.3, -0.22, 0.74, 0.72],
	[0, 0.05, 0.94, 0.92],
	[0.32, 0.3, 0.68, 0.66],
	[0.6, -0.16, 0.44, 0.46]
];

/**
 * Awan Magellan Besar dan Kecil: dua galaksi satelit langit selatan sebagai
 * pijar lembut berbintik bintang, dihubungkan jembatan bintik samar.
 * Bukan awan kartun — tanpa siluet padat, tepinya larut lewat gradien dan
 * teksturnya datang dari ratusan bintik bintang yang memadat ke inti.
 */
const magellanicClouds: PatternModule = {
	id: 'magellanic-clouds',
	name: 'Magellanic Clouds',
	category: 'sky-weather',
	params: { size: SIZE, spread: SPREAD, softness: SOFTNESS },
	// Sedikit lebih besar, lebih berjauhan, dan lebih tegas supaya dua
	// gumpalannya tetap terbaca sebagai pasangan di thumbnail kecil.
	thumbParams: { size: 1.15, spread: 0.65, softness: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);

		// Seed: goyangan posisi dan kemiringan tiap galaksi. Spread hanya
		// menggeser pasangan ini menjauh dari tengah secara diagonal,
		// jadi mengubahnya tidak mengacak ulang susunan bintiknya.
		const galaxies: Galaxy[] = [
			{
				cx: (0.5 - lerp(0.07, 0.24, spread) + (rng() - 0.5) * 0.05) * width,
				cy: (0.5 - lerp(0.06, 0.21, spread) + (rng() - 0.5) * 0.05) * height,
				rx: unit * 0.34 * size,
				ry: unit * 0.205 * size,
				angle: -22 + (rng() - 0.5) * 14,
				main: 0,
				speckles: 460,
				knots: 14
			},
			{
				cx: (0.5 + lerp(0.08, 0.27, spread) + (rng() - 0.5) * 0.05) * width,
				cy: (0.5 + lerp(0.07, 0.24, spread) + (rng() - 0.5) * 0.05) * height,
				rx: unit * 0.205 * size,
				ry: unit * 0.13 * size,
				angle: 24 + (rng() - 0.5) * 16,
				main: 1,
				speckles: 280,
				knots: 8
			}
		];

		let out = el('rect', { width, height, fill: background });

		// Satu gradien radial per warna; softness mengatur seberapa jauh
		// pijarnya bertahan sebelum larut ke latar. Ellipse memakai kotak
		// pembatasnya sendiri, jadi gradiennya ikut memanjang mengikuti galaksi.
		let defs = '';
		for (let i = 0; i < COLORS; i++) {
			const stops =
				el('stop', {
					offset: '0%',
					'stop-color': colors[i],
					'stop-opacity': lerp(0.85, 0.55, softness)
				}) +
				el('stop', {
					offset: `${Math.round(lerp(28, 58, softness))}%`,
					'stop-color': colors[i],
					'stop-opacity': lerp(0.26, 0.38, softness)
				}) +
				el('stop', { offset: '100%', 'stop-color': colors[i], 'stop-opacity': 0 });
			defs += el('radialGradient', { id: `magellanic-clouds-g${i}` }, stops);
		}
		out += el('defs', {}, defs);

		// Bintang latar langit selatan: jarang dan redup, jumlah mengikuti
		// luas relatif sisi terpendek dan dibatasi supaya elemen tetap
		// jauh di bawah 3000.
		const area = Math.min(2.2, (width * height) / (unit * unit));
		const fieldCount = Math.round(120 * area);
		for (let i = 0; i < fieldCount; i++) {
			const bright = rng() < 0.07;
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * (0.0011 + rng() * rng() * 0.0026) * (bright ? 1.9 : 1),
				fill: colors[[4, 2, 3, 4, 0][i % 5]],
				opacity: bright ? lerp(0.7, 0.95, rng()) : lerp(0.18, 0.6, rng())
			});
		}

		// Jembatan Magellan: lengkung bintik sangat samar di antara kedua
		// galaksi, memudar di kedua ujungnya saat masuk ke gumpalan.
		const [big, small] = galaxies;
		const dx = small.cx - big.cx;
		const dy = small.cy - big.cy;
		const dist = Math.hypot(dx, dy) || 1;
		const ctrlX = (big.cx + small.cx) / 2 + (dy / dist) * unit * 0.13;
		const ctrlY = (big.cy + small.cy) / 2 - (dx / dist) * unit * 0.13;
		for (let i = 0; i < 90; i++) {
			const t = rng();
			const wobble = (rng() + rng() - 1) * unit * 0.035 * (0.4 + Math.sin(t * Math.PI));
			const mt = 1 - t;
			const x = mt * mt * big.cx + 2 * mt * t * ctrlX + t * t * small.cx - (dy / dist) * wobble;
			const y = mt * mt * big.cy + 2 * mt * t * ctrlY + t * t * small.cy + (dx / dist) * wobble;
			out += el('circle', {
				cx: x,
				cy: y,
				r: unit * (0.0012 + rng() * rng() * 0.0024),
				fill: colors[i % 2 === 0 ? 3 : 4],
				opacity: lerp(0.1, 0.42, rng()) * Math.sin(t * Math.PI) ** 0.7
			});
		}

		// Galaksi kecil dulu, lalu yang besar; pijar di bawah, bintik di atas.
		for (const galaxy of [small, big]) {
			const rad = (galaxy.angle * Math.PI) / 180;
			const cos = Math.cos(rad);
			const sin = Math.sin(rad);
			const place = (lx: number, ly: number): [number, number] => [
				galaxy.cx + lx * cos - ly * sin,
				galaxy.cy + lx * sin + ly * cos
			];

			// Pijar: gumpalan-gumpalan gradien yang tumpang tindih tak
			// beraturan. Softness melebarkan halo luarnya; pada 0 halo
			// menyusut dan intinya terasa lebih padat.
			const halo = lerp(1.04, 1.48, softness);
			const inner = lerp(0.6, 0.86, softness);
			for (let i = 0; i < LOBES.length; i++) {
				const [along, across, scale, opacity] = LOBES[i];
				const wobbleScale = lerp(0.9, 1.1, rng());
				const wobbleAcross = (rng() - 0.5) * 0.22;
				const [x, y] = place(along * galaxy.rx, (across + wobbleAcross) * galaxy.ry);
				// Gumpalan selang-seling memakai warna pendamping supaya
				// pijarnya tidak rata satu warna.
				const tint = i % 2 === 0 ? galaxy.main : galaxy.main === 0 ? 2 : 3;
				for (const layer of [
					{ grow: halo, fade: 0.5 },
					{ grow: inner, fade: 1 }
				]) {
					out += el('ellipse', {
						cx: x,
						cy: y,
						rx: galaxy.rx * scale * wobbleScale * layer.grow,
						ry: galaxy.ry * scale * wobbleScale * layer.grow,
						fill: `url(#magellanic-clouds-g${tint})`,
						opacity: opacity * layer.fade * lerp(1, 0.82, softness),
						transform: `rotate(${num(galaxy.angle)} ${num(x)} ${num(y)})`
					});
				}
			}
			// Inti terang sedikit bergeser dari tengah, seperti batang
			// galaksi yang tidak simetris.
			const [coreX, coreY] = place(-0.08 * galaxy.rx, 0.1 * galaxy.ry);
			out += el('ellipse', {
				cx: coreX,
				cy: coreY,
				rx: galaxy.rx * 0.4 * inner,
				ry: galaxy.ry * 0.42 * inner,
				fill: `url(#magellanic-clouds-g2)`,
				opacity: lerp(0.85, 0.55, softness),
				transform: `rotate(${num(galaxy.angle)} ${num(coreX)} ${num(coreY)})`
			});

			// Bintik bintang: memadat ke tengah (sebaran segitiga), sebagian
			// menempel rapat di sepanjang batang. Inilah yang membuatnya
			// terbaca galaksi, bukan awan.
			for (let i = 0; i < galaxy.speckles; i++) {
				const u = rng() + rng() - 1;
				const v = rng() + rng() - 1;
				const onBar = rng() < 0.32;
				const [x, y] = place(
					u * galaxy.rx * 1.02,
					v * galaxy.ry * (onBar ? 0.3 : 0.94) * (1 - 0.3 * Math.abs(u))
				);
				const pick = rng();
				out += el('circle', {
					cx: x,
					cy: y,
					r:
						unit * (0.0013 + rng() ** 2.5 * 0.0038) * (0.8 + 0.25 * size) * (0.85 + 0.5 * softness),
					fill: colors[pick < 0.55 ? galaxy.main : pick < 0.8 ? 4 : galaxy.main === 0 ? 2 : 3],
					opacity: lerp(0.2, 0.95, rng()) * (1 - 0.22 * softness) * (1 - 0.35 * Math.abs(u))
				});
			}

			// Gugus terang di sepanjang batang: halo tipis plus inti kecil.
			for (let i = 0; i < galaxy.knots; i++) {
				const u = rng() + rng() - 1;
				const [x, y] = place(u * galaxy.rx * 0.85, (rng() - 0.5) * galaxy.ry * 0.55);
				const color = colors[i % 2 === 0 ? 2 : 3];
				out += el('circle', {
					cx: x,
					cy: y,
					r: unit * lerp(0.011, 0.02, rng()) * (0.7 + 0.6 * softness),
					fill: color,
					opacity: 0.16
				});
				out += el('circle', {
					cx: x,
					cy: y,
					r: unit * lerp(0.0032, 0.0058, rng()),
					fill: color,
					opacity: lerp(0.75, 0.95, rng())
				});
			}
		}
		return out;
	}
};

export default magellanicClouds;
