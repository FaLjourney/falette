import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 5, max: 30, step: 1, default: 15 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.4, step: 0.05, default: 1 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

type Pt = [number, number];
interface Ball {
	x: number;
	y: number;
	/** Jangkauan medan; kontribusi nol di luar jarak ini. */
	reach: number;
}

// Segmen marching squares per kasus sudut (bit: kiri-atas 1, kanan-atas 2,
// kanan-bawah 4, kiri-bawah 8; sisi: atas 0, kanan 1, bawah 2, kiri 3).
// Kasus pelana 5 dan 10 diputuskan dari nilai tengah sel.
const SEGMENTS: readonly (readonly (readonly [number, number])[])[] = [
	[],
	[[3, 0]],
	[[0, 1]],
	[[3, 1]],
	[[1, 2]],
	[],
	[[0, 2]],
	[[2, 3]],
	[[2, 3]],
	[[0, 2]],
	[],
	[[1, 2]],
	[[3, 1]],
	[[0, 1]],
	[[3, 0]],
	[]
];

/**
 * Kontur iso medan bola-bola satu warna sebagai satu path tertutup.
 * Grid dilebihkan ke luar kanvas supaya gumpalan yang menyentuh tepi
 * tetap tertutup di luar layar dan terpotong viewport dengan bersih.
 */
