import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 14, max: 40, step: 1, default: 24 };
const ANGLE: NumberParamDef = { type: 'number', min: -60, max: 60, step: 5, default: -35 };
const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 4, step: 1, default: 3 };

const COLORS = 5;
/** Ambang kegelapan tiap lapisan: lapisan berikutnya hanya mengarsir zona yang lebih gelap. */
const THRESHOLDS = [0, 0.3, 0.55, 0.75];
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Arsiran garis menyilang yang menebal ke tengah, seperti bayangan sketsa pena. */
const crosshatch: PatternModule = {
	id: 'crosshatch',
	name: 'Crosshatch',
	category: 'lines-flow',
	params: { density: DENSITY, angle: ANGLE, layers: LAYERS },
	// Garis lebih renggang di thumbnail supaya silangnya terbaca, bukan blok abu-abu.
	thumbParams: { density: 14 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const angle = Number(params.angle);
		const layers = Number(params.layers);
		const minDim = Math.min(width, height);
		const spacing = minDim / density;
		const stepLen = spacing * 0.8;
		const strokeWidth = Math.max(0.7, minDim * 0.0028);
		// Seed: letak dan ukuran massa bayangan, cuping kedua, arah pendalaman,
		// goyangan tepinya, dan fase garis tiap lapisan.
		const cx = width * lerp(0.38, 0.62, rng());
		const cy = height * lerp(0.36, 0.6, rng());
		const radius = minDim * lerp(0.42, 0.55, rng());
		const stretch = lerp(1.05, 1.35, rng());
		const rx = radius * (width >= height ? stretch : 0.95);
		const ry = radius * (width >= height ? 0.95 : stretch);
		const lobeAngle = rng() * Math.PI * 2;
		const lobeCx = cx + Math.cos(lobeAngle) * radius * 0.58;
		const lobeCy = cy + Math.sin(lobeAngle) * radius * 0.58;
		const tiltAngle = rng() * Math.PI * 2;
		const tiltX = Math.cos(tiltAngle);
		const tiltY = Math.sin(tiltAngle);
		const phase1 = rng() * Math.PI * 2;
		const phase2 = rng() * Math.PI * 2;
		const shifts = [rng() * spacing, rng() * spacing, rng() * spacing, rng() * spacing];
		// Medan kegelapan: 0 di tepi massa bayangan, mendekati 1 di tengahnya.
		const darkness = (x: number, y: number) => {
			const dx = (x - cx) / rx;
			const dy = (y - cy) / ry;
			const lx = (x - lobeCx) / (rx * 0.66);
			const ly = (y - lobeCy) / (ry * 0.66);
			const main = 1 - (dx * dx + dy * dy);
			const lobe = 0.82 * (1 - (lx * lx + ly * ly));
			const tilt = (0.22 * ((x - cx) * tiltX + (y - cy) * tiltY)) / radius;
			const edge =
				0.05 * Math.sin(3 * Math.atan2(y - cy, x - cx) + phase1) +
				0.03 * Math.sin(5 * Math.atan2(y - cy, x - cx) + phase2);
			return Math.max(main, lobe) + tilt + edge;
		};
		// Arah tiap lapisan: dasar, tegak lurusnya, lalu dua diagonal di antaranya.
		const directions = [angle, angle + 90, angle + 45, angle - 45];
		const corners: [number, number][] = [
			[0, 0],
			[width, 0],
			[0, height],
			[width, height]
		];
		// Segmen digabung per lapisan dan pita warna, jadi elemennya sedikit.
		const paths: string[][] = Array.from({ length: layers * COLORS }, () => []);
		for (let layer = 0; layer < layers; layer++) {
			const theta = (directions[layer] * Math.PI) / 180;
			const dirX = Math.cos(theta);
			const dirY = Math.sin(theta);
			const normX = -dirY;
			const normY = dirX;
			const offsets = corners.map(([x, y]) => x * normX + y * normY);
			const alongs = corners.map(([x, y]) => x * dirX + y * dirY);
			const minOffset = Math.min(...offsets);
			const maxOffset = Math.max(...offsets);
			const minAlong = Math.min(...alongs);
			const maxAlong = Math.max(...alongs);
			const first = Math.ceil((minOffset - shifts[layer]) / spacing) * spacing + shifts[layer];
			for (let offset = first; offset <= maxOffset; offset += spacing) {
				// Seed per garis: goyangan tangan dan ujung yang tidak rata.
				const wobblePhase = rng() * Math.PI * 2;
				const threshold = THRESHOLDS[layer] + (rng() - 0.5) * 0.06;
				const pointAt = (t: number): [number, number] => {
					const wobble = spacing * 0.06 * Math.sin(t / (spacing * 2.4) + wobblePhase);
					return [normX * (offset + wobble) + dirX * t, normY * (offset + wobble) + dirY * t];
				};
				let runBand = -1;
				let runPoints: string[] = [];
				const flush = () => {
					if (runBand >= 0 && runPoints.length > 1)
						paths[layer * COLORS + runBand].push(`M${runPoints.join(' L')}`);
					runBand = -1;
					runPoints = [];
				};
				for (let t = minAlong; t < maxAlong; t += stepLen) {
					const [x1, y1] = pointAt(t);
					const [x2, y2] = pointAt(t + stepLen);
					const midX = (x1 + x2) / 2;
					const midY = (y1 + y2) / 2;
					const value =
						midX < -spacing || midX > width + spacing || midY < -spacing || midY > height + spacing
							? -1
							: darkness(midX, midY);
					if (value <= threshold) {
						flush();
						continue;
					}
					// Warna mengikuti pita kegelapan, dari tepi ke tengah massa.
					const band = Math.min(COLORS - 1, Math.max(0, Math.floor(value * COLORS)));
					if (band !== runBand) {
						flush();
						runBand = band;
						runPoints = [`${num(x1)} ${num(y1)}`];
					}
					runPoints.push(`${num(x2)} ${num(y2)}`);
				}
				flush();
			}
		}
		let out = el('rect', { width, height, fill: background });
		for (let layer = 0; layer < layers; layer++) {
			for (let band = 0; band < COLORS; band++) {
				const segments = paths[layer * COLORS + band];
				if (segments.length === 0) continue;
				out += el('path', {
					d: segments.join(' '),
					fill: 'none',
					stroke: colors[band],
					'stroke-width': strokeWidth * (1 - layer * 0.07),
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
			}
		}
		return out;
	}
};

export default crosshatch;
