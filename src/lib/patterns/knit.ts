import { clipPolygon, type Point } from '../engine/geometry';
import { mulberry32 } from '../engine/prng';
import { hexToOklab, oklabToHex } from '../engine/color';
import { el, num } from '../engine/svg';
import type { ChoiceParamDef, NumberParamDef, Params, PatternModule } from '../engine/types';

const STYLE: ChoiceParamDef = {
	type: 'choice',
	options: ['fairisle', 'stripes'],
	default: 'fairisle'
};
const COUNT: NumberParamDef = { type: 'number', min: 6, max: 32, step: 1, default: 16 };
const VARIATION: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

// Tuning constants. Changing any of them changes outputs: after the public release that needs an
// engine version bump (SHR-03); before the release the version stays 1.

/** Pattern colors: every palette slot, with ENG-11 gradations filling smaller palettes. */
const COLORS = 5;
/** Lean of each leg of the V from vertical, in radians: about 40 degrees, as in stockinette. */
const TILT = (40 * Math.PI) / 180;
/** Half the length of a leg, per stitch width. */
const LEG_A = 0.4;
/** Half the thickness of a leg, per stitch width. */
const LEG_B = 0.16;
/** Sideways distance of a leg's centre from the stitch centre, per stitch width. */
const LEG_DX = 0.18;
/** Gap between a leg and the parallel leg of the next row, per stitch width: the dark seam of the yarn. */
const ROW_GAP = 0.04;
/** Largest turn of a leg at variation 1, in radians: hand-knit stitches never sit quite straight. */
const WOBBLE_ANGLE = 0.1;
/** Largest change of a leg's size at variation 1, as a share. */
const WOBBLE_SIZE = 0.12;
/** Largest shift of a stitch at variation 1, per stitch width. */
const WOBBLE_SHIFT = 0.04;
/**
 * Most stitch widths along the longer side, which bounds render time and file size on Custom
 * strips (DEV-04); phones, tablets and 4K screens stay below it at every count.
 */
const MAX_ALONG = 120;
/** Largest distance a polygon corner may sit off the true ellipse where a leg is cut at an edge. */
const EDGE_TOLERANCE = 0.08;
/** Highlight streak on each leg, along its axis from the centre: start and end per half length (minus is up). */
const SHINE_FROM = -0.62;
const SHINE_TO = 0.06;
/** Width of the streak per leg thickness: a thin glint of the yarn's twist. */
const SHINE_WIDTH = 0.36;
/** How far the highlight moves the leg color toward white or black in OKLab lightness. */
const SHINE_LIGHT = 0.07;

/** One leg of a stitch: an ellipse given by its centre, half axes and the angle of its long axis. */
export interface Leg {
	cx: number;
	cy: number;
	a: number;
	b: number;
	angle: number;
	color: number;
}

/** Geometry of the knit: every leg that reaches the canvas, top row first. */
export interface Layout {
	/** Stitch width in pixels. */
	stitch: number;
	legs: Leg[];
}

/** One horizontal band of the color chart: its height in rows and which colors each stitch takes. */
interface Band {
	rows: number;
	/** Color of the stitch at column `i` (relative to the centre column) and row `r` of the band. */
	color: (i: number, r: number) => number;
}