function contourPath(
	balls: readonly Ball[],
	threshold: number,
	x0: number,
	y0: number,
	cell: number,
	nx: number,
	ny: number
): string {
	const stride = nx + 1;
	const values = new Float32Array(stride * (ny + 1));
	for (let j = 0; j <= ny; j++) {
		const y = y0 + j * cell;
		for (let i = 0; i <= nx; i++) {
			const x = x0 + i * cell;
			let field = 0;
			for (const ball of balls) {
				const dx = x - ball.x;
				const dy = y - ball.y;
				const d2 = dx * dx + dy * dy;
				const r2 = ball.reach * ball.reach;
				if (d2 < r2) {
					const q = 1 - d2 / r2;
					field += q * q;
				}
			}
			values[j * stride + i] = field;
		}
	}

	// Titik potong sisi di-cache per sisi grid, jadi sel bertetangga berbagi
	// objek titik yang sama dan segmen bisa dijahit jadi lingkaran utuh.
	const hEdges = new Map<number, Pt>();
	const vEdges = new Map<number, Pt>();
	const hEdge = (i: number, j: number): Pt => {
		const key = j * stride + i;
		let pt = hEdges.get(key);
		if (!pt) {
			const va = values[key];
			const t = (threshold - va) / (values[key + 1] - va);
			pt = [x0 + (i + t) * cell, y0 + j * cell];
			hEdges.set(key, pt);
		}
		return pt;
	};
	const vEdge = (i: number, j: number): Pt => {
		const key = j * stride + i;
		let pt = vEdges.get(key);
		if (!pt) {
			const va = values[key];
			const t = (threshold - va) / (values[key + stride] - va);
			pt = [x0 + i * cell, y0 + (j + t) * cell];
			vEdges.set(key, pt);
		}
		return pt;
	};
	const edgePoint = (edge: number, i: number, j: number): Pt =>
		edge === 0
			? hEdge(i, j)
			: edge === 1
				? vEdge(i + 1, j)
				: edge === 2
					? hEdge(i, j + 1)
					: vEdge(i, j);

	const segments: [Pt, Pt][] = [];
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const a = values[j * stride + i];
			const b = values[j * stride + i + 1];
			const c = values[(j + 1) * stride + i + 1];
			const d = values[(j + 1) * stride + i];
			const code =
				(a >= threshold ? 1 : 0) |
				(b >= threshold ? 2 : 0) |
				(c >= threshold ? 4 : 0) |
				(d >= threshold ? 8 : 0);
			let pairs = SEGMENTS[code];
			if (code === 5 || code === 10) {
				const joined = (a + b + c + d) / 4 >= threshold;
				// Tengah ikut terisi: dua sudut terisi tersambung lewat tengah,
				// jadi batasnya mengelilingi dua sudut kosong (dan sebaliknya).
				pairs =
					joined === (code === 5)
						? [
								[0, 1],
								[2, 3]
							]
						: [
								[3, 0],
								[1, 2]
							];
			}
			for (const [e1, e2] of pairs) segments.push([edgePoint(e1, i, j), edgePoint(e2, i, j)]);
		}
	}

	// Jahit segmen yang berbagi titik ujung menjadi lingkaran-lingkaran.
	const touching = new Map<Pt, number[]>();
	segments.forEach(([p, q], index) => {
		for (const pt of [p, q]) {
			const list = touching.get(pt);
			if (list) list.push(index);
			else touching.set(pt, [index]);
		}
	});
	const used = new Uint8Array(segments.length);
	let d = '';
	for (let s = 0; s < segments.length; s++) {
		if (used[s]) continue;
		used[s] = 1;
		const start = segments[s][0];
		const loop: Pt[] = [start, segments[s][1]];
		let current = segments[s][1];
		while (current !== start) {
			const next = (touching.get(current) ?? []).find((index) => !used[index]);
			if (next === undefined) break;
			used[next] = 1;
			const [p, q] = segments[next];
			current = p === current ? q : p;
			if (current !== start) loop.push(current);
		}
		if (loop.length >= 3) {
			d += `M${loop.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
		}
	}
	return d;
}

/** Bola-bola meleleh menyatu saat berdekatan, seperti lampu lava. */
const metaballs: PatternModule = {
	id: 'metaballs',
	name: 'Metaballs',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const minDim = Math.min(width, height);
		const baseRadius = minDim * 0.055 * Number(params.size);
		// Softness menurunkan ambang medan: gumpalan membengkak sedikit dan
		// leher antarbola terbentuk dari jarak yang lebih jauh.
		const threshold = lerp(0.42, 0.12, Number(params.softness));

		// Seed: putaran warna, letak lima gugus, lalu bola di tiap gugus.
		const colorOffset = Math.floor(rng() * COLORS);
		const counts = new Array<number>(COLORS).fill(Math.floor(density / COLORS));
		for (let k = 0; k < density % COLORS; k++) counts[(colorOffset + k) % COLORS]++;

		const landscape = width >= height;
		const clusters: { color: string; balls: Ball[] }[] = [];
		for (let slot = 0; slot < COLORS; slot++) {
			// Gugus berjajar di sepanjang sumbu panjang, berselang-seling
			// melintang, supaya potret dan lanskap sama-sama terisi.
			const along = (slot + 0.5) / COLORS + (rng() - 0.5) * 0.07;
			const across = (slot % 2 === 0 ? 0.34 : 0.66) + (rng() - 0.5) * 0.14;
			const cx = (landscape ? along : across) * width;
			const cy = (landscape ? across : along) * height;
			const count = counts[slot];
			const spread = baseRadius * 1.05 * Math.sqrt(count / 3);
			const balls: Ball[] = [];
			for (let k = 0; k < count; k++) {
				const angle = rng() * Math.PI * 2;
				const dist = k === 0 ? 0 : Math.sqrt(rng()) * spread;
				if (k === 0) rng();
				const radius = baseRadius * (0.75 + rng() * 0.6);
				balls.push({
					x: cx + Math.cos(angle) * dist,
					y: cy + Math.sin(angle) * dist,
					reach: radius * 2
				});
			}
			clusters.push({ color: colors[(slot + colorOffset) % COLORS], balls });
		}

		const cell = minDim / 110;
		const pad = minDim * 0.3;
		const nx = Math.ceil((width + pad * 2) / cell);
		const ny = Math.ceil((height + pad * 2) / cell);
		let out = el('rect', { width, height, fill: background });
		for (const { color, balls } of clusters) {
			const d = contourPath(balls, threshold, -pad, -pad, cell, nx, ny);
			if (d) out += el('path', { d, fill: color, 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default metaballs;
