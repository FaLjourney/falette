import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 5 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.1, max: 0.75, step: 0.05, default: 0.45 };
const ANGLE: NumberParamDef = { type: 'number', min: -45, max: 45, step: 5, default: -20 };

const COLORS = 5;
const STARS = 48;
const GOLDEN_ANGLE = 2.399963;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Tilted concentric elliptical orbits around a small sun, one planet per orbit. */
const orbits: PatternModule = {
	id: 'orbits',
	name: 'Orbits',
	category: 'sky-weather',
	params: { layers: LAYERS, stretch: STRETCH, angle: ANGLE },
	// Lintasan lebih sedikit di thumbnail supaya planetnya tetap terbaca.
	thumbParams: { layers: 4, stretch: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const ratio = 1 - Number(params.stretch);
		const angle = Number(params.angle);
		const tilt = (angle * Math.PI) / 180;
		const cos = Math.cos(tilt);
		const sin = Math.sin(tilt);
		const unit = Math.min(width, height);
		const cx = width / 2;
		const cy = height / 2;
		// Seed: palette rotation, where the planets sit, and which one is ringed.
		const colorOffset = Math.floor(rng() * COLORS);
		const planetBase = rng() * Math.PI * 2;
		const ringed = Math.floor(rng() * layers);
		// Semi-major axis of the outermost orbit, scaled so the tilted ellipse
		// (plus its planet) stays inside the canvas at any aspect ratio.
		const availX = width / 2 - unit * 0.07;
		const availY = height / 2 - unit * 0.07;
		const extentX = Math.sqrt(cos * cos + ratio * ratio * sin * sin);
		const extentY = Math.sqrt(sin * sin + ratio * ratio * cos * cos);
		const outer = Math.min(availX / extentX, availY / extentY);
		const strokeWidth = Math.max(1.2, unit * 0.004);

		let out = el('rect', { width, height, fill: background });
		// Bintang jarang dan samar mengisi langit di sekeliling lintasan.
		for (let i = 0; i < STARS; i++) {
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * height,
				r: unit * lerp(0.0022, 0.0045, rng()),
				fill: colors[(i + colorOffset) % COLORS],
				'fill-opacity': lerp(0.16, 0.42, rng())
			});
		}
		const planets: string[] = [];
		for (let i = 0; i < layers; i++) {
			const depth = layers === 1 ? 1 : i / (layers - 1);
			const a = outer * lerp(0.2, 1, Math.pow((i + 1) / layers, 0.9));
			const b = a * ratio;
			const color = colors[(i + colorOffset) % COLORS];
			out += el('ellipse', {
				cx,
				cy,
				rx: a,
				ry: b,
				fill: 'none',
				stroke: color,
				'stroke-width': strokeWidth,
				'stroke-opacity': lerp(0.85, 0.5, depth),
				transform: `rotate(${num(angle)} ${num(cx)} ${num(cy)})`
			});
			// Sudut planet tersebar mengikuti golden angle plus jitter seed,
			// jadi tidak pernah bergerombol di satu sisi matahari.
			const t = planetBase + i * GOLDEN_ANGLE + lerp(-0.35, 0.35, rng());
			const localX = a * Math.cos(t);
			const localY = b * Math.sin(t);
			const px = cx + localX * cos - localY * sin;
			const py = cy + localX * sin + localY * cos;
			const pr = Math.max(2.5, unit * lerp(0.013, 0.026, rng()) * lerp(0.85, 1.15, depth));
			if (i === ringed) {
				planets.push(
					el('ellipse', {
						cx: px,
						cy: py,
						rx: pr * 2,
						ry: pr * 0.55,
						fill: 'none',
						stroke: color,
						'stroke-width': strokeWidth,
						'stroke-opacity': 0.8,
						transform: `rotate(${num(angle)} ${num(px)} ${num(py)})`
					})
				);
			}
			planets.push(el('circle', { cx: px, cy: py, r: pr, fill: color }));
		}
		// Matahari kecil di pusat dengan halo lembut, digambar di atas lintasan
		// tetapi di bawah planet.
		const sunColor = colors[(colorOffset + 2) % COLORS];
		const sunR = Math.max(4, unit * 0.034);
		out += el('circle', { cx, cy, r: sunR * 2.1, fill: sunColor, 'fill-opacity': 0.14 });
		out += el('circle', { cx, cy, r: sunR * 1.45, fill: sunColor, 'fill-opacity': 0.2 });
		out += el('circle', { cx, cy, r: sunR, fill: sunColor });
		out += planets.join('');
		return out;
	}
};

export default orbits;
