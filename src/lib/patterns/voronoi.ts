import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 10, step: 1, default: 5 };
const DRIFT: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0, max: 0.5, step: 0.05, default: 0.08 };

const COLORS = 5;
type Pt = [number, number];

/** Field divided into irregular nearest-point cells, like river stones (catalog #19). */
const voronoi: PatternModule = {
	id: 'voronoi',
	name: 'Voronoi',
	category: 'organic',
	params: { density: DENSITY, drift: DRIFT, thickness: THICKNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Number(params.density);
		const drift = Number(params.drift);
		const step = width / cols;
		const rows = Math.max(2, Math.round(height / step));
		const stepY = height / rows;
		// Seed: one site per grid cell, wandered by drift; colour offset.
		const colorOffset = Math.floor(rng() * COLORS);
		const sites: Pt[] = [];
		for (let row = 0; row < rows; row++)
			for (let col = 0; col < cols; col++)
				sites.push([
					(col + 0.5 + (2 * rng() - 1) * drift * 0.45) * step,
					(row + 0.5 + (2 * rng() - 1) * drift * 0.45) * stepY
				]);
		const clip = (poly: Pt[], site: Pt, other: Pt): Pt[] => {
			// Keep the half-plane closer to `site` than to `other`.
			const mx = (site[0] + other[0]) / 2;
			const my = (site[1] + other[1]) / 2;
			const dx = other[0] - site[0];
			const dy = other[1] - site[1];
			const side = (p: Pt) => (p[0] - mx) * dx + (p[1] - my) * dy;
			const out: Pt[] = [];
			for (let i = 0; i < poly.length; i++) {
				const a = poly[i];
				const b = poly[(i + 1) % poly.length];
				const sa = side(a);
				const sb = side(b);
				if (sa <= 0) out.push(a);
				if (sa < 0 !== sb < 0) {
					const t = sa / (sa - sb);
					out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
				}
			}
			return out;
		};
		let out = el('rect', { width, height, fill: background });
		const gap = Math.min(width, height) * Number(params.thickness) * 0.04;
		sites.forEach((site, i) => {
			let poly: Pt[] = [
				[0, 0],
				[width, 0],
				[width, height],
				[0, height]
			];
			for (const other of sites) {
				if (other === site) continue;
				poly = clip(poly, site, other);
				if (!poly.length) break;
			}
			if (poly.length < 3) return;
			// Shrink toward the site so the background shows as grout lines.
			const shrunk = poly.map(([x, y]) => {
				const d = Math.hypot(x - site[0], y - site[1]) || 1;
				const t = Math.max(0, d - gap) / d;
				return [site[0] + (x - site[0]) * t, site[1] + (y - site[1]) * t] as Pt;
			});
			out += el('polygon', {
				points: shrunk.map(([x, y]) => `${num(x)},${num(y)}`).join(' '),
				fill: colors[(i + colorOffset) % COLORS]
			});
		});
		return out;
	}
};

export default voronoi;