/** Fair Isle bands: a motif in one color on a ground, with thin stripes between them. */
function fairIsleBand(rng: () => number, k: number): Band {
	// Most motifs sit on the main ground, every third on the second color, as on a yoke sweater.
	const ground = k % 6 === 4 ? 1 : 0;
	const inks = ground === 0 ? [2, 3, 4, 1] : [3, 4, 2];
	const ink = inks[Math.floor(rng() * inks.length)];
	const kind = Math.floor(rng() * 6);
	const pick = (on: number) => (on ? ink : ground);
	if (k % 2 === 1) {
		// Between motifs: plain ground to rest the eye, sometimes a thin stripe or seed stitches.
		const stripe = 2 + Math.floor(rng() * 3);
		const roll = rng();
		if (roll < 0.55) return { rows: 1 + Math.floor(rng() * 2), color: () => 0 };
		if (roll < 0.85) return { rows: 1, color: () => stripe };
		return { rows: 1, color: (i) => ((i & 1) === 0 ? stripe : 0) };
	}
	switch (kind) {
		case 0: {
			// Diamonds with a dot inside.
			const m = 2 + Math.floor(rng() * 3);
			const p = 2 * m + 2;
			return {
				rows: 2 * m + 1,
				color: (i, r) => {
					const d = Math.abs((((i % p) + p) % p) - m - 1) + Math.abs(r - m);
					return pick(Number(d === m || d === 0));
				}
			};
		}
		case 1: {
			// Zigzag.
			const m = 2 + Math.floor(rng() * 3);
			const p = 2 * m;
			return {
				rows: m + 1,
				color: (i, r) => pick(Number(Math.abs((((i % p) + p) % p) - m) === r))
			};
		}
		case 2: {
			// Snowflake stars.
			const p = 8 + 2 * Math.floor(rng() * 2);
			return {
				rows: 7,
				color: (i, r) => {
					const dx = Math.abs((((i % p) + p) % p) - p / 2);
					const dy = Math.abs(r - 3);
					const on = (dx === 0 && dy <= 3) || (dy === 0 && dx <= 3) || (dx === dy && dx <= 2);
					return pick(Number(on));
				}
			};
		}
		case 3: {
			// Checkerboard.
			const s = 1 + Math.floor(rng() * 2);
			return {
				rows: 2 * s,
				color: (i, r) => pick((Math.floor(i / s) + Math.floor(r / s)) & 1)
			};
		}
		case 4: {
			// Peerie dots: a small cross repeated.
			const p = 4 + Math.floor(rng() * 3);
			return {
				rows: 3,
				color: (i, r) => {
					const dx = Math.abs((((i % p) + p) % p) - Math.floor(p / 2));
					return pick(Number(dx + Math.abs(r - 1) <= 1 && (dx === 0 || r === 1)));
				}
			};
		}
		default: {
			// Solid ground with rising triangles (a sawtooth border).
			const m = 2 + Math.floor(rng() * 3);
			const p = 2 * m;
			return {
				rows: m,
				color: (i, r) => pick(Number(Math.abs((((i % p) + p) % p) - m) <= r))
			};
		}
	}
}

/** Stripes: bands of one color each, wide and narrow, cycling through all colors. */
function stripeBand(rng: () => number, k: number): Band {
	const color = k % COLORS;
	const rows = rng() < 0.35 ? 1 + Math.floor(rng() * 2) : 3 + Math.floor(rng() * 6);
	return { rows, color: () => color };
}

/**
 * Geometry of the knit. It depends only on the canvas size, the params and the seed, never on
 * colors, so light and dark variants match (MODE-01).
 */
