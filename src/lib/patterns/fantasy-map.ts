import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const SIZE: NumberParamDef = { type: 'number', min: 0.35, max: 0.75, step: 0.05, default: 0.55 };
const FREQUENCY: NumberParamDef = { type: 'number', min: 2, max: 9, step: 1, default: 5 };

const COLORS = 5;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Harmonic {
	k: number;
	amp: number;
	phase: number;
}

/**
 * Radius factor of a noisy coastline: one broad lobe plus seeded harmonics,
 * normalised so the shore stays within roughly ±25% of the base ellipse.
 * Only the first `terms` harmonics sound, so raising the frequency adds
 * smaller wiggles without reshaping the whole island.
 */
function coastFactor(harmonics: Harmonic[], terms: number, lobeDir: number, lobeAmp: number) {
	const used = harmonics.slice(0, terms);
	const norm = used.reduce((sum, h) => sum + h.amp, 0) || 1;
	return (theta: number) => {
		let wave = 0;
		for (const h of used) wave += h.amp * Math.sin(h.k * theta + h.phase);
		return 1 + lobeAmp * Math.cos(theta - lobeDir) + 0.17 * (wave / norm);
	};
}

/** Closed smooth path around an ellipse whose radius follows the coastline. */
function coastPath(
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	coast: (theta: number) => number,
	points: number
): string {
	const pts: [number, number][] = [];
	for (let i = 0; i < points; i++) {
		const theta = (i / points) * TAU;
		const r = coast(theta);
		pts.push([cx + Math.cos(theta) * rx * r, cy + Math.sin(theta) * ry * r]);
	}
	// Quadratic curves through segment midpoints keep the shore smooth.
	const mid = (a: [number, number], b: [number, number]) =>
		`${num((a[0] + b[0]) / 2)} ${num((a[1] + b[1]) / 2)}`;
	let d = `M${mid(pts[points - 1], pts[0])}`;
	for (let i = 0; i < points; i++) {
		const p = pts[i];
		d += ` Q${num(p[0])} ${num(p[1])} ${mid(p, pts[(i + 1) % points])}`;
	}
	return `${d} Z`;
}

