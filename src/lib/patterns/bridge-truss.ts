import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 16, step: 1, default: 9 };
const HEIGHT: NumberParamDef = { type: 'number', min: 0.18, max: 0.52, step: 0.02, default: 0.34 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 2, step: 0.1, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Warren truss bridge: repeating steel triangles over a river, deck on piers. */
const bridgeTruss: PatternModule = {
	id: 'bridge-truss',
	name: 'Bridge Truss',
	category: 'geometry',
	params: { density: DENSITY, height: HEIGHT, thickness: THICKNESS },
	// Panel lebih sedikit dan balok lebih tebal supaya segitiganya terbaca kecil.
	thumbParams: { density: 6, height: 0.42, thickness: 1.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const panels = Math.round(Number(params.density));
		const unit = Math.min(width, height);
		const beam = unit * 0.011 * Number(params.thickness);
		const deckY = height * 0.6;
		const riverY = height * 0.8;
		const trussH = unit * Number(params.height);
		const panelW = width / panels;
		// Seed: palette rotation, sun position, and the river's ripple layout.
		const offset = Math.floor(rng() * COLORS);
		const c = (i: number) => colors[(i + offset) % COLORS];
		const sunX = width * lerp(0.14, 0.86, rng());
		const sunY = height * lerp(0.1, 0.2, rng());

		const line = (
			x1: number,
			y1: number,
			x2: number,
			y2: number,
			stroke: string,
			w: number,
			opacity = 1
		) =>
			el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke,
				'stroke-width': w,
				'stroke-linecap': 'round',
				'stroke-opacity': opacity
			});
		// Top joints sit at panel centres (Warren), rising slightly to mid-span
		// so the top chord reads as a shallow polygonal arch.
		const topX = (i: number) => (i + 0.5) * panelW;
		const topY = (i: number) => {
			const t = panels === 1 ? 0.5 : i / (panels - 1);
			return deckY - trussH * (0.8 + 0.2 * (1 - (2 * t - 1) ** 2));
		};

		let out = el('rect', { width, height, fill: background });
		// Sun and a few flat cloud bars behind the truss.
		out += el('circle', { cx: sunX, cy: sunY, r: unit * 0.055, fill: c(4) });
		for (let i = 0; i < 3; i++) {
			const cy = height * lerp(0.08, 0.3, rng());
			const cx = width * rng();
			const len = unit * lerp(0.14, 0.3, rng());
			out += line(cx - len / 2, cy, cx + len / 2, cy, c(4), beam * 1.6, 0.35);
		}
		// River, then the banks the bridge lands on at both edges.
		out += el('rect', { x: 0, y: riverY, width, height: height - riverY, fill: c(3) });
		const bankW = width * 0.13;
		out += el('polygon', {
			points: `0,${deckY} ${bankW},${riverY} 0,${riverY}`,
			fill: c(4),
			'fill-opacity': 0.55
		});
		out += el('polygon', {
			points: `${width},${deckY} ${width - bankW},${riverY} ${width},${riverY}`,
			fill: c(4),
			'fill-opacity': 0.55
		});
		// Ripples: seeded short dashes scattered on the water.
		const ripples = clamp(Math.round((width / unit) * 16), 12, 36);
		for (let i = 0; i < ripples; i++) {
			const rx = width * rng();
			const ry = lerp(riverY + (height - riverY) * 0.12, height * 0.97, rng());
			const len = unit * lerp(0.03, 0.1, rng());
			out += line(rx - len / 2, ry, rx + len / 2, ry, c(4), beam * 0.55, 0.5);
		}

		// Piers snapped to bottom joints near the third points, standing in
		// the river with a cross beam under the deck and a footing below.
		const pierJoints = [
			...new Set([
				clamp(Math.round(panels / 3), 1, panels - 1),
				clamp(Math.round((2 * panels) / 3), 1, panels - 1)
			])
		];
		for (const j of pierJoints) {
			const px = j * panelW;
			const pw = Math.max(beam * 2.6, panelW * 0.16);
			out += el('polygon', {
				points:
					`${px - pw * 0.42},${deckY} ${px + pw * 0.42},${deckY} ` +
					`${px + pw * 0.62},${height * 0.94} ${px - pw * 0.62},${height * 0.94}`,
				fill: c(2)
			});
			out += el('rect', {
				x: px - pw * 0.95,
				y: deckY + beam * 1.1,
				width: pw * 1.9,
				height: beam * 1.1,
				fill: c(2)
			});
			out += el('rect', {
				x: px - pw * 0.85,
				y: height * 0.94,
				width: pw * 1.7,
				height: beam * 1.2,
				fill: c(2),
				'fill-opacity': 0.75
			});
			// Faint reflection dashes under each pier.
			for (let i = 0; i < 3; i++) {
				const ry = lerp(riverY, height, 0.25 + i * 0.22);
				const len = pw * (1.1 + i * 0.45);
				out += line(px - len / 2, ry, px + len / 2, ry, c(2), beam * 0.5, 0.35);
			}
		}

		// Deck slab with a dashed centre line.
		const deckT = beam * 1.7;
		out += el('rect', { x: 0, y: deckY, width, height: deckT, fill: c(2) });
		out += el('line', {
			x1: 0,
			y1: deckY + deckT / 2,
			x2: width,
			y2: deckY + deckT / 2,
			stroke: background,
			'stroke-width': beam * 0.45,
			'stroke-dasharray': `${unit * 0.035} ${unit * 0.028}`,
			'stroke-opacity': 0.8
		});

		// Diagonals and hangers first, chords over them, gusset joints last.
		for (let i = 0; i < panels; i++) {
			out += line(i * panelW, deckY, topX(i), topY(i), c(1), beam);
			out += line(topX(i), topY(i), (i + 1) * panelW, deckY, c(1), beam);
			// Vertical hanger cable from the top joint down to the deck.
			out += line(topX(i), topY(i), topX(i), deckY, c(1), beam * 0.55, 0.85);
		}
		for (let i = 0; i < panels - 1; i++) {
			out += line(topX(i), topY(i), topX(i + 1), topY(i + 1), c(0), beam * 1.5);
		}
		out += line(0, deckY - beam * 0.8, width, deckY - beam * 0.8, c(0), beam * 1.5);
		for (let i = 0; i < panels; i++) {
			out += el('circle', { cx: topX(i), cy: topY(i), r: beam * 0.95, fill: c(0) });
		}
		for (let i = 0; i <= panels; i++) {
			out += el('circle', {
				cx: i * panelW,
				cy: deckY - beam * 0.8,
				r: beam * 0.95,
				fill: c(0)
			});
		}
		return out;
	}
};

export default bridgeTruss;
