import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 12, step: 1, default: 8 };
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const MOTIFS = 10;

interface Motif {
	radius: number;
	angle: number;
	scale: number;
	kind: number;
	color: number;
}

/** A random wedge of shapes mirrored around the centre into radial symmetry. */
const kaleidoscope: PatternModule = {
	id: 'kaleidoscope',
	name: 'Kaleidoscope',
	category: 'math',
	params: { density: DENSITY, size: SIZE, curve: CURVE },
	// Segmen lebih sedikit dan bentuk lebih besar supaya simetrinya terbaca kecil.
	thumbParams: { density: 6, size: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const segments = Math.round(Number(params.density));
		const size = Number(params.size);
		const curve = Number(params.curve);
		const cx = width / 2;
		const cy = height / 2;
		const maxR = Math.hypot(cx, cy);
		const half = Math.PI / segments;

		// Seed: overall rotation, then the random wedge that gets mirrored.
		const rotation = rng() * Math.PI * 2;
		const kindOffset = Math.floor(rng() * 3);
		const colorOffset = Math.floor(rng() * COLORS);
		const motifs: Motif[] = [];
		for (let i = 0; i < MOTIFS; i++) {
			motifs.push({
				// Stratified radii so motifs spread from centre to corners.
				radius: maxR * (0.14 + 0.82 * ((i + rng() * 0.7) / MOTIFS)),
				angle: (rng() * 2 - 1) * half * 0.72,
				scale: 0.7 + rng() * 0.6,
				kind: (i + kindOffset) % 3,
				color: (i + colorOffset) % COLORS
			});
		}

		let out = el('rect', { width, height, fill: background });
		for (let segment = 0; segment < segments; segment++) {
			for (const mirror of [1, -1]) {
				const base = rotation + (segment * Math.PI * 2) / segments;
				// Polar point inside this mirrored copy of the wedge.
				const point = (r: number, angle: number): [number, number] => {
					const a = base + mirror * angle;
					return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
				};
				const at = (r: number, angle: number) => {
					const [x, y] = point(r, angle);
					return `${num(x)} ${num(y)}`;
				};
				for (const motif of motifs) {
					const r = motif.radius;
					const angle = motif.angle;
					const length = maxR * 0.085 * size * motif.scale;
					// Keep the shape inside its wedge so mirror lines stay clean.
					const widthHalf = Math.min(length * 0.75, r * Math.sin(half) * 0.95);
					const span = widthHalf / r;
					const fill = colors[motif.color];
					let d: string;
					if (motif.kind === 0) {
						// Petal: inner tip to outer tip, sides bowed by curve.
						const bow = span * (0.35 + curve * 1.1);
						d =
							`M${at(r - length, angle)} ` +
							`Q${at(r, angle + bow)} ${at(r + length, angle)} ` +
							`Q${at(r, angle - bow)} ${at(r - length, angle)} Z`;
					} else if (motif.kind === 1) {
						// Diamond whose edges bow outward as curve grows.
						const grow = 1 + curve * 0.45;
						const mid = (mr: number, ma: number) =>
							at(r + (mr - r) * grow, angle + (ma - angle) * grow);
						d =
							`M${at(r - length, angle)} ` +
							`Q${mid(r - length / 2, angle + span / 2)} ${at(r, angle + span)} ` +
							`Q${mid(r + length / 2, angle + span / 2)} ${at(r + length, angle)} ` +
							`Q${mid(r + length / 2, angle - span / 2)} ${at(r, angle - span)} ` +
							`Q${mid(r - length / 2, angle - span / 2)} ${at(r - length, angle)} Z`;
					} else {
						// Curved band across the wedge, bowed radially by curve.
						const thick = length * 0.42;
						const bow = thick * curve * 1.6;
						d =
							`M${at(r + thick, angle - span)} ` +
							`Q${at(r + thick + bow, angle)} ${at(r + thick, angle + span)} ` +
							`L${at(r - thick, angle + span)} ` +
							`Q${at(r - thick + bow, angle)} ${at(r - thick, angle - span)} Z`;
					}
					out += el('path', { d, fill });
				}
			}
		}
		out += el('circle', { cx, cy, r: Math.max(1, maxR * 0.04 * size), fill: colors[colorOffset] });
		return out;
	}
};

export default kaleidoscope;
