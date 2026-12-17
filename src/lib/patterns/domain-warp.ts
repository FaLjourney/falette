import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 4, step: 0.25, default: 2 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 3, step: 0.1, default: 1.4 };
const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 18, step: 1, default: 10 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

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

/** Douglas–Peucker satu rantai terbuka; titik ujung selalu dipertahankan. */
function simplifyChain(points: Pt[], epsilon: number): Pt[] {
	if (points.length <= 2) return points;
	const keep = new Uint8Array(points.length);
	keep[0] = keep[points.length - 1] = 1;
	const stack: [number, number][] = [[0, points.length - 1]];
	while (stack.length) {
		const [lo, hi] = stack.pop() as [number, number];
		const [ax, ay] = points[lo];
		const [bx, by] = points[hi];
		const dx = bx - ax;
		const dy = by - ay;
		const len = Math.hypot(dx, dy);
		let farthest = -1;
		let farthestDist = epsilon;
		for (let i = lo + 1; i < hi; i++) {
			const [px, py] = points[i];
			const dist =
				len === 0
					? Math.hypot(px - ax, py - ay)
					: Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
			if (dist > farthestDist) {
				farthestDist = dist;
				farthest = i;
			}
		}
		if (farthest > 0) {
			keep[farthest] = 1;
			stack.push([lo, farthest], [farthest, hi]);
		}
	}
	return points.filter((_, i) => keep[i]);
}

/** Sederhanakan lingkaran tertutup: belah di titik terjauh dari titik awal. */
function simplifyLoop(loop: Pt[], epsilon: number): Pt[] {
	if (loop.length < 4) return loop;
	let split = 0;
	let splitDist = -1;
	for (let i = 1; i < loop.length; i++) {
		const dist = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2;
		if (dist > splitDist) {
			splitDist = dist;
			split = i;
		}
	}
	const head = simplifyChain(loop.slice(0, split + 1), epsilon);
	const tail = simplifyChain([...loop.slice(split), loop[0]], epsilon);
	const merged = [...head, ...tail.slice(1, -1)];
	return merged.length >= 3 ? merged : loop;
}

/**
 * Kontur iso semua ambang pita (band/layers) sebagai path tertutup per pita,
 * wilayah nilai >= ambang, dalam satu lintasan grid. `values` grid sampel
 * yang dilebihkan dua sel ke luar kanvas dengan cincin terluar di bawah semua
 * ambang, jadi wilayah yang menyentuh tepi tetap tertutup di luar layar dan
 * terpotong viewport dengan bersih. Titik potong diinterpolasi linear antar
 * sampel, jadi tepi pita miring halus mengikuti medan, bukan tangga per sel.
 */
function contourPaths(
	values: Float32Array,
	stride: number,
	layers: number,
	cellW: number,
	cellH: number
): string[] {
	const nx = stride - 1;
	const ny = values.length / stride - 1;
	// Per pita: segmen plus cache titik potong sisi, supaya sel bertetangga
	// berbagi objek titik yang sama dan segmen bisa dijahit jadi lingkaran.
	const bands = Array.from({ length: layers - 1 }, () => ({
		segments: [] as [Pt, Pt][],
		hEdges: new Map<number, Pt>(),
		vEdges: new Map<number, Pt>()
	}));
	const edgePoint = (band: number, threshold: number, edge: number, i: number, j: number): Pt => {
		const state = bands[band - 1];
		if (edge === 0 || edge === 2) {
			const jj = edge === 0 ? j : j + 1;
			const key = jj * stride + i;
			let pt = state.hEdges.get(key);
			if (!pt) {
				const va = values[key];
				const t = (threshold - va) / (values[key + 1] - va);
				pt = [(i + t - 1.5) * cellW, (jj - 1.5) * cellH];
				state.hEdges.set(key, pt);
			}
			return pt;
		}
		const ii = edge === 1 ? i + 1 : i;
		const key = j * stride + ii;
		let pt = state.vEdges.get(key);
		if (!pt) {
			const va = values[key];
			const t = (threshold - va) / (values[key + stride] - va);
			pt = [(ii - 1.5) * cellW, (j + t - 1.5) * cellH];
			state.vEdges.set(key, pt);
		}
		return pt;
	};

	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const a = values[j * stride + i];
			const b = values[j * stride + i + 1];
			const c = values[(j + 1) * stride + i + 1];
			const d = values[(j + 1) * stride + i];
			// Hanya ambang di antara nilai sudut terendah dan tertinggi yang
			// memotong sel ini; sisanya wilayah utuh di dalam/luar.
			const lo = Math.min(a, b, c, d);
			const hi = Math.max(a, b, c, d);
			const kStart = Math.max(1, Math.floor(lo * layers) + 1);
			const kEnd = Math.min(layers - 1, Math.floor(hi * layers));
			for (let band = kStart; band <= kEnd; band++) {
				const threshold = band / layers;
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
				for (const [e1, e2] of pairs) {
					bands[band - 1].segments.push([
						edgePoint(band, threshold, e1, i, j),
						edgePoint(band, threshold, e2, i, j)
					]);
				}
			}
		}
	}

	// Jahit segmen yang berbagi titik ujung menjadi lingkaran-lingkaran,
	// lalu sederhanakan: simpangan maks ~0,25 sel dari kontur sampel
	// (0,4 sel pada pita sangat banyak, yang konturnya jauh lebih rapat),
	// tak kasatmata, tapi titik path jauh lebih sedikit.
	const minCell = Math.min(cellW, cellH);
	const epsilon = (layers > 12 ? 0.4 : 0.25) * minCell;
	const tiny = (layers > 12 ? 1.6 : 1.1) * minCell;
	return bands.map(({ segments }) => {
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
			if (loop.length < 3) continue;
			// Pulau/lubang mungil di bawah ~1 sel cuma bintik beberapa px di
			// ekspor dan membengkakkan path pada parameter ekstrem; buang.
			let minX = Infinity;
			let maxX = -Infinity;
			let minY = Infinity;
			let maxY = -Infinity;
			for (const [x, y] of loop) {
				if (x < minX) minX = x;
				if (x > maxX) maxX = x;
				if (y < minY) minY = y;
				if (y > maxY) maxY = y;
			}
			if (maxX - minX < tiny && maxY - minY < tiny) continue;
			const points = simplifyLoop(loop, epsilon);
			d += `M${points.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}Z`;
		}
		return d;
	});
}

