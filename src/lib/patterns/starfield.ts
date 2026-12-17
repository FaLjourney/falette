import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 10, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.3, max: 2.5, step: 0.1, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Star {
	x: number;
	y: number;
	r: number;
	color: string;
	opacity: number;
	bokeh: boolean;
}

/** Small scattered stars with a few soft bokeh light circles, glow faked with layered opacity. */
const starfield: PatternModule = {
	id: 'starfield',
	name: 'Starfield',
	category: 'sky-weather',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	// Bintang sedikit diperbesar supaya titik kecilnya terbaca di thumbnail.
	// Kenaikannya dijaga kecil: size juga menskalakan radius bokeh, jadi
	// size besar membuat gelembung pastel menutupi bidang (cakupan thumbnail
	// berkali lipat hasil sebenarnya). Density dan softness sama dengan
	// bawaan supaya jumlah bintang dan glow-nya tetap jujur.
	thumbParams: { density: 5, size: 1.2, softness: 0.5 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const size = Number(params.size);
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Jumlah mengikuti luas relatif sisi terpendek, dibatasi supaya
		// elemen tetap jauh di bawah 4000 pada density maksimum.
		const area = Math.min(3, (width * height) / (unit * unit));
		const count = Math.round(24 * density * area);
		// Grid bergetar: sebaran merata tanpa gumpalan, posisi persisnya dari seed.
		const cols = Math.max(1, Math.ceil(Math.sqrt((count * width) / height)));
		const rows = Math.ceil(count / cols);
		const cellW = width / cols;
		const cellH = height / rows;
		const colorOffset = Math.floor(rng() * COLORS);
		const stars: Star[] = [];
		for (let i = 0; i < count; i++) {
			const col = i % cols;
			const row = Math.floor(i / cols);
			const x = (col + rng()) * cellW;
			const y = (row + rng()) * cellH;
			const bokeh = rng() < 0.12;
			const r = bokeh
				? unit * lerp(0.02, 0.06, rng()) * size
				: unit * (0.0018 + rng() * rng() * 0.0035) * size;
			const opacity = bokeh ? lerp(0.1, 0.28, rng()) : lerp(0.35, 1, rng());
			stars.push({ x, y, r, color: colors[(i + colorOffset) % COLORS], opacity, bokeh });
		}
		// Bokeh besar digambar dulu supaya bintang kecil tetap di depan.
		stars.sort((a, b) => b.r - a.r);
		let out = el('rect', { width, height, fill: background });
		for (const star of stars) {
			if (softness > 0) {
				// Halo: lingkaran lebih besar dan jauh lebih transparan, tanpa filter.
				out += el('circle', {
					cx: star.x,
					cy: star.y,
					r: star.r * (1.8 + 2.2 * softness),
					fill: star.color,
					opacity: star.opacity * (0.04 + 0.14 * softness)
				});
			}
			if (star.bokeh && softness > 0) {
				// Cincin tengah membuat tepi bokeh turun bertahap, bukan potongan keras.
				out += el('circle', {
					cx: star.x,
					cy: star.y,
					r: star.r * lerp(0.55, 0.8, softness),
					fill: star.color,
					opacity: star.opacity * 0.7
				});
			}
			out += el('circle', {
				cx: star.x,
				cy: star.y,
				r: star.r,
				fill: star.color,
				opacity: star.opacity
			});
		}
		return out;
	}
};

export default starfield;
