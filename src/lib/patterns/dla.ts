import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 0.15, max: 0.85, step: 0.05, default: 0.45 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.6, max: 1.6, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.35 };

const COLORS = 5;
// Sisi terpanjang grid; sisi lain mengikuti rasio kanvas. Grid tak pernah
// lebih besar dari 112x112 berapa pun ukuran ekspornya.
const GRID = 112;
// Fraksi sel grid yang terisi pada density 1; klaster DLA memang jarang
// (dimensi fraktal ~1,7), jadi angka kecil pun sudah mencapai tepi.
const FILL = 0.16;
const MAX_PARTICLES = 2600;
const MAX_WALK_STEPS = 700;
// Arah jalan partikel: 8 arah, tapi menempel hanya bila bersebelahan
// tegak (4 arah), supaya cabang tetap ramping dan bercabang.
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
// Sel dalam radius 4 dari klaster ditandai "dekat": partikel di luarnya
// melangkah 3 sel sekaligus (first-passage), di dalamnya selangkah demi
// selangkah. Tanpa ini partikel membuang ribuan langkah di ruang kosong.
const NEAR: [number, number][] = [];
for (let dy = -4; dy <= 4; dy++)
	for (let dx = -4; dx <= 4; dx++) if (dx * dx + dy * dy <= 16) NEAR.push([dx, dy]);

/**
 * Diffusion-limited aggregation: partikel melayang acak lalu menempel pada
 * klaster, tumbuh jadi percabangan seperti koral atau kristal es.
 * density mengatur jumlah partikel, spread menyebar benih dari satu kristal
 * tengah menjadi beberapa koloni, thickness menebalkan cabang.
 */