/** A noise-coast island with contour bands, islets, peaks and a dashed route, like a fantasy map. */
const fantasyMap: PatternModule = {
	id: 'fantasy-map',
	name: 'Fantasy Map',
	category: 'landscape',
	params: { layers: LAYERS, size: SIZE, frequency: FREQUENCY },
	// Pulau lebih besar di thumbnail supaya garis pantainya terbaca.
	thumbParams: { layers: 5, size: 0.72, frequency: 6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const size = Number(params.size);
		const frequency = Number(params.frequency);
		const unit = Math.min(width, height);

		// Seed: island position and shape, islets, ridge, route and compass corner.
		// Every draw happens up front in a fixed count, so changing a parameter
		// never reshuffles the rest of the map.
		const cx = width * (0.5 + (rng() - 0.5) * 0.05);
		const cy = height * (0.5 + (rng() - 0.5) * 0.05);
		const lobeDir = rng() * TAU;
		const lobeAmp = 0.05 + rng() * 0.05;
		const harmonics: Harmonic[] = Array.from({ length: 9 }, (_, i) => ({
			k: i + 2,
			amp: (0.45 + rng() * 0.55) / Math.pow(i + 2, 0.75),
			phase: rng() * TAU
		}));
		const drifts = Array.from({ length: 7 }, () => [(rng() - 0.5) * 0.09, (rng() - 0.5) * 0.09]);
		const islets = Array.from({ length: 3 }, (_, i) => ({
			angle: i * 2.1 + rng() * 1.4,
			dist: 1.22 + rng() * 0.28,
			radius: unit * (0.028 + rng() * 0.024),
			squash: 0.72 + rng() * 0.4,
			harmonics: Array.from({ length: 4 }, (_, j) => ({
				k: j + 2,
				amp: (0.4 + rng() * 0.6) / Math.pow(j + 2, 0.75),
				phase: rng() * TAU
			})),
			lobeDir: rng() * TAU
		}));
		const ridgeAngle = rng() * TAU;
		const peaks = Array.from({ length: 6 }, (_, i) => ({
			along: -0.5 + (i / 5) * 1 + (rng() - 0.5) * 0.12,
			across: (rng() - 0.5) * 0.34,
			scale: 0.75 + rng() * 0.6
		}));
		const routeAngle = rng() * TAU;
		const routeBend = (rng() - 0.5) * 0.5;
		const compassCorner = Math.floor(rng() * 4);

		// The island leans toward the canvas shape without copying its aspect,
		// so it fills portrait and landscape alike.
		const rx = unit * 0.5 * size * Math.pow(width / unit, 0.75);
		const ry = unit * 0.5 * size * Math.pow(height / unit, 0.75);
		const coast = coastFactor(harmonics, frequency, lobeDir, lobeAmp);
		const ink = colors[4];
		const line = Math.max(1, unit * 0.0035);

		let out = el('rect', { width, height, fill: background });

		// Coastline echoes in the water, like depth rings on a chart.
		const echoes = Math.ceil(layers / 2);
		for (let i = echoes - 1; i >= 0; i--) {
			const scale = 1 + (i + 1) * 0.055;
			out += el('path', {
				d: coastPath(cx, cy, rx * scale, ry * scale, coast, 96),
				fill: 'none',
				stroke: colors[(i + 1) % COLORS],
				'stroke-width': line,
				opacity: 0.55 - i * 0.11
			});
		}

		// Small islets scattered off the main shore, each with its own echo.
		islets.forEach((islet, i) => {
			const margin = islet.radius * 1.5 + unit * 0.02;
			const ix = clamp(cx + Math.cos(islet.angle) * rx * islet.dist, margin, width - margin);
			const iy = clamp(cy + Math.sin(islet.angle) * ry * islet.dist, margin, height - margin);
			const isletCoast = coastFactor(islet.harmonics, 4, islet.lobeDir, 0.08);
			out += el('path', {
				d: coastPath(
					ix,
					iy,
					islet.radius * 1.45,
					islet.radius * islet.squash * 1.45,
					isletCoast,
					48
				),
				fill: 'none',
				stroke: colors[(i + 3) % COLORS],
				'stroke-width': line,
				opacity: 0.5
			});
			out += el('path', {
				d: coastPath(ix, iy, islet.radius, islet.radius * islet.squash, isletCoast, 48),
				fill: colors[(i + 2) % COLORS],
				stroke: ink,
				'stroke-width': line
			});
		});

		// Nested contour bands of the island, drifting slightly as they rise.
		for (let i = 0; i < layers; i++) {
			const t = i / layers;
			const scale = 1 - t * 0.68;
			out += el('path', {
				d: coastPath(
					cx + drifts[i][0] * rx * t,
					cy + drifts[i][1] * ry * t,
					rx * scale,
					ry * scale,
					coast,
					96
				),
				fill: colors[i % COLORS],
				stroke: i === 0 ? ink : background,
				'stroke-width': line
			});
		}

		// Mountain chevrons along a seeded ridge.
		const cosR = Math.cos(ridgeAngle);
		const sinR = Math.sin(ridgeAngle);
		let peakD = '';
		for (const peak of peaks) {
			const px = cx + (peak.along * cosR - peak.across * sinR) * rx * 0.58;
			const py = cy + (peak.along * sinR + peak.across * cosR) * ry * 0.58;
			const s = unit * 0.017 * peak.scale;
			peakD += `M${num(px - s)} ${num(py + s * 0.7)} L${num(px)} ${num(py - s)} L${num(px + s)} ${num(py + s * 0.7)} `;
		}
		out += el('path', {
			d: peakD,
			fill: 'none',
			stroke: ink,
			'stroke-width': Math.max(1.25, unit * 0.0045),
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round'
		});

		// Dashed route across the island, from a marked start to an X.
		const start: [number, number] = [
			cx + Math.cos(routeAngle) * rx * 0.6,
			cy + Math.sin(routeAngle) * ry * 0.6
		];
		const endAngle = routeAngle + Math.PI + routeBend;
		const end: [number, number] = [
			cx + Math.cos(endAngle) * rx * 0.55,
			cy + Math.sin(endAngle) * ry * 0.55
		];
		const bendX = cx + Math.cos(routeAngle + Math.PI / 2) * rx * routeBend;
		const bendY = cy + Math.sin(routeAngle + Math.PI / 2) * ry * routeBend;
		out += el('path', {
			d: `M${num(start[0])} ${num(start[1])} Q${num(bendX)} ${num(bendY)} ${num(end[0])} ${num(end[1])}`,
			fill: 'none',
			stroke: ink,
			'stroke-width': Math.max(1.25, unit * 0.0045),
			'stroke-linecap': 'round',
			'stroke-dasharray': `${num(unit * 0.016)} ${num(unit * 0.013)}`
		});
		out += el('circle', {
			cx: start[0],
			cy: start[1],
			r: Math.max(2, unit * 0.008),
			fill: ink,
			stroke: background,
			'stroke-width': line
		});
		const x = unit * 0.013;
		out += el('path', {
			d:
				`M${num(end[0] - x)} ${num(end[1] - x)} L${num(end[0] + x)} ${num(end[1] + x)} ` +
				`M${num(end[0] + x)} ${num(end[1] - x)} L${num(end[0] - x)} ${num(end[1] + x)}`,
			fill: 'none',
			stroke: ink,
			'stroke-width': Math.max(1.5, unit * 0.005),
			'stroke-linecap': 'round'
		});

		// Compass star in a seeded corner.
		const inset = unit * 0.085;
		const compassX = compassCorner % 2 === 0 ? inset : width - inset;
		const compassY = compassCorner < 2 ? inset : height - inset;
		const starR = unit * 0.034;
		let star = '';
		for (let i = 0; i < 8; i++) {
			const angle = (i / 8) * TAU - Math.PI / 2;
			const r = i % 2 === 0 ? starR : starR * 0.3;
			star += `${i === 0 ? 'M' : 'L'}${num(compassX + Math.cos(angle) * r)} ${num(compassY + Math.sin(angle) * r)} `;
		}
		out += el('circle', {
			cx: compassX,
			cy: compassY,
			r: starR * 1.35,
			fill: 'none',
			stroke: ink,
			'stroke-width': line,
			opacity: 0.6
		});
		out += el('path', { d: `${star}Z`, fill: ink });

		return out;
	}
};

export default fantasyMap;