export function layout(width: number, height: number, params: Params, rng: () => number): Layout {
	// Seed: exactly 2 draws, in this order, before anything the params touch.
	const chartSeed = (rng() * 2 ** 32) >>> 0;
	const stitchSeed = (rng() * 2 ** 32) >>> 0;

	const variation = Number(params.variation);
	const fairIsle = params.style !== 'stripes';
	// Stitches follow the shorter side, so wider screens show more stitches, not bigger ones (DEV-05).
	const unit = Math.min(width, height);
	const rowRatio = (2 * LEG_B + ROW_GAP) / Math.sin(TILT);
	const target = Math.max(unit / Number(params.count), Math.max(width, height) / MAX_ALONG);
	// Whole columns fill the width, so the side edges fall in the gaps between columns and cut
	// no stitch.
	const cols = Math.max(1, Math.round(width / target));
	const w = width / cols;
	const h = w * rowRatio;
	const mid = Math.floor(cols / 2);
	const rows = Math.ceil(height / h) + 2;

	// The chart is read from the top row down; each band draws from its own stream in turn, so a
	// taller canvas only adds bands below.
	const chartRng = mulberry32(chartSeed);
	const rowBand: { band: Band; r: number }[] = [];
	for (let k = 0; rowBand.length < rows; k++) {
		const sub = mulberry32((chartRng() * 2 ** 32) >>> 0);
		const band = fairIsle ? fairIsleBand(sub, k) : stripeBand(sub, k);
		for (let r = 0; r < band.rows; r++) rowBand.push({ band, r });
	}

	const legs: Leg[] = [];
	for (let j = 0; j < rows; j++) {
		const cy = (j - 0.5) * h;
		const { band, r } = rowBand[j];
		for (let i = -mid; i < cols - mid; i++) {
			// Columns are counted from the middle one, so the motifs sit symmetric on the canvas.
			const cx = (i + mid + 0.5) * w;
			// Each stitch has its own draws, so a bigger canvas keeps the stitches it shares.
			const hash =
				(stitchSeed ^ Math.imul(i + 4096, 0x9e3779b1) ^ Math.imul(j + 1, 0x85ebca77)) >>> 0;
			const srng = mulberry32(hash);
			const sx = (srng() - 0.5) * 2 * WOBBLE_SHIFT * w * variation;
			const sy = (srng() - 0.5) * 2 * WOBBLE_SHIFT * w * variation;
			const color = band.color(i, r);
			for (const side of [-1, 1]) {
				const turn = (srng() - 0.5) * 2 * WOBBLE_ANGLE * variation;
				const grow = 1 + (srng() - 0.5) * 2 * WOBBLE_SIZE * variation;
				legs.push({
					cx: cx + side * LEG_DX * w + sx,
					cy: cy + sy,
					a: LEG_A * w * grow,
					b: LEG_B * w * grow,
					// Angle of the long axis from the x axis, pointing down into the V.
					angle: Math.PI / 2 + side * TILT + turn,
					color
				});
			}
		}
	}
	return { stitch: w, legs };
}

/** Rounds to 0.1 px: finer steps do not show at stitch scale and cost file size. */
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Writes ellipses into one path. A leg inside the canvas is two relative half arcs, moved to from
 * the start of the previous one, which keeps the file small; a leg across an edge is a fine
 * polygon cut to the canvas.
 */
class EllipseWriter {
	d = '';
	private px = 0;
	private py = 0;
	constructor(
		private w: number,
		private h: number
	) {}

	add(cx: number, cy: number, a: number, b: number, angle: number): void {
		const { w, h } = this;
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		const ex = Math.hypot(a * cos, b * sin);
		const ey = Math.hypot(a * sin, b * cos);
		if (cx + ex < 0 || cx - ex > w || cy + ey < 0 || cy - ey > h) return;
		if (cx - ex >= 0 && cx + ex <= w && cy - ey >= 0 && cy + ey <= h) {
			// Deltas between rounded positions, so rounding never adds up along the path.
			const x = r1(cx - a * cos);
			const y = r1(cy - a * sin);
			const dx = num(r1(2 * a * cos));
			const dy = num(r1(2 * a * sin));
			const arc = `a${num(r1(a))} ${num(r1(b))} ${num(r1((angle * 180) / Math.PI))} 0 1 `;
			const move =
				this.d === '' ? `M${num(x)} ${num(y)}` : `m${num(x - this.px)} ${num(y - this.py)}`;
			this.d += `${move}${arc}${dx} ${dy}${arc}${num(-Number(dx))} ${num(-Number(dy))}z`;
			this.px = x;
			this.py = y;
			return;
		}
		const sides = Math.max(12, Math.ceil(Math.PI / Math.acos(1 - Math.min(1, EDGE_TOLERANCE / a))));
		const points: Point[] = [];
		for (let k = 0; k < sides; k++) {
			const t = (2 * Math.PI * k) / sides;
			const u = a * Math.cos(t);
			const v = b * Math.sin(t);
			points.push([cx + u * cos - v * sin, cy + u * sin + v * cos]);
		}
		const clipped = clipPolygon(points, w, h);
		if (clipped.length < 3) return;
		// Relative steps between corners rounded to 0.1 px; the edges stay exact as 0 and w, h are.
		const rounded = clipped.map(([x, y]) => [r1(x), r1(y)]);
		const [x, y] = rounded[0];
		let d = this.d === '' ? `M${num(x)} ${num(y)}l` : `m${num(x - this.px)} ${num(y - this.py)}l`;
		for (let k = 1; k < rounded.length; k++) {
			d += `${num(rounded[k][0] - rounded[k - 1][0])} ${num(rounded[k][1] - rounded[k - 1][1])} `;
		}
		this.d += `${d.trimEnd()}z`;
		this.px = x;
		this.py = y;
	}
}

