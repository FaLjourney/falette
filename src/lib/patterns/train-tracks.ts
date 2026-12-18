import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const CURVE: NumberParamDef = { type: 'number', min: -1, max: 1, step: 0.05, default: 0.4 };
const DENSITY: NumberParamDef = { type: 'number', min: 0.5, max: 2, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };

// Tuning constants. Changing any of them changes outputs and needs an engine version bump (SHR-03).

/** Horizon height as a share of canvas height, before the seeded drift. */
const HORIZON = 0.37;
/** Half the rail gauge at the bottom edge, as a share of the reference unit. */
const GAUGE = 0.155;
/** Sleepers extend this many half-gauges from the centreline. */
const SLEEPER_REACH = 1.55;
/** Ballast bed extends this many half-gauges from the centreline. */
const BALLAST_REACH = 1.85;
/** Sleeper count at density 1; density scales it from half to double. */
const SLEEPERS = 26;
/** How far along the track the farthest sleeper sits, in bezier t. */
const FAR_T = 0.97;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Point = [number, number];

/**
 * A single railway track curving away to the horizon: tapered rails and
 * sleepers that shrink and bunch up with perspective, a ballast bed, low
 * hills, telegraph poles with sagging wires on the outside of the bend, and
 * a small train far down the line, seen from the front with its wagons
 * stepping away behind it along the curve. `curve` bends the line left or
 * right, `density` packs the sleepers closer, and `spread` widens the gauge.
 */
