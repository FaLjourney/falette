import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 9, step: 1, default: 6 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.8, max: 2.2, step: 0.1, default: 1.4 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.01,
	max: 0.1,
	step: 0.01,
	default: 0.04
};

const COLORS = 5;

/** Coloured diamonds crossed by thin diagonal lines, like argyle socks. */
const argyle: PatternModule = {
	id: 'argyle',
	name: 'Argyle',
	category: 'tiles-textiles',
	params: { density: DENSITY, stretch: STRETCH, thickness: THICKNESS },
	// Belah ketupat besar di thumbnail supaya garis silangnya terbaca.
	thumbParams: { density: 4, thickness: 0.05 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const stretch = Number(params.stretch);
		const thickness = Number(params.thickness);
		// Half-width and half-height of one diamond; rows step by b and
		// alternate rows shift by a, so the diamonds tile edge to edge.
		const a = width / (2 * density);
		const b = a * stretch;
		// Seed: colour order and where the tiling is cropped by the canvas.
		const order = [...colors];
		for (let i = order.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		const ox = rng() * 2 * a;
		const oy = rng() * b;
		const rows = Math.ceil(height / b) + 1;
		let out = el('rect', { width, height, fill: background });
		for (let row = -1; row <= rows; row++) {
			const cy = oy + row * b;
			const shift = row % 2 === 0 ? 0 : a;
			for (let col = -1; col <= density; col++) {
				const cx = ox + shift + col * 2 * a;
				// Diagonal colour bands: neighbours never share a colour.
				const color = order[(col + 2 * row + 2 * COLORS) % COLORS];
				const points =
					`${num(cx)},${num(cy - b)} ${num(cx + a)},${num(cy)} ` +
					`${num(cx)},${num(cy + b)} ${num(cx - a)},${num(cy)}`;
				out += el('polygon', { points, fill: color });
			}
		}
		// Overcheck lines run parallel to the diamond edges through their
		// centres, crossing in an X on every diamond. Both families share
		// intercepts spaced b apart; drawing past the edges lets the
		// viewport clip them.
		const m = stretch;
		const lineWidth = Math.max(0.6, 2 * a * thickness);
		const families = [
			{ slope: m, base: oy - m * ox },
			{ slope: -m, base: oy + m * ox }
		];
		for (const { slope, base } of families) {
			const lo = Math.floor((Math.min(0, -slope * width) - base) / b) - 1;
			const hi = Math.ceil((Math.max(height, height - slope * width) - base) / b) + 1;
			for (let k = lo; k <= hi; k++) {
				const c = base + k * b;
				const d = `M${num(-a)} ${num(c - slope * a)} L${num(width + a)} ${num(c + slope * (width + a))}`;
				out += el('path', { d, fill: 'none', stroke: background, 'stroke-width': lineWidth });
			}
		}
		return out;
	}
};

export default argyle;
