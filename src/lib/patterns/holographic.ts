import { polygonEl, type Point } from '../engine/geometry';
import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 1, max: 6, step: 1, default: 3 };
const ANGLE: NumberParamDef = { type: 'number', min: -45, max: 45, step: 5, default: 20 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Pita bersarang per warna: yang terluar paling tipis opacity-nya, inti
// paling pekat, jadi tepinya memudar tanpa gradient maupun filter.
const LEVELS = 9;

/** Tilted rainbow bands layered in opacity, like a holographic sticker. */
const holographic: PatternModule = {
	id: 'holographic',
	name: 'Holographic',
	category: 'gradient',
	params: { layers: LAYERS, angle: ANGLE, softness: SOFTNESS },
	// Siklus warna lebih sedikit di thumbnail supaya pitanya terbaca.
	thumbParams: { layers: 2, angle: 25, softness: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const softness = Number(params.softness);
		// Seed: tilt jitter, band phase, colour rotation, and sheen position.
		const theta = ((Number(params.angle) + rng() * 16 - 8) * Math.PI) / 180;
		const phase = rng();
		const colorOffset = Math.floor(rng() * COLORS);
		const sheenAt = 0.25 + rng() * 0.5;
		// Bands run along d; their centres step along the normal n.
		const d = { x: Math.cos(theta), y: Math.sin(theta) };
		const n = { x: -Math.sin(theta), y: Math.cos(theta) };
		const cx = width / 2;
		const cy = height / 2;
		const halfRange = (Math.abs(width * n.x) + Math.abs(height * n.y)) / 2;
		const halfLength = (Math.abs(width * d.x) + Math.abs(height * d.y)) / 2 + 2;
		const bandCount = layers * COLORS;
		const spacing = (2 * halfRange) / bandCount;
		// Softness widens each band past its neighbours so colours melt
		// into one another; at zero the bands stay near-discrete stripes.
		const bandWidth = spacing * (1.15 + 1.85 * softness);

		const strip = (s: number, w: number, fill: string, opacity: number) => {
			// The band overshoots the canvas; polygonEl cuts it exactly at the edges.
			const points: Point[] = (
				[
					[s - w / 2, -halfLength],
					[s - w / 2, halfLength],
					[s + w / 2, halfLength],
					[s + w / 2, -halfLength]
				] as [number, number][]
			).map(([along, across]): Point => [
				cx + n.x * along + d.x * across,
				cy + n.y * along + d.y * across
			]);
			return polygonEl(points, width, height, { fill, opacity: Number(opacity.toFixed(3)) });
		};

		let out = el('rect', { width, height, fill: background });
		// Level-major order keeps the blend symmetric: every band's wide
		// feather lands before any band's saturated core.
		for (let level = 0; level < LEVELS; level++) {
			const t = level / (LEVELS - 1);
			const w = bandWidth * (1 - 0.88 * t);
			const opacity = (0.06 + 0.2 * t) * (1 - 0.25 * softness);
			for (let i = -1; i <= bandCount; i++) {
				const s = -halfRange + (i + phase) * spacing;
				const color = colors[(((i + colorOffset) % COLORS) + COLORS) % COLORS];
				out += strip(s, w, color, opacity);
			}
		}
		// One broad sheen of the background colour, nested like the bands,
		// so the foil catches light along a single diagonal.
		const sheenS = (sheenAt * 2 - 1) * halfRange * 0.7;
		const sheenWidth = Math.min(width, height) * 0.5;
		for (let k = 0; k < 3; k++) {
			out += strip(sheenS, sheenWidth * (1 - 0.32 * k), background, 0.05 + 0.03 * k);
		}
		out += strip(sheenS, sheenWidth * 0.1, background, 0.1);
		return out;
	}
};

export default holographic;