const trainTracks: PatternModule = {
	id: 'train-tracks',
	name: 'Train Tracks',
	category: 'lines-flow',
	params: { curve: CURVE, density: DENSITY, spread: SPREAD },
	thumbParams: { curve: 0.5, density: 0.8, spread: 1.25 },
	colorCount: () => 4,
	generate({ width, height, params, rng, background, colors }) {
		const curve = clamp(Number(params.curve), -1, 1);
		const density = clamp(Number(params.density), 0.5, 2);
		const spread = clamp(Number(params.spread), 0.6, 1.6);
		const [ground, sleeper, steel, accent] = colors;
		// Reference unit so a wide landscape canvas does not get an oversized track.
		const unit = Math.min(width, height * 1.05);

		// Seed: vanishing point and near-end drift, horizon height, hill phases,
		// where the train sits, and the sun's place opposite the bend.
		const horizonY = height * (HORIZON + (2 * rng() - 1) * 0.025);
		const vpX =
			width / 2 - curve * Math.min(width * 0.16, height * 0.17) + (2 * rng() - 1) * width * 0.05;
		const nearX = width / 2 + curve * width * 0.04 + (2 * rng() - 1) * width * 0.035;
		const hillPhaseA = rng() * Math.PI * 2;
		const hillPhaseB = rng() * Math.PI * 2;
		const trainT = lerp(0.76, 0.83, rng());
		const sunJitter = (2 * rng() - 1) * width * 0.06;

		// Centreline as a quadratic bezier: bottom edge, a control point pushed
		// sideways by `curve`, and the vanishing point on the horizon.
		const p0: Point = [nearX, height * 1.05];
		const pc: Point = [width / 2 + curve * Math.min(width * 0.4, height * 0.42), height * 0.6];
		const p1: Point = [vpX, horizonY];
		const centre = (t: number): Point => {
			const s = 1 - t;
			return [
				s * s * p0[0] + 2 * s * t * pc[0] + t * t * p1[0],
				s * s * p0[1] + 2 * s * t * pc[1] + t * t * p1[1]
			];
		};
		/** Unit normal across the track at t, pointing to the right of travel. */
		const normal = (t: number): Point => {
			const dx = 2 * (1 - t) * (pc[0] - p0[0]) + 2 * t * (p1[0] - pc[0]);
			const dy = 2 * (1 - t) * (pc[1] - p0[1]) + 2 * t * (p1[1] - pc[1]);
			const len = Math.hypot(dx, dy) || 1;
			return [-dy / len, dx / len];
		};
		/** Perspective scale: 1 at the bottom edge, near 0 at the horizon. */
		const scale = (t: number) => Math.pow(1 - t, 1.25);
		const gauge = (t: number) => GAUGE * unit * spread * scale(t);
		/** Point offset `across` half-gauges from the centreline at t. */
		const at = (t: number, across: number): Point => {
			const [cx, cy] = centre(t);
			const [nx, ny] = normal(t);
			const d = across * gauge(t);
			return [cx + nx * d, cy + ny * d];
		};
		const pt = ([x, y]: Point) => `${num(x)} ${num(y)}`;
		/** Closed strip between two across-offsets, sampled along the track. */
		const strip = (from: number, to: number, samples = 48) => {
			let d = '';
			for (let i = 0; i <= samples; i++) {
				d += `${i === 0 ? 'M' : 'L'}${pt(at(i / samples, from))}`;
			}
			for (let i = samples; i >= 0; i--) {
				d += `L${pt(at(i / samples, to))}`;
			}
			return `${d}Z`;
		};

		let out = el('rect', { width, height, fill: background });

		// Sun low over the horizon, on the opposite side of the bend.
		const sunR = unit * 0.042;
		out += el('circle', {
			cx: width / 2 - curve * Math.min(width * 0.27, height * 0.28) + sunJitter,
			cy: horizonY - sunR * 0.5,
			r: sunR,
			fill: accent,
			opacity: 0.9
		});

		// Two low hill silhouettes along the horizon, then the ground plane.
		const hillCycles = Math.min(1, (width / height) * 1.4);
		const hills = (phase: number, amp: number, base: number) => {
			let d = `M${num(-width * 0.02)} ${num(base)}`;
			const steps = 24;
			for (let i = 0; i <= steps; i++) {
				const x = (i / steps) * width * 1.04 - width * 0.02;
				const y =
					base -
					amp * (0.55 + 0.45 * Math.sin(phase + (i / steps) * Math.PI * 2.6 * hillCycles)) -
					amp * 0.35 * Math.sin(phase * 1.7 + (i / steps) * Math.PI * 5.3 * hillCycles);
				d += `L${num(x)} ${num(y)}`;
			}
			return `${d}L${num(width * 1.02)} ${num(base)}Z`;
		};
		out += el('path', {
			d: hills(hillPhaseA, height * 0.04, horizonY + height * 0.012),
			fill: ground,
			opacity: 0.4
		});
		out += el('rect', {
			x: 0,
			y: horizonY,
			width,
			height: height - horizonY,
			fill: ground,
			opacity: 0.16
		});
		out += el('path', {
			d: hills(hillPhaseB, height * 0.022, horizonY + height * 0.03),
			fill: ground,
			opacity: 0.55
		});

		// Ballast bed under the whole track.
		out += el('path', { d: strip(-BALLAST_REACH, BALLAST_REACH), fill: ground, opacity: 0.45 });

		// Telegraph poles on the outside of the bend, shrinking with distance,
		// with two sagging wires strung between their crossarms.
		const poleSide = curve >= 0 ? -1 : 1;
		const poleCount = 8;
		const poleArmEnds: [Point, Point][] = [];
		for (let i = 0; i < poleCount; i++) {
			const t = 1 - Math.exp(-(i + 0.7) * 0.42);
			const base = at(t, poleSide * (BALLAST_REACH + 0.55));
			const poleH = height * 0.2 * Math.pow(1 - t, 1.1);
			const top: Point = [base[0], base[1] - poleH];
			const armY = top[1] + poleH * 0.12;
			const armHalf = poleH * 0.3;
			poleArmEnds.push([
				[top[0] - armHalf, armY],
				[top[0] + armHalf, armY]
			]);
			const w = Math.max(0.7, unit * 0.005 * (1 - t));
			out += el('line', {
				x1: base[0],
				y1: base[1],
				x2: top[0],
				y2: top[1],
				stroke: steel,
				'stroke-width': w,
				'stroke-linecap': 'round'
			});
			out += el('line', {
				x1: top[0] - armHalf,
				y1: armY,
				x2: top[0] + armHalf,
				y2: armY,
				stroke: steel,
				'stroke-width': w,
				'stroke-linecap': 'round'
			});
		}
		for (const side of [0, 1] as const) {
			let d = `M${pt(poleArmEnds[0][side])}`;
			for (let i = 1; i < poleCount; i++) {
				const [ax, ay] = poleArmEnds[i - 1][side];
				const [bx, by] = poleArmEnds[i][side];
				const sag = Math.hypot(bx - ax, by - ay) * 0.1;
				d += `Q${num((ax + bx) / 2)} ${num((ay + by) / 2 + sag)} ${num(bx)} ${num(by)}`;
			}
			out += el('path', {
				d,
				fill: 'none',
				stroke: steel,
				'stroke-width': Math.max(0.6, unit * 0.0016),
				opacity: 0.35
			});
		}

		// Sleepers at equal world spacing, so perspective bunches them toward
		// the horizon; each is a quad across the track with a seeded tone.
		const sleeperCount = Math.round(SLEEPERS * density);
		const bunch = -Math.log(1 - FAR_T) / sleeperCount;
		for (let i = 0; i < sleeperCount; i++) {
			const t = 1 - Math.exp(-i * bunch);
			const halfThick = height * 0.011 * Math.pow(1 - t, 1.1) + 0.3;
			const [cx, cy] = centre(t);
			const [nx, ny] = normal(t);
			// Tangent direction along the track, for the sleeper's thickness.
			const tx = -ny;
			const ty = nx;
			const reach = SLEEPER_REACH * gauge(t);
			const corner = (across: number, along: number): Point => [
				cx + nx * across + tx * along,
				cy + ny * across + ty * along
			];
			const d =
				`M${pt(corner(-reach, -halfThick))}L${pt(corner(reach, -halfThick))}` +
				`L${pt(corner(reach, halfThick))}L${pt(corner(-reach, halfThick))}Z`;
			out += el('path', { d, fill: sleeper, opacity: lerp(0.82, 1, rng()) });
		}

		// Rails as tapered strips so they thin out toward the horizon instead
		// of keeping a constant screen width. Half-width in half-gauges grows
		// slightly with distance to stay visible far away.
		for (const side of [-1, 1] as const) {
			let d = '';
			const samples = 48;
			for (let i = 0; i <= samples; i++) {
				const t = i / samples;
				const halfW = 0.055 + 0.1 * t;
				d += `${i === 0 ? 'M' : 'L'}${pt(at(t, side - halfW))}`;
			}
			for (let i = samples; i >= 0; i--) {
				const t = i / samples;
				const halfW = 0.055 + 0.1 * t;
				d += `L${pt(at(t, side + halfW))}`;
			}
			out += el('path', { d: `${d}Z`, fill: steel });
		}

		// The train, far down the line: wagons stepping away behind the
		// locomotive along the curve, each smaller than the last. Drawn in a
		// frame across the track at that point, leaning slightly into the bend.
		const car = (t: number, isLoco: boolean, opacity: number) => {
			const [cx, cy] = centre(t);
			const [nx, ny] = normal(t);
			const g = gauge(t);
			const halfW = g * 1.45;
			const bodyH = g * (isLoco ? 3.1 : 2.7);
			const baseY = cy + g * 0.35;
			// Local frame: u across the track, v up from the railhead. The car
			// stays mostly upright, leaning only partway with the bend, so it
			// never looks tipped over on a strong curve.
			const lean = Math.atan2(ny, nx) * 0.3;
			const cos = Math.cos(lean);
			const sin = Math.sin(lean);
			const place = (u: number, v: number): Point => [
				cx + cos * u + sin * v,
				baseY + sin * u - cos * v
			];
			let s = '';
			// Bogies at the rail positions.
			for (const side of [-1, 1] as const) {
				const bx = side * g;
				s += el('path', {
					d:
						`M${pt(place(bx - g * 0.34, 0))}L${pt(place(bx + g * 0.34, 0))}` +
						`L${pt(place(bx + g * 0.34, g * 0.42))}L${pt(place(bx - g * 0.34, g * 0.42))}Z`,
					fill: steel,
					opacity
				});
			}
			// Body: a trapezoid narrowing toward the roof, so it reads as a
			// vehicle front in perspective rather than a flat box.
			const shoulder = bodyH * 0.82;
			s += el('path', {
				d:
					`M${pt(place(-halfW, g * 0.3))}L${pt(place(halfW, g * 0.3))}` +
					`L${pt(place(halfW * 0.92, shoulder))}L${pt(place(halfW * 0.78, bodyH))}` +
					`L${pt(place(-halfW * 0.78, bodyH))}L${pt(place(-halfW * 0.92, shoulder))}Z`,
				fill: steel,
				opacity
			});
			// Window band in the background colour, locomotive only; the
			// wagons stay plain silhouettes so the train does not turn stripey.
			const winY = bodyH * 0.72;
			if (isLoco)
				s += el('path', {
					d:
						`M${pt(place(-halfW * 0.8, winY))}L${pt(place(halfW * 0.8, winY))}` +
						`L${pt(place(halfW * 0.76, bodyH * 0.88))}L${pt(place(-halfW * 0.76, bodyH * 0.88))}Z`,
					fill: background,
					opacity: opacity * 0.92
				});
			if (isLoco) {
				// Accent stripe and a single centre headlight.
				s += el('path', {
					d:
						`M${pt(place(-halfW * 0.97, bodyH * 0.34))}L${pt(place(halfW * 0.97, bodyH * 0.34))}` +
						`L${pt(place(halfW * 0.95, bodyH * 0.46))}L${pt(place(-halfW * 0.95, bodyH * 0.46))}Z`,
					fill: accent,
					opacity
				});
				const [hx, hy] = place(0, bodyH * 0.56);
				s += el('circle', { cx: hx, cy: hy, r: Math.max(0.8, g * 0.17), fill: accent });
				// Pantograph diamond on the roof.
				const roofY = bodyH;
				s += el('path', {
					d:
						`M${pt(place(-halfW * 0.42, roofY))}L${pt(place(0, roofY + g * 0.62))}` +
						`L${pt(place(halfW * 0.42, roofY))}M${pt(place(-halfW * 0.3, roofY + g * 0.62))}` +
						`L${pt(place(halfW * 0.3, roofY + g * 0.62))}`,
					fill: 'none',
					stroke: steel,
					'stroke-width': Math.max(0.6, g * 0.09),
					'stroke-linecap': 'round'
				});
			}
			return s;
		};
		// Farthest wagon first so nearer cars overlap it along the curve.
		out += car(trainT + 0.085, false, 0.55);
		out += car(trainT + 0.055, false, 0.72);
		out += car(trainT + 0.028, false, 0.88);
		out += car(trainT, true, 1);

		return out;
	}
};

export default trainTracks;