const dla: PatternModule = {
	id: 'dla',
	name: 'DLA',
	category: 'organic',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Satu klaster tebal di thumbnail supaya percabangannya terbaca kecil.
	thumbParams: { density: 0.4, thickness: 1.4, spread: 0.15 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		const longSide = Math.max(width, height);
		const cols = Math.max(16, Math.min(GRID, Math.round((GRID * width) / longSide)));
		const rows = Math.max(16, Math.min(GRID, Math.round((GRID * height) / longSide)));
		const cellW = width / cols;
		const cellH = height / rows;
		const cell = Math.min(cellW, cellH);
		const cx = (cols - 1) / 2;
		const cy = (rows - 1) / 2;

		// Seed: putaran urutan warna, lalu sudut dan jarak tiap benih satelit.
		// Selalu digambar lima pasang supaya mengubah spread tidak menggeser
		// urutan acak pertumbuhan.
		const colorOffset = Math.floor(rng() * COLORS);
		const satellites = Array.from({ length: 5 }, () => ({
			angle: rng() * Math.PI * 2,
			jitter: 0.75 + rng() * 0.45
		}));
		const seedCount = 1 + Math.round(spread * 5);
		const ring = spread * 0.24 * Math.min(cols, rows);
		const clampX = (x: number) => Math.max(1, Math.min(cols - 2, x));
		const clampY = (y: number) => Math.max(1, Math.min(rows - 2, y));
		const seeds = [{ x: Math.round(cx), y: Math.round(cy) }];
		for (const sat of satellites.slice(0, seedCount - 1)) {
			seeds.push({
				x: clampX(Math.round(cx + Math.cos(sat.angle) * ring * sat.jitter)),
				y: clampY(Math.round(cy + Math.sin(sat.angle) * ring * sat.jitter))
			});
		}

		const occupied = new Uint8Array(cols * rows);
		// Sel kosong yang bersebelahan tegak dengan klaster: tempat menempel.
		const frontier = new Uint8Array(cols * rows);
		const near = new Uint8Array(cols * rows);
		const px: number[] = [];
		const py: number[] = [];
		// Jarak tiap partikel ke benih terdekat, untuk warna inti-ke-ujung.
		const pd: number[] = [];
		let rMax = 0;
		let dMax = 1;
		const addParticle = (x: number, y: number) => {
			if (occupied[y * cols + x]) return false;
			occupied[y * cols + x] = 1;
			frontier[y * cols + x] = 0;
			px.push(x);
			py.push(y);
			let d = Infinity;
			for (const seed of seeds) d = Math.min(d, Math.hypot(x - seed.x, y - seed.y));
			pd.push(d);
			dMax = Math.max(dMax, d);
			rMax = Math.max(rMax, Math.hypot(x - cx, y - cy));
			if (x > 0 && !occupied[y * cols + x - 1]) frontier[y * cols + x - 1] = 1;
			if (x < cols - 1 && !occupied[y * cols + x + 1]) frontier[y * cols + x + 1] = 1;
			if (y > 0 && !occupied[(y - 1) * cols + x]) frontier[(y - 1) * cols + x] = 1;
			if (y < rows - 1 && !occupied[(y + 1) * cols + x]) frontier[(y + 1) * cols + x] = 1;
			for (const [dx, dy] of NEAR) {
				const nx = x + dx;
				const ny = y + dy;
				if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) near[ny * cols + nx] = 1;
			}
			return true;
		};
		for (const seed of seeds) addParticle(seed.x, seed.y);

		const target = Math.min(
			MAX_PARTICLES,
			Math.max(seeds.length, Math.round(density * FILL * cols * rows))
		);
		// Anggaran langkah total: batas tegas supaya thumbnail tetap cepat
		// berapa pun seed-nya; biasanya target tercapai jauh sebelumnya.
		let budget = target * 900;
		let attempts = 0;
		while (px.length < target && attempts < target * 14 && budget > 0) {
			attempts++;
			// Partikel lahir di cincin sedikit di luar jangkauan klaster,
			// seperti DLA klasik. Bila cincinnya melewati tepi grid pada
			// arah itu, ia lahir tepat di dalam tepi, jadi pertumbuhan
			// memanjang mengikuti sisi panjang kanvas.
			let x = -1;
			let y = -1;
			for (let t = 0; t < 8 && x < 0; t++) {
				const angle = rng() * Math.PI * 2;
				const ca = Math.cos(angle);
				const sa = Math.sin(angle);
				const edgeX = ca > 0 ? (cols - 1 - cx) / ca : ca < 0 ? -cx / ca : Infinity;
				const edgeY = sa > 0 ? (rows - 1 - cy) / sa : sa < 0 ? -cy / sa : Infinity;
				const edge = Math.min(edgeX, edgeY);
				const radius = Math.min(rMax + 2 + rng() * 3, Math.max(2, edge - 1 - rng() * 2));
				const sx = Math.round(cx + ca * radius);
				const sy = Math.round(cy + sa * radius);
				if (sx >= 0 && sx < cols && sy >= 0 && sy < rows && !occupied[sy * cols + sx]) {
					x = sx;
					y = sy;
				}
			}
			if (x < 0) continue;
			const kill = rMax + 12;
			const kill2 = kill * kill;
			for (let step = 0; step < MAX_WALK_STEPS && budget > 0; step++) {
				budget--;
				if (frontier[y * cols + x]) {
					addParticle(x, y);
					break;
				}
				const dir = Math.floor(rng() * 8);
				const stride = near[y * cols + x] ? 1 : 3;
				x += DX[dir] * stride;
				y += DY[dir] * stride;
				if (x < 0 || x >= cols || y < 0 || y >= rows) break;
				const dx = x - cx;
				const dy = y - cy;
				if (dx * dx + dy * dy > kill2) break;
			}
		}

		// Semua lingkaran sewarna digabung jadi satu path: elemen selalu
		// paling banyak enam berapa pun partikelnya.
		const paths: string[] = Array.from({ length: COLORS }, () => '');
		const baseR = cell * 0.55 * thickness;
		for (let i = 0; i < px.length; i++) {
			// Seed: geseran dan ukuran tiap partikel sedikit diacak supaya
			// cabang tidak terasa kisi piksel.
			const jx = (rng() * 2 - 1) * cell * 0.12;
			const jy = (rng() * 2 - 1) * cell * 0.12;
			const r = baseR * (0.85 + rng() * 0.3);
			const x = (px[i] + 0.5) * cellW + jx;
			const y = (py[i] + 0.5) * cellH + jy;
			const band = Math.min(COLORS - 1, Math.floor(Math.pow(pd[i] / dMax, 0.75) * COLORS));
			paths[(band + colorOffset) % COLORS] +=
				`M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0` +
				`a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0Z`;
		}
		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < COLORS; i++) {
			if (paths[i]) out += el('path', { d: paths[i], fill: colors[i] });
		}
		return out;
	}
};

export default dla;
