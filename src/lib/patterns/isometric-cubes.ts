import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.5, max: 1, step: 0.05, default: 0.9 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.2 };

const COLORS = 5;
const SQRT3 = Math.sqrt(3);
// Tiga tingkat terang satu warna: atas penuh, kanan sedang, kiri paling redup
// karena opacity-nya menyatu ke latar.
const TOP = 1;
const RIGHT = 0.68;
const LEFT = 0.42;

const points = (pts: readonly (readonly [number, number])[]) =>
	pts.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

/** Isometric cubes from three shaded rhombi, tiled pointy-top. */
const isometricCubes: PatternModule = {
	id: 'isometric-cubes',
	name: 'Isometric Cubes',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, height: HEIGHT },
	// Kubus lebih besar di thumbnail supaya tiga sisinya terbaca.
	thumbParams: { density: 5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const tall = Number(params.height);
		// Jarak antar pusat kubus mengikuti sisi terpendek, jadi potret dan
		// lanskap sama rapatnya. Pada ukuran penuh (size 1) kubus saling
		// menempel tanpa celah; size lebih kecil menyisakan garis latar.
		let dx = Math.min(width, height) / density;
		let dy = (dx / SQRT3) * (1.5 + tall);
		// Rasio ekstrem tidak boleh meledakkan jumlah elemen (3 per kubus).
		const estimate = (width / dx + 2) * (height / dy + 2);
		if (estimate > 1200) {
			const scale = Math.sqrt(estimate / 1200);
			dx *= scale;
			dy *= scale;
		}
		const r = (dx / SQRT3) * size;
		const ext = tall * r;
		const halfW = (SQRT3 / 2) * r;
		// Seed: geseran grid, awal pita warna, kubus yang absen, dan sesekali
		// warna yang melompat satu langkah dari pitanya.
		const ox = -dx + rng() * dx;
		const oy = -dy + rng() * dy;
		const colorOffset = Math.floor(rng() * COLORS);
		const cols = Math.ceil((width - ox) / dx) + 1;
		const rows = Math.ceil((height - oy) / dy) + 1;
		let out = el('rect', { width, height, fill: background });
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const roll = rng();
				if (roll < 0.1) continue;
				const cx = ox + col * dx + (row % 2 ? dx / 2 : 0);
				const cy = oy + row * dy;
				if (cx + halfW < 0 || cx - halfW > width) continue;
				if (cy + r < 0 || cy - r - ext > height) continue;
				const band = col + row * 2 + colorOffset + (roll > 0.82 ? 1 : 0);
				const color = colors[band % COLORS];
				// Pusat sisi atas terangkat sejauh ext; height 0 = kubus murni,
				// height besar = tiang. Titik-titiknya searah jarum jam.
				const top: [number, number] = [cx, cy - ext];
				const upperLeft: [number, number] = [cx - halfW, cy - r / 2 - ext];
				const apex: [number, number] = [cx, cy - r - ext];
				const upperRight: [number, number] = [cx + halfW, cy - r / 2 - ext];
				const lowerRight: [number, number] = [cx + halfW, cy + r / 2];
				const bottom: [number, number] = [cx, cy + r];
				const lowerLeft: [number, number] = [cx - halfW, cy + r / 2];
				out += el('polygon', {
					points: points([top, upperLeft, lowerLeft, bottom]),
					fill: color,
					opacity: LEFT
				});
				out += el('polygon', {
					points: points([top, bottom, lowerRight, upperRight]),
					fill: color,
					opacity: RIGHT
				});
				out += el('polygon', {
					points: points([top, upperLeft, apex, upperRight]),
					fill: color,
					opacity: TOP
				});
			}
		}
		return out;
	}
};

export default isometricCubes;
