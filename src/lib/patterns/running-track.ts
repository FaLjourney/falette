import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 4, max: 9, step: 1, default: 6 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.45,
	max: 1.7,
	step: 0.05,
	default: 1.15
};
const ANGLE: NumberParamDef = { type: 'number', min: -30, max: 30, step: 1, default: -5 };

// Tuning constants. Changing any of them changes outputs and needs an engine version bump (SHR-03).

/** Half the straight section, as a share of the outer radius: a real 400 m track is about 1.16. */
const STRAIGHT = 1.05;
/** Lane band width at thickness 1, as a share of the outer radius; the rest is the infield. */
const BAND = 0.4;
/** Widest lane band, so the infield never closes up at maximum thickness. */
const BAND_MAX = 0.68;
/** Share of each canvas side kept clear around the rotated track, so no angle crops it. */
const MARGIN = 0.05;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Point = [number, number];

/**
 * Seven-segment strokes for the lane numbers, drawn as geometry so no font is
 * needed. Each segment is a pair of endpoints in a box 0.58 wide and 1 tall,
 * origin at the digit centre. Digit 1 is centred instead of hugging the right.
 */
const SEGMENTS: Record<string, [Point, Point]> = {
	a: [
		[-0.24, -0.5],
		[0.24, -0.5]
	],
	b: [
		[0.29, -0.44],
		[0.29, -0.06]
	],
	c: [
		[0.29, 0.06],
		[0.29, 0.44]
	],
	d: [
		[-0.24, 0.5],
		[0.24, 0.5]
	],
	e: [
		[-0.29, 0.06],
		[-0.29, 0.44]
	],
	f: [
		[-0.29, -0.44],
		[-0.29, -0.06]
	],
	g: [
		[-0.24, 0],
		[0.24, 0]
	]
};
const DIGITS: Record<number, string> = {
	1: 'bc',
	2: 'abged',
	3: 'abgcd',
	4: 'fgbc',
	5: 'afgcd',
	6: 'afgedc',
	7: 'abc',
	8: 'abcdefg',
	9: 'abcdfg'
};

/**
 * A stadium running track seen from above: concentric closed lanes around an
 * empty infield, a start line across one straight, geometric lane numbers
 * beside it, and staggered start ticks on the opposite straight. Unlike Arcs
 * the bands close into a full oval and stand free of every canvas edge; the
 * long axis follows the longer canvas side, so portrait phones get a vertical
 * track and landscape screens a horizontal one, tilted by `angle`.
 */
