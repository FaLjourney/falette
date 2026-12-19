import { el, num, type AttrValue } from './svg';

/** A point as `[x, y]` in canvas pixels. */
export type Point = [number, number];

/** Largest distance a polygon corner may sit off the true circle when a circle is cut at an edge. */
const CIRCLE_TOLERANCE = 0.05;
/** Fewest and most corners of a circle cut at an edge. */
const CIRCLE_MIN_SIDES = 8;
const CIRCLE_MAX_SIDES = 720;

/**
 * Clips a polygon to the canvas, `[0, width] x [0, height]` (Sutherland-Hodgman). Any simple polygon
 * works, concave ones included. Returns `[]` when less than a triangle is left, so nothing is ever
 * drawn outside the viewBox and editors show what browsers show (ENG-01).
 */
export function clipPolygon(points: readonly Point[], width: number, height: number): Point[] {
	// One pass per canvas edge: keep what is on the inside, add the crossing where a side leaves or enters.
	const distances: ((p: Point) => number)[] = [
		(p) => p[0],
		(p) => width - p[0],
		(p) => p[1],
		(p) => height - p[1]
	];
	let out: Point[] = points.slice();
	for (const distance of distances) {
		const input = out;
		out = [];
		for (let i = 0; i < input.length; i++) {
			const a = input[(i + input.length - 1) % input.length];
			const b = input[i];
			const da = distance(a);
			const db = distance(b);
			if (da >= 0 !== db >= 0) {
				const t = da / (da - db);
				out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
			}
			if (db >= 0) out.push(b);
		}
		if (out.length < 3) return [];
	}
	// Corners that sit on an edge can repeat; one copy is enough.
	out = out.filter(
		(p, i) => p[0] !== out[(i + 1) % out.length][0] || p[1] !== out[(i + 1) % out.length][1]
	);
	return out.length < 3 ? [] : out;
}

/** A closed polygon as a path: `M x y L x y x y ... Z`. */
export function polygonPath(points: readonly Point[]): string {
	const at = ([x, y]: Point) => `${num(x)} ${num(y)}`;
	return `M${at(points[0])}L${points.slice(1).map(at).join(' ')}Z`;
}

/**
 * A polygon as a `<path>` cut to the canvas. Returns '' when nothing of it lies on the canvas.
 * `attrs` are the presentation attributes (fill, opacity, ...).
 */
export function polygonEl(
	points: readonly Point[],
	width: number,
	height: number,
	attrs: Record<string, AttrValue>
): string {
	const clipped = clipPolygon(points, width, height);
	return clipped.length < 3 ? '' : el('path', { d: polygonPath(clipped), ...attrs });
}

/**
 * A circle cut to the canvas: a `<circle>` when it lies inside, a `<path>` with a fine polygon
 * when it crosses an edge, and '' when it lies outside. The polygon stays within CIRCLE_TOLERANCE
 * pixels of the true circle.
 */
export function circleEl(
	cx: number,
	cy: number,
	r: number,
	width: number,
	height: number,
	attrs: Record<string, AttrValue>
): string {
	if (!(r > 0)) return '';
	if (cx - r >= 0 && cx + r <= width && cy - r >= 0 && cy + r <= height) {
		return el('circle', { cx, cy, r, ...attrs });
	}
	const nearX = Math.min(width, Math.max(0, cx));
	const nearY = Math.min(height, Math.max(0, cy));
	if (Math.hypot(cx - nearX, cy - nearY) >= r) return '';
	const sides = Math.min(
		CIRCLE_MAX_SIDES,
		Math.max(
			CIRCLE_MIN_SIDES,
			Math.ceil(Math.PI / Math.acos(1 - Math.min(1, CIRCLE_TOLERANCE / r)))
		)
	);
	const points: Point[] = [];
	for (let i = 0; i < sides; i++) {
		const angle = (2 * Math.PI * i) / sides;
		points.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
	}
	return polygonEl(points, width, height, attrs);
}

/** Longest miter of a ribbon corner, as a multiple of half the line width: sharper corners are cut short. */
const MITER_LIMIT = 2;

/**
 * The outline of an open polyline stroked `lineWidth` wide with flat ends, as a polygon: the left
 * side forward, then the right side back. Use it where a stroke would reach past a canvas edge:
 * clip the outline with `polygonEl` and the line ends exactly on the edge. Meant for gently
 * bending lines; a bend sharper than about 120 degrees folds the outline over itself.
 */
export function ribbon(points: readonly Point[], lineWidth: number): Point[] {
	const n = points.length;
	if (n < 2) return [];
	const half = lineWidth / 2;
	const normals: Point[] = [];
	for (let i = 0; i < n - 1; i++) {
		const dx = points[i + 1][0] - points[i][0];
		const dy = points[i + 1][1] - points[i][1];
		const length = Math.hypot(dx, dy) || 1;
		normals.push([-dy / length, dx / length]);
	}
	const left: Point[] = [];
	const right: Point[] = [];
	for (let i = 0; i < n; i++) {
		const a = normals[Math.max(0, i - 1)];
		const b = normals[Math.min(n - 2, i)];
		let nx = a[0] + b[0];
		let ny = a[1] + b[1];
		const length = Math.hypot(nx, ny);
		let reach = half;
		if (length < 1e-9) {
			[nx, ny] = a;
		} else {
			nx /= length;
			ny /= length;
			reach = Math.min(half / Math.max(nx * a[0] + ny * a[1], 1e-9), half * MITER_LIMIT);
		}
		const [x, y] = points[i];
		left.push([x + nx * reach, y + ny * reach]);
		right.push([x - nx * reach, y - ny * reach]);
	}
	return [...left, ...right.reverse()];
}
