import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1, step: 0.05, default: 0.9 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;

type Point = readonly [number, number];

const points = (cx: number, cy: number, shape: readonly Point[], scale: number) =>
	shape.map(([x, y]) => `${num(cx + x * scale)},${num(cy + y * scale)}`).join(' ');

/**
 * Moroccan zellige: eight-pointed stars locked together with cross tiles.
 * The cross is the exact complement of four neighbouring stars, so the two
 * shapes cover the plane edge to edge with no gaps or overlaps.
 */
const zellige: PatternModule = {
	id: 'zellige',
	name: 'Zellige',
	category: 'tiles-textiles',
	params: { density: DENSITY, size: SIZE, drift: DRIFT },
	// Bintang lebih besar di thumbnail supaya salib di antaranya terbaca.
	thumbParams: { density: 3, drift: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const drift = Number(params.drift);
		// Ubin diukur dari sisi terpendek, jadi ukurannya sama di potret
		// maupun lanskap.
		let pitch = Math.min(width, height) / density;
		let cols = Math.ceil(width / pitch);
		let rows = Math.ceil(height / pitch);
		// Jaga jumlah elemen pada rasio ekstrem tanpa mengubah skala normal:
		// tiap sel menggambar salib, belah ketupat, bintang, dan bintang kecil.
		while ((cols + 2) * (rows + 2) > 700) {
			pitch *= Math.sqrt(((cols + 2) * (rows + 2)) / 700);
			cols = Math.ceil(width / pitch);
			rows = Math.ceil(height / pitch);
		}
		// Geometri satu sel. Bintang adalah gabungan dua persegi yang diputar
		// 45 derajat: ujung mata angin sejauh R, ujung diagonal di (a, a), dan
		// lekukan di (a, b). Salib berpusat setengah pitch diagonal dari
		// bintang; tiap sisinya menempel persis pada sisi bintang tetangga,
		// dengan ujung lengan selebar 2e di antara dua ujung bintang.
		const h = pitch / 2;
		const r = h * size;
		const a = r / Math.SQRT2;
		const b = a * (Math.SQRT2 - 1);
		const c = h - a;
		const e = h - r;
		const star: Point[] = [
			[r, 0],
			[a, b],
			[a, a],
			[b, a],
			[0, r],
			[-b, a],
			[-a, a],
			[-a, b],
			[-r, 0],
			[-a, -b],
			[-a, -a],
			[-b, -a],
			[0, -r],
			[b, -a],
			[a, -a],
			[a, -b]
		];
		const cross: Point[] = [
			[-e, -h],
			[e, -h],
			[c, -(h - b)],
			[c, -c],
			[h - b, -c],
			[h, -e],
			[h, e],
			[h - b, c],
			[c, c],
			[c, h - b],
			[e, h],
			[-e, h],
			[-c, h - b],
			[-c, c],
			[-(h - b), c],
			[-h, e],
			[-h, -e],
			[-(h - b), -c],
			[-c, -c],
			[-c, -(h - b)]
		];
		const diamond: Point[] = [
			[c * 0.62, 0],
			[0, c * 0.62],
			[-c * 0.62, 0],
			[0, -c * 0.62]
		];
		// Ubin menyusut sedikit ke pusatnya; latar yang mengintip di antara
		// sambungan menjadi natnya.
		const grout = 0.97;
		// Seed: putaran peran warna. Drift menggeser seluruh bidang ubin
		// secara diagonal, jadi potongan pola di tepi kanvas ikut berubah.
		const offset = Math.floor(rng() * COLORS);
		const originX = (width - (cols - 1) * pitch) / 2 + (drift - 0.5) * pitch * 0.8;
		const originY = (height - (rows - 1) * pitch) / 2 + (drift - 0.5) * pitch * 0.45;
		let out = el('rect', { width, height, fill: background });
		for (let row = -1; row <= rows; row++) {
			for (let col = -1; col <= cols; col++) {
				const cx = originX + col * pitch;
				const cy = originY + row * pitch;
				const parity = (((col + row) % 2) + 2) % 2;
				const starFill = colors[(offset + parity * 2) % COLORS];
				// Salib kebanyakan satu warna; satu dari empat diagonal
				// memakai warna pendamping supaya bidangnya tidak datar.
				const crossAccent = (((col - row) % 4) + 4) % 4 === 0;
				const crossFill = colors[(offset + (crossAccent ? 3 : 1)) % COLORS];
				const accent = colors[(offset + 4) % COLORS];
				// Opasitas glasir sedikit berbeda per ubin, seperti zellige
				// buatan tangan, tanpa menggeser sambungannya.
				out += el('polygon', {
					points: points(cx + h, cy + h, cross, grout),
					fill: crossFill,
					'fill-opacity': 0.92 + rng() * 0.08
				});
				out += el('polygon', {
					points: points(cx + h, cy + h, diamond, 1),
					fill: accent
				});
				out += el('polygon', {
					points: points(cx, cy, star, grout),
					fill: starFill,
					'fill-opacity': 0.92 + rng() * 0.08
				});
				out += el('polygon', {
					points: points(cx, cy, star, 0.36),
					fill: accent
				});
			}
		}
		return out;
	}
};

export default zellige;