/** Noise dibengkokkan noise lain dua kali, seperti cat cair atau asap. */
const domainWarp: PatternModule = {
	id: 'domain-warp',
	name: 'Domain Warp',
	category: 'organic',
	params: { frequency: FREQUENCY, amplitude: AMPLITUDE, layers: LAYERS },
	// Fitur lebih besar dan pita lebih sedikit supaya pusarannya terbaca kecil.
	thumbParams: { frequency: 1.5, layers: 7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const frequency = Number(params.frequency);
		const amplitude = Number(params.amplitude);
		const layers = Math.round(Number(params.layers));

		// Seed: kunci hash kisi dan geseran medan, supaya tiap seed pusaran baru.
		const seed = Math.floor(rng() * 0x7fffffff);
		const offsetX = rng() * 64;
		const offsetY = rng() * 64;

		// Value noise: nilai acak deterministik di titik kisi, diinterpolasi halus.
		const hash = (x: number, y: number) => {
			let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
			h = Math.imul(h ^ (h >>> 13), 1274126177);
			return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
		};
		const noise = (x: number, y: number) => {
			const x0 = Math.floor(x);
			const y0 = Math.floor(y);
			const fx = smooth(x - x0);
			const fy = smooth(y - y0);
			return lerp(
				lerp(hash(x0, y0), hash(x0 + 1, y0), fx),
				lerp(hash(x0, y0 + 1), hash(x0 + 1, y0 + 1), fx),
				fy
			);
		};
		// Tiga oktaf: bentuk besar dari oktaf pertama, rincian dari sisanya.
		const fbm = (x: number, y: number) => {
			let sum = 0;
			let amp = 0.5;
			let px = x;
			let py = y;
			for (let octave = 0; octave < 3; octave++) {
				sum += amp * noise(px, py);
				px = px * 2.03 + 17.3;
				py = py * 2.03 + 9.1;
				amp *= 0.5;
			}
			return sum / 0.875;
		};
		// Bengkokan ganda: q menggeser r, r menggeser titik sampel akhir.
		const field = (x: number, y: number) => {
			const qx = fbm(x, y) - 0.5;
			const qy = fbm(x + 5.2, y + 1.3) - 0.5;
			const rx = fbm(x + amplitude * qx + 1.7, y + amplitude * qy + 9.2) - 0.5;
			const ry = fbm(x + amplitude * qx + 8.3, y + amplitude * qy + 2.8) - 0.5;
			return fbm(x + amplitude * rx, y + amplitude * ry);
		};

		// Pita warna bolak-balik latar -> warna terakhir -> latar, jadi
		// lapisan bertumpuk tanpa lompatan kasar di ujung palet.
		const stops = [background, ...colors];
		const period = 2 * (stops.length - 1);
		const stopAt = (band: number) => {
			const idx = band % period;
			return idx < stops.length ? idx : period - idx;
		};

		// Grid sampel mengikuti ukuran keluaran: sel ~8px di sisi terpanjang,
		// dibatasi 120–240 sel supaya thumbnail tetap terbaca dan ekspor besar
		// tak meledak. Kontur diinterpolasi antar sampel, jadi sel 10px pun
		// tepinya halus, bukan tangga 20px seperti rect per sel dulu.
		const grid = clamp(Math.round(Math.max(width, height) / 8), 120, 240);
		const cell = Math.max(width, height) / grid;
		const cols = Math.max(1, Math.ceil(width / cell));
		const rows = Math.max(1, Math.ceil(height / cell));
		const cellW = width / cols;
		const cellH = height / rows;
		const short = Math.min(width, height);

		// Sampel medan di pusat sel, dilebihkan satu sel nyata ke tiap sisi
		// (medan terdefinisi di luar kanvas) plus cincin terluar -1 di bawah
		// semua ambang; sampel (i, j) duduk di ((i-1,5) sel, (j-1,5) sel).
		const stride = cols + 4;
		const values = new Float32Array(stride * (rows + 4)).fill(-1);
		for (let j = 1; j < rows + 3; j++) {
			const py = ((j - 1.5) * cellH * frequency) / short + offsetY;
			for (let i = 1; i < cols + 3; i++) {
				const px = ((i - 1.5) * cellW * frequency) / short + offsetX;
				// fbm berkumpul di sekitar 0,5; rentang ini memakai seluruh palet.
				values[j * stride + i] = clamp((field(px, py) - 0.24) / 0.52, 0, 1);
			}
		}

		// Tumpuk wilayah nilai >= ambang pita dari bawah ke atas: pita teratas
		// yang menutupi titik adalah pitanya, persis pembagian pita semula,
		// termasuk pita berwarna latar yang harus menimpa pita di bawahnya.
		let out = el('rect', { width, height, fill: background });
		const paths = contourPaths(values, stride, layers, cellW, cellH);
		for (let band = 1; band < layers; band++) {
			const d = paths[band - 1];
			if (d) out += el('path', { d, fill: stops[stopAt(band)], 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default domainWarp;
