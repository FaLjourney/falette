import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const AMPLITUDE: NumberParamDef = { type: 'number', min: 0.2, max: 2, step: 0.1, default: 1 };
const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 6, step: 1, default: 3 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
/** Titik sampel tepi tirai: cukup halus untuk gelombang, tetap ringan. */
const SAMPLES = 56;
/** Sinar vertikal per tirai; 6 tirai maksimum tetap jauh di bawah 3000 elemen. */
const RAYS = 84;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Curtain {
	/** Garis dasar tirai (tepi bawah yang paling terang), pecahan tinggi kanvas. */
	baseY: number;
	/** Tinggi tirai ke atas dari garis dasar, pecahan tinggi kanvas. */
	rise: number;
	/** Tiga gelombang sinus penyusun undulasi tepi bawah. */
	waves: { freq: number; phase: number; weight: number }[];
	color: string;
	midColor: string;
	topColor: string;
	brightness: number;
}

/** Aurora australis: tirai cahaya vertikal berlapis di atas horizon es berbintang. */
const auroraAustralis: PatternModule = {
	id: 'aurora-australis',
	name: 'Aurora Australis',
	category: 'sky-weather',
	params: { amplitude: AMPLITUDE, layers: LAYERS, softness: SOFTNESS },
	// Tirai lebih bergelombang dan tepinya lebih tegas supaya terbaca kecil.
	thumbParams: { amplitude: 1.4, layers: 3, softness: 0.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const amplitude = Number(params.amplitude);
		const layers = Math.max(1, Math.round(Number(params.layers)));
		const softness = Number(params.softness);
		const unit = Math.min(width, height);
		// Seed: rotasi palet digambar pertama supaya bintang tidak bergeser
		// saat parameter tirai diubah.
		const colorOffset = Math.floor(rng() * COLORS);
		const colorAt = (i: number) => colors[(i + colorOffset) % COLORS];
		let out = el('rect', { width, height, fill: background });

		// Bintang di langit di atas horizon es.
		const horizonY = height * 0.84;
		const area = Math.min(3, (width * height) / (unit * unit));
		const starCount = Math.round(110 * area);
		for (let i = 0; i < starCount; i++) {
			const bright = rng() < 0.07;
			out += el('circle', {
				cx: rng() * width,
				cy: rng() * horizonY,
				r: unit * (0.0011 + rng() * rng() * 0.0024) * (bright ? 1.9 : 1),
				fill: colorAt(i),
				opacity: bright ? 0.95 : lerp(0.25, 0.75, rng())
			});
		}

		// Tirai dari belakang (tinggi, redup) ke depan (rendah, terang).
		const curtains: Curtain[] = [];
		for (let i = 0; i < layers; i++) {
			const t = layers === 1 ? 0.45 : i / (layers - 1);
			curtains.push({
				baseY: lerp(0.56, 0.8, t),
				rise: lerp(0.5, 0.34, t),
				waves: [
					{ freq: lerp(1.2, 2.2, rng()), phase: rng() * Math.PI * 2, weight: 1 },
					{ freq: lerp(2.6, 4.2, rng()), phase: rng() * Math.PI * 2, weight: 0.45 },
					{ freq: lerp(5.5, 8.5, rng()), phase: rng() * Math.PI * 2, weight: 0.18 }
				],
				color: colorAt(i),
				midColor: colorAt(i + 1),
				topColor: colorAt(i + 2),
				brightness: lerp(0.55, 1, t) * lerp(0.85, 1, rng())
			});
		}
		// Undulasi tepi bawah pada posisi x (pecahan lebar), dalam piksel.
		const waveY = (curtain: Curtain, xFrac: number) => {
			let sum = 0;
			let weights = 0;
			for (const wave of curtain.waves) {
				sum += Math.sin(xFrac * wave.freq * Math.PI * 2 + wave.phase) * wave.weight;
				weights += wave.weight;
			}
			return curtain.baseY * height + (sum / weights) * amplitude * height * 0.055;
		};

		// Gradien vertikal tiap tirai: terang di tepi bawah, memudar ke atas.
		// Softness menggeser titik pudar: lembut = pudar cepat dan menyebar,
		// tegas = warna bertahan lebih tinggi lalu hilang mendadak.
		let defs = '';
		curtains.forEach((curtain, i) => {
			const stops: [number, string, number][] = [
				[0, curtain.color, 0.85 * curtain.brightness],
				[
					lerp(0.35, 0.12, softness),
					curtain.midColor,
					lerp(0.55, 0.4, softness) * curtain.brightness
				],
				[
					lerp(0.75, 0.45, softness),
					curtain.topColor,
					lerp(0.28, 0.12, softness) * curtain.brightness
				],
				[1, curtain.topColor, 0]
			];
			defs += el(
				'linearGradient',
				{ id: `aurora-australis-g${i}`, x1: 0, y1: 1, x2: 0, y2: 0 },
				stops
					.map(([offset, color, opacity]) =>
						el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity })
					)
					.join('')
			);
		});
		out += el('defs', {}, defs);

		curtains.forEach((curtain, i) => {
			// Badan tirai: tepi bawah bergelombang, tepi atas mengikuti
			// gelombang yang sama dengan amplitudo lebih kecil.
			const bottom: [number, number][] = [];
			const top: [number, number][] = [];
			for (let s = 0; s <= SAMPLES; s++) {
				const xFrac = lerp(-0.04, 1.04, s / SAMPLES);
				const x = xFrac * width;
				const y = waveY(curtain, xFrac);
				bottom.push([x, y]);
				top.push([x, y - curtain.rise * height * (0.9 + 0.1 * Math.sin(xFrac * 3 + i))]);
			}
			const path =
				`M${bottom.map(([x, y]) => `${num(x)},${num(y)}`).join(' L')}` +
				` L${top
					.reverse()
					.map(([x, y]) => `${num(x)},${num(y)}`)
					.join(' L')} Z`;
			out += el('path', { d: path, fill: `url(#aurora-australis-g${i})` });

			// Sinar vertikal khas aurora: garis tipis dari tepi bawah ke atas,
			// miring mengikuti kemiringan gelombang. Softness tinggi
			// melembutkannya sampai hampir menyatu dengan badan tirai.
			const rayOpacity = (1 - softness * 0.8) * 0.22 * curtain.brightness;
			const rayWidth = Math.max(1, width * 0.0022 * (1 + softness * 1.6));
			for (let r = 0; r < RAYS; r++) {
				const xFrac = (r + rng()) / RAYS;
				const x = xFrac * width;
				const y = waveY(curtain, xFrac);
				const slope = (waveY(curtain, xFrac + 0.01) - y) / (0.01 * width);
				const rayTop = y - curtain.rise * height * lerp(0.4, 0.85, rng());
				const lean = slope * (y - rayTop) * 0.1;
				out += el('line', {
					x1: x,
					y1: y,
					x2: x + lean,
					y2: rayTop,
					stroke: r % 4 === 0 ? curtain.midColor : curtain.color,
					'stroke-width': rayWidth * lerp(0.6, 1.5, rng()),
					'stroke-linecap': 'round',
					opacity: rayOpacity * lerp(0.25, 1, rng() * rng() + 0.15)
				});
			}

			// Tepi bawah bercahaya: garis tegas saat softness rendah,
			// berubah jadi pendaran lebar dan samar saat softness tinggi.
			const edge = bottom.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');
			out += el('polyline', {
				points: edge,
				fill: 'none',
				stroke: curtain.color,
				'stroke-width': unit * lerp(0.004, 0.02, softness),
				'stroke-linejoin': 'round',
				opacity: lerp(0.75, 0.22, softness) * curtain.brightness
			});
			out += el('polyline', {
				points: edge,
				fill: 'none',
				stroke: curtain.color,
				'stroke-width': Math.max(1, unit * 0.0022),
				'stroke-linejoin': 'round',
				opacity: (1 - softness) * 0.9 * curtain.brightness
			});
		});

		// Horizon es: dua punggungan bergerigi halus, yang depan lebih pekat,
		// dengan garis salju di puncaknya dan pantulan cahaya aurora di es.
		const ridge = (baseFrac: number, jag: number, seedPhase: number) => {
			const points: [number, number][] = [];
			const steps = 42;
			for (let s = 0; s <= steps; s++) {
				const xFrac = s / steps;
				const y =
					baseFrac * height +
					(Math.sin(xFrac * 9 + seedPhase) * 0.6 + Math.sin(xFrac * 23 + seedPhase * 2) * 0.4) *
						jag *
						height;
				points.push([xFrac * width, y]);
			}
			return points;
		};
		const backRidge = ridge(0.845, 0.012, rng() * Math.PI * 2);
		const frontRidge = ridge(0.9, 0.016, rng() * Math.PI * 2);
		const ridgePath = (points: [number, number][]) =>
			`M${points.map(([x, y]) => `${num(x)},${num(y)}`).join(' L')} L${num(width)},${num(height)} L0,${num(height)} Z`;
		out += el('path', { d: ridgePath(backRidge), fill: colorAt(3), opacity: 0.22 });
		out += el('path', { d: ridgePath(frontRidge), fill: colorAt(4), opacity: 0.38 });
		out += el('polyline', {
			points: frontRidge.map(([x, y]) => `${num(x)},${num(y)}`).join(' '),
			fill: 'none',
			stroke: colorAt(0),
			'stroke-width': Math.max(1, unit * 0.0025),
			'stroke-linejoin': 'round',
			opacity: 0.8
		});
		// Pantulan tirai di permukaan es: coretan mendatar pendek berwarna.
		for (let i = 0; i < 26; i++) {
			const y = lerp(0.915, 0.985, rng()) * height;
			const len = width * lerp(0.03, 0.14, rng()) * (1 - (y / height - 0.915));
			const x = rng() * (width - len);
			out += el('line', {
				x1: x,
				y1: y,
				x2: x + len,
				y2: y,
				stroke: colorAt(i),
				'stroke-width': Math.max(1, unit * 0.0022),
				'stroke-linecap': 'round',
				opacity: lerp(0.15, 0.45, rng())
			});
		}
		return out;
	}
};

export default auroraAustralis;
