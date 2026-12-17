import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 5, max: 11, step: 1, default: 8 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.25, max: 2, step: 0.05, default: 1 };
const ANGLE: NumberParamDef = { type: 'number', min: -24, max: 24, step: 1, default: 0 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

interface Square {
	x: number;
	y: number;
	side: number;
}

/** Fibonacci squares whirling into a golden rectangle, quarter arcs joining into the spiral. */
const goldenSpiral: PatternModule = {
	id: 'golden-spiral',
	name: 'Golden Spiral',
	category: 'math',
	params: { layers: LAYERS, thickness: THICKNESS, angle: ANGLE },
	// Persegi lebih sedikit dan busur lebih tebal supaya spiral terbaca di thumbnail.
	thumbParams: { layers: 6, thickness: 1.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const thickness = Number(params.thickness);
		// Seed: mirror flips, colour rotation, and a slight scale/tilt so no
		// two seeds land on exactly the same composition.
		const flipX = rng() < 0.5;
		const flipY = rng() < 0.5;
		const colorOffset = Math.floor(rng() * COLORS);
		const scaleJitter = lerp(0.92, 1, rng());
		const tilt = lerp(-3, 3, rng());

		// Place squares of side 1, 1, 2, 3, 5, … each against the long side of
		// the rectangle so far, turning right, down, left, up, right, …
		const squares: Square[] = [];
		let sideA = 1;
		let sideB = 1;
		let minX = 0;
		let minY = 0;
		let maxX = 0;
		let maxY = 0;
		for (let i = 0; i < layers; i++) {
			const side = i < 2 ? 1 : sideA + sideB;
			if (i >= 2) {
				sideA = sideB;
				sideB = side;
			}
			let x = 0;
			let y = 0;
			if (i > 0) {
				const direction = (i - 1) % 4;
				if (direction === 0) {
					x = maxX;
					y = minY;
				} else if (direction === 1) {
					x = minX;
					y = maxY;
				} else if (direction === 2) {
					x = minX - side;
					y = minY;
				} else {
					x = minX;
					y = minY - side;
				}
			}
			squares.push({ x, y, side });
			minX = Math.min(minX, x);
			minY = Math.min(minY, y);
			maxX = Math.max(maxX, x + side);
			maxY = Math.max(maxY, y + side);
		}
		const boxW = maxX - minX;
		const boxH = maxY - minY;

		// Transpose the tiling when its long axis fights the canvas, so the
		// rectangle fills portrait and landscape alike without distortion.
		const transpose = width < height !== boxW < boxH;
		const designW = transpose ? boxH : boxW;
		const designH = transpose ? boxW : boxH;

		const angle = ((Number(params.angle) + tilt) * Math.PI) / 180;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		// Fit the rotated rectangle inside the canvas, leaving a quiet margin.
		const rotatedW = designW * Math.abs(cos) + designH * Math.abs(sin);
		const rotatedH = designW * Math.abs(sin) + designH * Math.abs(cos);
		const scale = Math.min(width / rotatedW, height / rotatedH) * 0.88 * scaleJitter;

		const point = (x: number, y: number): [number, number] => {
			let dx = transpose ? y - minY : x - minX;
			let dy = transpose ? x - minX : y - minY;
			if (flipX) dx = designW - dx;
			if (flipY) dy = designH - dy;
			const px = (dx - designW / 2) * scale;
			const py = (dy - designH / 2) * scale;
			return [width / 2 + px * cos - py * sin, height / 2 + px * sin + py * cos];
		};
		// Corners clockwise from top-left; the arc in each square is centred on
		// one corner and joins its two neighbours, chaining into the spiral.
		// The two unit squares share a centre so their arcs form one semicircle.
		const corner = (square: Square, index: number): [number, number] => {
			const { x, y, side } = square;
			const corners: [number, number][] = [
				[x, y],
				[x + side, y],
				[x + side, y + side],
				[x, y + side]
			];
			return corners[(index + 4) % 4];
		};
		const centreIndex = (i: number) => (i === 0 ? 2 : [0, 3, 2, 1][i % 4]);

		const minDim = Math.min(width, height);
		const grout = Math.max(0.75, minDim * 0.003);
		let out = el('rect', { width, height, fill: background });
		for (let i = squares.length - 1; i >= 0; i--) {
			const square = squares[i];
			const pts = [0, 1, 2, 3].map((index) => point(...corner(square, index)));
			const d =
				pts.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join(' ') +
				' Z';
			out += el('path', {
				d,
				fill: colors[(i + colorOffset) % COLORS],
				stroke: background,
				'stroke-width': grout,
				'stroke-linejoin': 'round'
			});
		}
		const arcWidth = Math.max(0.75, minDim * 0.0075 * thickness);
		for (let i = squares.length - 1; i >= 0; i--) {
			const square = squares[i];
			const centre = centreIndex(i);
			const [cx, cy] = point(...corner(square, centre));
			const [x1, y1] = point(...corner(square, centre - 1));
			const [x2, y2] = point(...corner(square, centre + 1));
			// Sweep follows the transformed geometry, so mirrors and the
			// transpose keep the arc bulging across its own square.
			const sweep = (x1 - cx) * (y2 - cy) - (y1 - cy) * (x2 - cx) > 0 ? 1 : 0;
			const r = square.side * scale;
			const d = `M${num(x1)} ${num(y1)} A${num(r)} ${num(r)} 0 0 ${sweep} ${num(x2)} ${num(y2)}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: background,
				'stroke-width': arcWidth,
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default goldenSpiral;
