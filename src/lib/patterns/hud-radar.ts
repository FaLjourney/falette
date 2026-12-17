import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 7, step: 1, default: 4 };
const SPREAD: NumberParamDef = { type: 'number', min: 15, max: 150, step: 5, default: 65 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 3, step: 0.25, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Sci-fi radar HUD: concentric rings, measuring ticks, and a fading sweep. */
const hudRadar: PatternModule = {
	id: 'hud-radar',
	name: 'HUD Radar',
	category: 'retro-digital',
	params: { density: DENSITY, spread: SPREAD, thickness: THICKNESS },
	// Garis lebih tebal di thumbnail supaya cincin dan sapuannya terbaca kecil.
	thumbParams: { density: 3, spread: 80, thickness: 2 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const rings = Number(params.density);
		const spread = (Number(params.spread) * Math.PI) / 180;
		const min = Math.min(width, height);
		const unit = (min / 360) * Number(params.thickness);
		// Seed: centre drift, sweep direction, colour rotation, arc phase, blips.
		const cx = width / 2 + (rng() - 0.5) * min * 0.06;
		const cy = height / 2 + (rng() - 0.5) * min * 0.06;
		const sweepEnd = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		const arcPhase = rng() * Math.PI * 2;
		const radius = min * 0.44;
		const color = (i: number) => colors[(colorOffset + i) % COLORS];
		const polar = (r: number, angle: number): [number, number] => [
			cx + Math.cos(angle) * r,
			cy + Math.sin(angle) * r
		];
		const arcSeg = (r: number, from: number, to: number) => {
			const [x2, y2] = polar(r, to);
			const large = to - from > Math.PI ? 1 : 0;
			return `A${num(r)} ${num(r)} 0 ${large} 1 ${num(x2)} ${num(y2)}`;
		};
		const arc = (r: number, from: number, to: number) => {
			const [x1, y1] = polar(r, from);
			return `M${num(x1)} ${num(y1)} ${arcSeg(r, from, to)}`;
		};

		let out = el('rect', { width, height, fill: background });

		// Crosshair lines running the full canvas through the centre.
		out += el('line', {
			x1: 0,
			y1: cy,
			x2: width,
			y2: cy,
			stroke: color(2),
			'stroke-width': unit * 0.7,
			opacity: 0.35
		});
		out += el('line', {
			x1: cx,
			y1: 0,
			x2: cx,
			y2: height,
			stroke: color(2),
			'stroke-width': unit * 0.7,
			opacity: 0.35
		});

		// Radar sweep: slices fading behind the bright leading edge.
		const slices = 6;
		for (let i = 0; i < slices; i++) {
			const from = sweepEnd - spread + (spread * i) / slices;
			const to = sweepEnd - spread + (spread * (i + 1)) / slices;
			const [x1, y1] = polar(radius, from);
			out += el('path', {
				d: `M${num(cx)} ${num(cy)} L${num(x1)} ${num(y1)} ${arcSeg(radius, from, to)} Z`,
				fill: color(1),
				opacity: lerp(0.05, 0.32, (i + 1) / slices)
			});
		}
		const [edgeX, edgeY] = polar(radius, sweepEnd);
		out += el('line', {
			x1: cx,
			y1: cy,
			x2: edgeX,
			y2: edgeY,
			stroke: color(1),
			'stroke-width': unit * 1.6,
			opacity: 0.95
		});

		// Concentric range rings; the second from outside is dashed.
		for (let i = 0; i < rings; i++) {
			const r = (radius * (i + 1)) / rings;
			const outer = i === rings - 1;
			out += el('circle', {
				cx,
				cy,
				r,
				fill: 'none',
				stroke: color(i % 2),
				'stroke-width': unit * (outer ? 1.6 : 1),
				opacity: outer ? 0.95 : 0.6,
				...(rings > 2 && i === rings - 2
					? { 'stroke-dasharray': `${num(unit * 6)} ${num(unit * 4)}` }
					: {})
			});
		}

		// Measuring ticks around the outer ring, longer at the cardinals.
		for (let i = 0; i < 36; i++) {
			const angle = (i * Math.PI) / 18;
			const long = i % 9 === 0;
			const [x1, y1] = polar(radius, angle);
			const [x2, y2] = polar(radius + min * (long ? 0.035 : 0.018), angle);
			out += el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke: color(3),
				'stroke-width': unit * (long ? 1.4 : 0.9),
				opacity: long ? 0.9 : 0.55
			});
		}

		// Broken outer arc segments, phase set by the seed.
		for (let i = 0; i < 3; i++) {
			const from = arcPhase + (i * Math.PI * 2) / 3;
			out += el('path', {
				d: arc(radius * 1.09, from, from + Math.PI / 3.2),
				fill: 'none',
				stroke: color(4),
				'stroke-width': unit * 1.8,
				opacity: 0.8
			});
		}

		// Blips at seeded positions, cycling every palette colour.
		const blips = 6;
		for (let i = 0; i < blips; i++) {
			const angle = rng() * Math.PI * 2;
			const dist = radius * (0.18 + 0.72 * Math.sqrt(rng()));
			const [x, y] = polar(dist, angle);
			const dot = unit * (1.6 + rng() * 1.6);
			out += el('circle', { cx: x, cy: y, r: dot, fill: color(i), opacity: 0.95 });
			if (i % 2 === 0) {
				out += el('circle', {
					cx: x,
					cy: y,
					r: dot * 2.4,
					fill: 'none',
					stroke: color(i),
					'stroke-width': unit * 0.8,
					opacity: 0.6
				});
			}
		}

		// Centre reticle.
		out += el('circle', {
			cx,
			cy,
			r: unit * 4,
			fill: 'none',
			stroke: color(1),
			'stroke-width': unit,
			opacity: 0.9
		});
		out += el('circle', { cx, cy, r: unit * 1.6, fill: color(1) });

		// Corner brackets framing the interface.
		const inset = min * 0.055;
		const arm = min * 0.075;
		const corners: [number, number, number, number][] = [
			[inset, inset, 1, 1],
			[width - inset, inset, -1, 1],
			[inset, height - inset, 1, -1],
			[width - inset, height - inset, -1, -1]
		];
		for (const [x, y, sx, sy] of corners) {
			out += el('path', {
				d: `M${num(x + sx * arm)} ${num(y)} L${num(x)} ${num(y)} L${num(x)} ${num(y + sy * arm)}`,
				fill: 'none',
				stroke: color(2),
				'stroke-width': unit * 1.4,
				opacity: 0.75
			});
		}
		return out;
	}
};

export default hudRadar;
