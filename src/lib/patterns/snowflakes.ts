import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 4 };
const SIZE: NumberParamDef = { type: 'number', min: 0.25, max: 1.3, step: 0.05, default: 0.7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.4 };

const COLORS = 5;
const MAX_FLAKES = 340;
const SIXTH = Math.PI / 3;

/** FNV-1a hash, so def ids differ whenever the crystal geometry does. */
function hash(text: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return (h >>> 0).toString(36);
}

interface Flake {
	cx: number;
	cy: number;
	radius: number;
	rotation: number;
	core: number;
	color: number;
	arm: string;
}

/**
 * Hexagonal snowflakes, each grown from its own seeded crystal blueprint:
 * one arm is drawn, then replicated by five rotated copies into sixfold
 * symmetry. Side branches leave at exactly 60 degrees (parallel to the
 * neighbouring arms, as real ice dendrites grow), with sub-branches, a
 * hexagonal core ring, and a per-flake tip and plate style, so no two
 * flakes share a shape and none reads as a generic star.
 */
const snowflakes: PatternModule = {
	id: 'snowflakes',
	name: 'Snowflakes',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, thickness: THICKNESS },
	// Tanpa thumbParams: thumbnail memakai default yang sama dengan kanvas.
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const thickness = Number(params.thickness);

		// Hex-packed grid; the cell grows on extreme aspects so the flake
		// count (and therefore the element count) stays bounded. It is also
		// capped at half the height, so on very wide canvases whole flakes
		// still fit vertically instead of every centre landing off-canvas.
		let cell = Math.min(width / density, height / 2);
		const rowsFor = (c: number) => Math.max(2, Math.ceil(height / (c * 0.87)) + 1);
		const colsFor = (c: number) => Math.max(3, Math.round(width / c));
		if (density * rowsFor(cell) > MAX_FLAKES) {
			cell *= Math.sqrt((density * rowsFor(cell)) / MAX_FLAKES);
		}
		// Column rounding can still overshoot the cap on extreme aspects.
		while (colsFor(cell) * rowsFor(cell) > MAX_FLAKES) cell *= 1.05;
		const cols = colsFor(cell);
		const rows = rowsFor(cell);
		const colorOffset = Math.floor(rng() * COLORS);

		const flakes: Flake[] = [];
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				// Jittered centre; alternate rows shift half a cell (hex packing).
				const cx = (col + 0.5 + (row % 2 ? 0.5 : 0) - 0.25) * cell + (rng() - 0.5) * cell * 0.36;
				const cy = (row - 0.25) * cell * 0.87 + (rng() - 0.5) * cell * 0.3;
				const radius = cell * 0.5 * size * (0.72 + rng() * 0.5);
				const rotation = rng() * 60;
				// Rare: frequent plates read as hexagon medallions, not crystals.
				const plate = rng() < 0.1;
				const tip = Math.floor(rng() * 3);
				const core = 0.16 + rng() * 0.14;

				// Crystal blueprint for one arm along +x, radius 100 units;
				// the other five arms are rotated copies of this path.
				const pt = (x: number, y: number) => `${num(x)} ${num(y)}`;
				let arm = `M${pt(core * 55, 0)}L${pt(100, 0)}`;
				// Hexagonal core ring and plate outline, one edge per arm.
				arm += `M${pt(core * 100, 0)}L${pt(core * 50, core * 86.6)}`;
				if (plate) arm += `M${pt(94, 0)}L${pt(47, 81.4)}`;
				const branchCount = 3 + Math.floor(rng() * 3);
				for (let b = 0; b < branchCount; b++) {
					const at = 0.3 + (0.62 * (b + 0.25 + rng() * 0.6)) / branchCount;
					// Branches shrink towards the tip; plates keep them short.
					const length = (1 - at) * (plate ? 0.34 : 0.62) * (0.75 + rng() * 0.55) + 0.05;
					const subs: { at: number; length: number }[] = [];
					const subCount = rng() < 0.55 ? 1 + Math.floor(rng() * 2) : 0;
					for (let s = 0; s < subCount; s++) {
						subs.push({ at: 0.35 + rng() * 0.45, length: length * (0.3 + rng() * 0.3) });
					}
					for (const side of [1, -1]) {
						const ex = (at + Math.cos(SIXTH) * length) * 100;
						const ey = side * Math.sin(SIXTH) * length * 100;
						arm += `M${pt(at * 100, 0)}L${pt(ex, ey)}`;
						// Sub-branches run parallel to the main arm.
						for (const sub of subs) {
							const sx = (at + Math.cos(SIXTH) * length * sub.at) * 100;
							const sy = side * Math.sin(SIXTH) * length * sub.at * 100;
							arm += `M${pt(sx, sy)}L${pt(sx + sub.length * 100, sy)}`;
						}
					}
				}
				if (tip === 1) {
					// Forked tip: a last short chevron pair near the end.
					for (const side of [1, -1]) {
						arm += `M${pt(86, 0)}L${pt(86 + Math.cos(SIXTH) * 20, side * Math.sin(SIXTH) * 20)}`;
					}
				} else if (tip === 2) {
					// Hexagonal tip plate centred on the arm end.
					for (let k = 0; k < 6; k++) {
						const a1 = k * SIXTH;
						const a2 = ((k + 1) % 6) * SIXTH;
						arm +=
							`M${pt(92 + Math.cos(a1) * 11, Math.sin(a1) * 11)}` +
							`L${pt(92 + Math.cos(a2) * 11, Math.sin(a2) * 11)}`;
					}
				}

				flakes.push({
					cx,
					cy,
					radius,
					rotation,
					core,
					color: (flakes.length + colorOffset) % COLORS,
					arm
				});
			}
		}

		// IDs hashed from the arm geometry itself, so several snowflake
		// SVGs on one page (light/dark, thumbnail/canvas) never borrow
		// each other's crystal definitions.
		const idBase = `snowflakes-${hash(flakes.map((flake) => flake.arm).join(''))}`;
		// Stroke in arm units, so it scales with each flake.
		const strokeWidth = 100 * (0.012 + thickness * 0.07);
		let body = '';
		flakes.forEach((flake, i) => {
			const id = `${idBase}-${i}`;
			let inner = el('path', { id, d: flake.arm });
			for (let k = 1; k < 6; k++) {
				inner += el('use', { href: `#${id}`, transform: `rotate(${k * 60})` });
			}
			// Filled hexagonal heart in an accent colour.
			const heart = flake.core * 55;
			const points = Array.from({ length: 6 }, (_, k) => {
				const a = k * SIXTH;
				return `${num(Math.cos(a) * heart)},${num(Math.sin(a) * heart)}`;
			}).join(' ');
			inner += el('polygon', {
				points,
				fill: colors[(flake.color + 2) % COLORS],
				stroke: 'none'
			});
			const attrs: Record<string, string | number> = {
				transform:
					`translate(${num(flake.cx)} ${num(flake.cy)}) rotate(${num(flake.rotation)}) ` +
					`scale(${num(flake.radius / 100)})`,
				stroke: colors[flake.color]
			};
			// Tiny flakes keep at least a half-pixel stroke.
			if (50 / flake.radius > strokeWidth) attrs['stroke-width'] = 50 / flake.radius;
			body += el('g', attrs, inner);
		});
		return (
			el('rect', { width, height, fill: background }) +
			el('g', { fill: 'none', 'stroke-width': strokeWidth, 'stroke-linecap': 'round' }, body)
		);
	}
};

export default snowflakes;
