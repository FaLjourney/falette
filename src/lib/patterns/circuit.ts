import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 14, step: 1, default: 8 };
const THICKNESS: NumberParamDef = {
	type: 'number',
	min: 0.04,
	max: 0.3,
	step: 0.02,
	default: 0.1
};
const SIZE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
// Delapan arah mata angin: lurus dan diagonal 45°, seperti jalur papan sirkuit.
const DIRS: readonly (readonly [number, number])[] = [
	[1, 0],
	[1, 1],
	[0, 1],
	[-1, 1],
	[-1, 0],
	[-1, -1],
	[0, -1],
	[1, -1]
];

interface Trace {
	points: [number, number][];
	color: string;
}

/** Jalur bersudut 45° dengan pad dan via seperti papan sirkuit. */
const circuit: PatternModule = {
	id: 'circuit',
	name: 'Circuit',
	category: 'retro-digital',
	params: { density: DENSITY, thickness: THICKNESS, size: SIZE },
	// Grid kasar dan pad besar di thumbnail supaya jalurnya terbaca kecil.
	thumbParams: { density: 5, thickness: 0.14, size: 0.75 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const size = Number(params.size);
		// Grid persegi dari sisi pendek: diagonalnya tepat 45° di potret/lanskap.
		const spacing = Math.min(width, height) / density;
		const nx = Math.max(2, Math.floor(width / spacing));
		const ny = Math.max(2, Math.floor(height / spacing));
		const ox = (width - (nx - 1) * spacing) / 2;
		const oy = (height - (ny - 1) * spacing) / 2;
		const traceWidth = Math.max(1, spacing * thickness);
		const padR = Math.max(1.2, spacing * size * 0.22);
		const colorOffset = Math.floor(rng() * COLORS);

		// Seed: urutan titik awal, arah, panjang ruas, dan belokan tiap jalur.
		const starts: [number, number][] = [];
		for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) starts.push([x, y]);
		for (let i = starts.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[starts[i], starts[j]] = [starts[j], starts[i]];
		}

		const visited = new Set<string>();
		const diagonals = new Set<string>();
		const key = (x: number, y: number) => `${x},${y}`;
		// Diagonal lawan di sel yang sama akan bersilangan; tolak langkahnya.
		const diagKey = (x: number, y: number, dx: number, dy: number) =>
			`${Math.min(x, x + dx)},${Math.min(y, y + dy)},${dx * dy}`;
		const canStep = (x: number, y: number, dx: number, dy: number) => {
			const px = x + dx;
			const py = y + dy;
			if (px < 0 || px >= nx || py < 0 || py >= ny || visited.has(key(px, py))) return false;
			if (
				dx !== 0 &&
				dy !== 0 &&
				diagonals.has(`${Math.min(x, x + dx)},${Math.min(y, y + dy)},${-dx * dy}`)
			)
				return false;
			return true;
		};

		const target = Math.min(30, Math.max(6, Math.round((nx * ny) / 12)));
		const traces: Trace[] = [];
		for (const start of starts) {
			if (traces.length >= target) break;
			if (visited.has(key(start[0], start[1]))) continue;
			visited.add(key(start[0], start[1]));
			const points: [number, number][] = [start];
			let [x, y] = start;
			let dir = Math.floor(rng() * 8);
			const segments = 2 + Math.floor(rng() * 3);
			for (let seg = 0; seg < segments; seg++) {
				const want = 1 + Math.floor(rng() * 3);
				// Belokan hanya 0/45/90° dari arah sebelumnya, urutan acak dari seed;
				// pilih yang ruasnya paling panjang supaya jalur tidak cepat buntu.
				const offsets = [0, 1, -1, 2, -2];
				for (let i = offsets.length - 1; i > 0; i--) {
					const j = Math.floor(rng() * (i + 1));
					[offsets[i], offsets[j]] = [offsets[j], offsets[i]];
				}
				let best: { dir: number; run: number } | null = null;
				for (const offset of offsets) {
					const cand = (dir + offset + 8) % 8;
					const [dx, dy] = DIRS[cand];
					let run = 0;
					let cx = x;
					let cy = y;
					while (run < want && canStep(cx, cy, dx, dy)) {
						cx += dx;
						cy += dy;
						run++;
					}
					if (run > 0 && (best === null || run > best.run)) best = { dir: cand, run };
					if (best !== null && best.run === want) break;
				}
				if (best === null) break;
				const [dx, dy] = DIRS[best.dir];
				for (let s = 0; s < best.run; s++) {
					if (dx !== 0 && dy !== 0) diagonals.add(diagKey(x, y, dx, dy));
					x += dx;
					y += dy;
					visited.add(key(x, y));
				}
				dir = best.dir;
				points.push([x, y]);
			}
			if (points.length < 2) continue;
			traces.push({
				points,
				color: colors[(traces.length + colorOffset) % COLORS]
			});
		}

		const px = (p: [number, number]) => ox + p[0] * spacing;
		const py = (p: [number, number]) => oy + p[1] * spacing;
		let out = el('rect', { width, height, fill: background });
		for (const trace of traces) {
			const d = trace.points
				.map((p, i) => `${i === 0 ? 'M' : 'L'}${num(px(p))} ${num(py(p))}`)
				.join(' ');
			out += el('path', {
				d,
				fill: 'none',
				stroke: trace.color,
				'stroke-width': traceWidth,
				'stroke-linecap': 'square',
				'stroke-linejoin': 'bevel'
			});
		}
		// Pad berlubang di kedua ujung, via kecil di tiap tekukan.
		for (const trace of traces) {
			for (let i = 1; i < trace.points.length - 1; i++) {
				out += el('circle', {
					cx: px(trace.points[i]),
					cy: py(trace.points[i]),
					r: Math.max(traceWidth * 0.8, padR * 0.45),
					fill: trace.color
				});
			}
			for (const end of [trace.points[0], trace.points[trace.points.length - 1]]) {
				out += el('circle', { cx: px(end), cy: py(end), r: padR, fill: trace.color });
				out += el('circle', {
					cx: px(end),
					cy: py(end),
					r: padR * 0.45,
					fill: background
				});
			}
		}
		return out;
	}
};

export default circuit;
