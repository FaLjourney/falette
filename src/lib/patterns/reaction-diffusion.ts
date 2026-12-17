import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.7, max: 1.7, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };
const DENSITY: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
// Ambang pita warna sebagai fraksi konsentrasi V maksimum: pita terluar
// colors[0], inti colors[4], di bawah ambang pertama latar yang tampil.
const BANDS = [0.26, 0.42, 0.57, 0.71, 0.84];
// Iterasi Gray-Scott; dari benih tersebar pola sudah terbentuk di ~350,
// 500 memberi belang yang matang tanpa membuat thumbnail lambat.
const STEPS = 500;

type Pt = [number, number];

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
 * Kontur iso satu ambang konsentrasi sebagai satu path tertutup.
 * `values` adalah grid sampel V yang sudah dilebihkan dua sel ke luar
 * kanvas dengan cincin terluar nol, jadi belang yang menyentuh tepi tetap
 * tertutup di luar layar dan terpotong viewport dengan bersih.
 */
function contourPath(
	values: Float32Array,
	stride: number,
	threshold: number,
	cellW: number,
	cellH: number
): string {
	const nx = stride - 1;
	const ny = values.length / stride - 1;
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
			pt = [(i + t - 1.5) * cellW, (j - 1.5) * cellH];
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
			pt = [(i - 1.5) * cellW, (j + t - 1.5) * cellH];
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
			// Buang titik yang terlalu rapat dengan titik terakhir yang
			// disimpan; bentuk tak berubah kasatmata, path jauh lebih ringkas.
			const minDist2 = (0.45 * Math.min(cellW, cellH)) ** 2;
			const kept: Pt[] = [loop[0]];
			for (const pt of loop.slice(1)) {
				const [lx, ly] = kept[kept.length - 1];
				if ((pt[0] - lx) ** 2 + (pt[1] - ly) ** 2 >= minDist2) kept.push(pt);
			}
			const points = kept.length >= 3 ? kept : loop;
			d += `M${points.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
		}
	}
	return d;
}

/**
 * Two chemicals reacting and spreading (Gray-Scott) into animal-skin
 * spots and stripes; spread slides the feed/kill rates from isolated
 * spots through worms to a labyrinth.
 */
const reactionDiffusion: PatternModule = {
	id: 'reaction-diffusion',
	name: 'Reaction Diffusion',
	category: 'organic',
	params: { size: SIZE, spread: SPREAD, density: DENSITY },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const spread = Number(params.spread);
		const density = Number(params.density);

		// Grid simulasi: sel kira-kira persegi, tiap sisi dibatasi 110.
		// Size besar = grid kasar = belang besar.
		const base = 64 / size;
		const aspect = Math.sqrt(width / height);
		const cols = Math.min(110, Math.max(16, Math.round(base * aspect)));
		const rows = Math.min(110, Math.max(16, Math.round(base / aspect)));

		let u = new Float32Array(cols * rows).fill(1);
		let v = new Float32Array(cols * rows);
		let uNext = new Float32Array(cols * rows);
		let vNext = new Float32Array(cols * rows);

		// Seed: tetesan zat V di kisi berjitter; density merapatkan kisinya.
		const spacing = 15 - 8 * density;
		for (let gy = spacing / 2; gy < rows; gy += spacing) {
			for (let gx = spacing / 2; gx < cols; gx += spacing) {
				if (rng() < 0.12) continue;
				const cx = gx + (rng() - 0.5) * 0.9 * spacing;
				const cy = gy + (rng() - 0.5) * 0.9 * spacing;
				const radius = 1.6 + rng() * 1.6;
				const r2 = radius * radius;
				for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
					for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
						const dx = x - cx;
						const dy = y - cy;
						if (dx * dx + dy * dy >= r2) continue;
						const wrapped = (((y % rows) + rows) % rows) * cols + (((x % cols) + cols) % cols);
						u[wrapped] = 0.5;
						v[wrapped] = 0.25;
					}
				}
			}
		}

		// Gray-Scott: spread menggeser feed/kill dari rezim bintik
		// (F 0,030, k 0,062) ke labirin (F 0,029, k 0,057). Laplacian
		// 9-titik dan tepi toroidal supaya belang tak mati di perbatasan.
		const feed = 0.03 - 0.001 * spread;
		const feedKill = feed + 0.062 - 0.005 * spread;
		for (let step = 0; step < STEPS; step++) {
			for (let y = 0; y < rows; y++) {
				const yu = (y === 0 ? rows - 1 : y - 1) * cols;
				const yc = y * cols;
				const yd = (y === rows - 1 ? 0 : y + 1) * cols;
				for (let x = 0; x < cols; x++) {
					const xl = x === 0 ? cols - 1 : x - 1;
					const xr = x === cols - 1 ? 0 : x + 1;
					const i = yc + x;
					const cu = u[i];
					const cv = v[i];
					const lapU =
						-cu +
						0.2 * (u[yu + x] + u[yd + x] + u[yc + xl] + u[yc + xr]) +
						0.05 * (u[yu + xl] + u[yu + xr] + u[yd + xl] + u[yd + xr]);
					const lapV =
						-cv +
						0.2 * (v[yu + x] + v[yd + x] + v[yc + xl] + v[yc + xr]) +
						0.05 * (v[yu + xl] + v[yu + xr] + v[yd + xl] + v[yd + xr]);
					const reaction = cu * cv * cv;
					uNext[i] = cu + 0.2097 * lapU - reaction + feed * (1 - cu);
					vNext[i] = cv + 0.105 * lapV + reaction - feedKill * cv;
				}
			}
			[u, uNext] = [uNext, u];
			[v, vNext] = [vNext, v];
		}

		let out = el('rect', { width, height, fill: background });
		let vMax = 0;
		for (const value of v) if (value > vMax) vMax = value;
		if (vMax <= 0) return out;

		// Sampel V dilebihkan dua sel ke tiap sisi untuk marching squares;
		// sampel (i, j) duduk di ((i-1,5) sel, (j-1,5) sel). Cincin dalam
		// mereplikasi nilai tepi, cincin terluar nol supaya kontur belang
		// yang menyentuh tepi menutup di luar kanvas, bukan terpotong.
		const stride = cols + 4;
		const values = new Float32Array(stride * (rows + 4));
		for (let j = 1; j < rows + 3; j++) {
			const sy = Math.min(rows - 1, Math.max(0, j - 2));
			for (let i = 1; i < cols + 3; i++) {
				const sx = Math.min(cols - 1, Math.max(0, i - 2));
				values[j * stride + i] = v[sy * cols + sx];
			}
		}
		const cellW = width / cols;
		const cellH = height / rows;
		for (let band = 0; band < COLORS; band++) {
			const d = contourPath(values, stride, BANDS[band] * vMax, cellW, cellH);
			if (d) out += el('path', { d, fill: colors[band], 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default reactionDiffusion;