const runningTrack: PatternModule = {
	id: 'running-track',
	name: 'Running Track',
	category: 'geometry',
	params: { layers: LAYERS, thickness: THICKNESS, angle: ANGLE },
	thumbParams: { layers: 4, thickness: 1.5, angle: -10 },
	colorCount: (params) => Math.min(5, Number(params.layers)),
	generate({ width, height, params, rng, background, colors }) {
		const n = Math.round(Number(params.layers));
		const thickness = Number(params.thickness);

		// Seed: overall scale, centre drift, a slight extra tilt, which straight
		// carries the start line, and where along that straight it sits.
		const scale = lerp(0.93, 1, rng());
		const driftX = (2 * rng() - 1) * 0.015 * Math.min(width, height);
		const driftY = (2 * rng() - 1) * 0.015 * Math.min(width, height);
		const tilt = (2 * rng() - 1) * 3;
		const side = rng() < 0.5 ? -1 : 1;
		const startDraw = rng();

		const degrees = (height > width ? 90 : 0) + Number(params.angle) + tilt;
		const theta = (degrees * Math.PI) / 180;
		const cos = Math.cos(theta);
		const sin = Math.sin(theta);
		const cx = width / 2 + driftX;
		const cy = height / 2 + driftY;

		// Fit the rotated stadium inside the margins: its bounding half-extents
		// are (STRAIGHT + 1) * radius along the long axis and radius across it.
		const longHalf = STRAIGHT + 1;
		const fitX = (width * (0.5 - MARGIN)) / (longHalf * Math.abs(cos) + Math.abs(sin));
		const fitY = (height * (0.5 - MARGIN)) / (longHalf * Math.abs(sin) + Math.abs(cos));
		const radius = Math.min(fitX, fitY) * scale;
		const straight = STRAIGHT * radius;
		const band = radius * Math.min(BAND_MAX, BAND * thickness);
		const lane = band / n;
		const infield = radius - band;

		// Local track coordinates (long axis = x, across = y) onto the canvas.
		const point = (x: number, y: number): Point => [cx + x * cos - y * sin, cy + x * sin + y * cos];
		const at = (x: number, y: number) => {
			const [px, py] = point(x, y);
			return `${num(px)} ${num(py)}`;
		};
		/** Closed stadium outline at this lane radius; the straight length never changes. */
		const stadium = (r: number) =>
			`M${at(-straight, -r)}L${at(straight, -r)}` +
			`A${num(r)} ${num(r)} ${num(degrees)} 0 1 ${at(straight, r)}` +
			`L${at(-straight, r)}A${num(r)} ${num(r)} ${num(degrees)} 0 1 ${at(-straight, -r)}Z`;
		const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, w: number) => {
			const [ax, ay] = point(x1, y1);
			const [bx, by] = point(x2, y2);
			return el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke, 'stroke-width': w });
		};

		let out = el('rect', { width, height, fill: background });

		// Lanes outermost first, each a filled stadium the next one covers, so
		// the bands are solid colour with no gaps. Colours cycle when there are
		// more lanes than the five-colour budget.
		for (let i = 0; i < n; i++) {
			out += el('path', { d: stadium(radius - i * lane), fill: colors[i % colors.length] });
		}
		// Background hairlines on every lane boundary, outer edge and infield
		// edge included, so lanes stay separate whatever the palette does.
		const separator = clamp(lane * 0.1, 0.75, lane * 0.22);
		for (let i = 0; i <= n; i++) {
			out += el('path', {
				d: stadium(radius - i * lane),
				fill: 'none',
				stroke: background,
				'stroke-width': separator
			});
		}

		// Infield: empty background with a halfway line and centre circle, the
		// one marking that says stadium rather than plain oval rings.
		out += el('path', { d: stadium(infield), fill: background });
		const marking = Math.max(1, lane * 0.15);
		out += line(0, -infield, 0, infield, colors[0], marking);
		out += el('circle', {
			cx,
			cy,
			r: infield * 0.42,
			fill: 'none',
			stroke: colors[0],
			'stroke-width': marking
		});

		// Staggered start ticks on the straight opposite the start line, each
		// lane offset from its neighbour the way a 400 m stagger steps forward.
		for (let i = 0; i < n; i++) {
			// Lane 1 is innermost, so outer lanes (small i) step furthest forward.
			const x = ((n - 1) / 2 - i) * lane * 1.5;
			const inner = radius - (i + 1) * lane;
			const outer = radius - i * lane;
			out += line(x, -side * inner, x, -side * outer, background, Math.max(1, lane * 0.16));
		}

		// Start line across every lane on the seeded straight, kept clear of the
		// bends so the numbers beside it stay on the straight too.
		const startX = lerp(-0.55, 0.3, startDraw) * straight * -side;
		out += line(
			startX,
			side * infield,
			startX,
			side * radius,
			background,
			Math.max(1.5, lane * 0.32)
		);

		// Lane numbers just past the start line, upright toward the infield so
		// they read from the track's own side on either straight.
		const digitH = lane * 0.78;
		for (let i = 0; i < n; i++) {
			const laneCentre = side * (radius - (i + 0.5) * lane);
			const digitCentre = startX - side * (lane * 0.95);
			const digit = n - i; // lane 1 innermost, as on a real track
			let d = '';
			for (const key of DIGITS[digit]) {
				const [[x1, y1], [x2, y2]] = SEGMENTS[key];
				const shift = digit === 1 ? -0.29 : 0;
				// u runs away from the start line, v toward the infield.
				const place = (u: number, v: number) =>
					at(digitCentre - side * u * digitH, laneCentre - side * v * digitH);
				d += `M${place(x1 + shift, y1)}L${place(x2 + shift, y2)}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: background,
				'stroke-width': Math.max(0.75, digitH * 0.18),
				'stroke-linecap': 'round'
			});
		}
		return out;
	}
};

export default runningTrack;