/** Writes short straight streaks into one stroked path, each moved to from the end of the last. */
class StreakWriter {
	d = '';
	private px = 0;
	private py = 0;
	constructor(
		private w: number,
		private h: number,
		private reach: number
	) {}

	/** Adds a streak only when it lies inside with its stroke, so nothing is drawn off canvas. */
	add(x0: number, y0: number, x1: number, y1: number): void {
		const { w, h, reach } = this;
		const inside = (x: number, y: number) =>
			x >= reach && x <= w - reach && y >= reach && y <= h - reach;
		if (!inside(x0, y0) || !inside(x1, y1)) return;
		const x = r1(x0);
		const y = r1(y0);
		const move =
			this.d === '' ? `M${num(x)} ${num(y)}` : `m${num(x - this.px)} ${num(y - this.py)}`;
		const dx = r1(x1 - x0);
		const dy = r1(y1 - y0);
		this.d += `${move}l${num(dx)} ${num(dy)}`;
		this.px = x + dx;
		this.py = y + dy;
	}
}

/**
 * Small V shapes repeated row after row like knitted wool: stockinette stitches, each a pair of
 * leaning loops, colored by a Fair Isle chart or by stripes (catalog #86).
 */
const knit: PatternModule = {
	id: 'knit',
	name: 'Knit',
	category: 'tiles-textiles',
	params: { style: STYLE, count: COUNT, variation: VARIATION },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const { stitch, legs } = layout(width, height, params, rng);
		// One path per color for the legs and one for their highlights; legs of a color never need
		// a draw order, as legs of different stitches do not overlap.
		const half = (stitch * LEG_B * SHINE_WIDTH) / 2;
		const body = colors.map(() => new EllipseWriter(width, height));
		const shine = colors.map(() => new StreakWriter(width, height, half));
		for (const leg of legs) {
			body[leg.color].add(leg.cx, leg.cy, leg.a, leg.b, leg.angle);
			// The streak runs along the upper part of the leg, catching light from above.
			const ux = Math.cos(leg.angle) * leg.a;
			const uy = Math.sin(leg.angle) * leg.a;
			shine[leg.color].add(
				leg.cx + ux * SHINE_FROM,
				leg.cy + uy * SHINE_FROM,
				leg.cx + ux * SHINE_TO,
				leg.cy + uy * SHINE_TO
			);
		}
		let out = el('rect', { width, height, fill: background });
		body.forEach(({ d }, k) => {
			if (d !== '') out += el('path', { d, fill: colors[k] });
		});
		shine.forEach(({ d }, k) => {
			if (d === '') return;
			// A lighter tint of the leg color; near white it darkens instead, so it always shows.
			const lab = hexToOklab(colors[k].slice(1));
			const L = lab.L > 1 - 2 * SHINE_LIGHT ? lab.L - SHINE_LIGHT : lab.L + SHINE_LIGHT;
			out += el('path', {
				d,
				fill: 'none',
				stroke: `#${oklabToHex({ ...lab, L })}`,
				'stroke-width': 2 * half,
				'stroke-linecap': 'round'
			});
		});
		return out;
	}
};

export default knit;
