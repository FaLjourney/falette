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

/**
 * Bola-bola meleleh menyatu saat berdekatan, seperti lampu lava.
 *
 * Bola disebar sebagai koloni-koloni kecil, bukan satu gugus per warna:
 * tiap koloni berisi satu bola utama plus bola pendamping yang ditaruh di
 * sekitar jarak ambang penyatuan dari induknya. Sebagian pendamping menyatu
 * penuh, sebagian membentuk leher sempit khas metaballs, sebagian lepas
 * jadi gumpalan sendiri — jadi jumlah gumpalan berubah antar-seed dan
 * antar-nilai softness, bukan selalu lima lingkaran.
 */
const metaballs: PatternModule = {
	id: 'metaballs',
	name: 'Metaballs',
	category: 'organic',
	params: { density: DENSITY, size: SIZE, softness: SOFTNESS },
	thumbParams: { density: 12, size: 1.1 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const size = Number(params.size);
		const minDim = Math.min(width, height);
		const unit = minDim * 0.052;
		// Softness menurunkan ambang medan: gumpalan membengkak sedikit dan
		// leher antarbola terbentuk dari jarak yang lebih jauh.
		const threshold = lerp(0.42, 0.12, Number(params.softness));

		// Density menentukan jumlah koloni sekaligus jumlah bola: kira-kira
		// dua bola per koloni, sisanya dibagikan acak (maksimal empat bola
		// per koloni) supaya ukuran koloni ikut bervariasi antar-seed.
		const colonyCount = Math.max(4, Math.round(density / 2));
		const counts = new Array<number>(colonyCount).fill(1);
		for (let rest = density - colonyCount; rest > 0; rest--) {
			let slot = Math.floor(rng() * colonyCount);
			while (counts[slot] >= 4) slot = (slot + 1) % colonyCount;
			counts[slot]++;
		}

		// Pusat koloni di grid bergeser acak (jitter) yang mengikuti aspek
		// kanvas; sel dipilih acak sehingga ada ruang kosong yang berpindah
		// antar-seed, bukan zigzag tetap.
		const cols = Math.max(1, Math.round(Math.sqrt((colonyCount * width) / height)));
		const rows = Math.ceil(colonyCount / cols);
		const cells = Array.from({ length: cols * rows }, (_, i) => i);
		for (let i = cells.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[cells[i], cells[j]] = [cells[j], cells[i]];
		}
		const colorOffset = Math.floor(rng() * COLORS);

		// Jarak antarbola diskalakan akar size, bukan size penuh: menaikkan
		// size membesarkan bola lebih cepat daripada menjauhkan pusatnya,
		// jadi gumpalan ikut makin menyatu, dan sebaliknya saat size kecil.
		const spreadScale = Math.sqrt(size);
		const byColor: Ball[][] = Array.from({ length: COLORS }, () => []);
		for (let colony = 0; colony < colonyCount; colony++) {
			const cellIndex = cells[colony];
			const cx = (((cellIndex % cols) + 0.5 + (rng() - 0.5) * 0.46) / cols) * width;
			const cy = ((Math.floor(cellIndex / cols) + 0.5 + (rng() - 0.5) * 0.46) / rows) * height;
			const balls: (Ball & { radius: number; dir: number })[] = [];
			for (let k = 0; k < counts[colony]; k++) {
				// Bola utama paling besar; pendamping lebih kecil seperti satelit.
				const radius = unit * size * (k === 0 ? 0.9 + rng() * 0.45 : 0.55 + rng() * 0.55);
				if (k === 0) {
					balls.push({ x: cx, y: cy, radius, dir: rng() * Math.PI * 2, reach: radius * 2 });
					continue;
				}
				// Pendamping menempel pada bola terakhir (rantai memanjang)
				// atau kembali ke bola utama (cabang baru).
				const parent = rng() < 0.6 ? balls[balls.length - 1] : balls[0];
				const dir =
					parent === balls[0] && balls.length > 1
						? rng() * Math.PI * 2
						: parent.dir + (rng() - 0.5) * 1.9;
				// Faktor jarak terhadap jumlah jari-jari: di bawah ~1,35 bola
				// menyatu penuh, ~1,4–1,6 membentuk leher, di atasnya lepas.
				// Rentang acak melewati ketiganya; softness menggeser ambangnya.
				const dist = ((parent.radius + radius) / size) * spreadScale * (1.12 + rng() * 0.6);
				balls.push({
					x: parent.x + Math.cos(dir) * dist,
					y: parent.y + Math.sin(dir) * dist,
					radius,
					dir,
					reach: radius * 2
				});
			}
			byColor[(colony + colorOffset) % COLORS].push(...balls);
		}

		const cell = minDim / 110;
		const pad = minDim * 0.3;
		const nx = Math.ceil((width + pad * 2) / cell);
		const ny = Math.ceil((height + pad * 2) / cell);
		let out = el('rect', { width, height, fill: background });
		for (let slot = 0; slot < COLORS; slot++) {
			if (byColor[slot].length === 0) continue;
			const d = contourPath(byColor[slot], threshold, -pad, -pad, cell, nx, ny);
			if (d) out += el('path', { d, fill: colors[slot], 'fill-rule': 'evenodd' });
		}
		return out;
	}
};

export default metaballs;
