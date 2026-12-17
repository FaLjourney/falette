import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 12, max: 32, step: 1, default: 20 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 1.6, step: 0.1, default: 1 };
const FOCUS: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Point = [number, number];

/**
 * Sidik jari raksasa pola loop: ridge mengikuti medan orientasi singularitas
 * inti (+1/2) dan delta (-1/2), jadi ridge melengkung memutari inti, keluar
 * ke sisi berlawanan delta, dan menyebar segitiga di delta — struktur khas
 * sidik jari, bukan kontur tertutup. Seed memilih sisi delta, kemiringan,
 * dan goyangan kecil tiap ridge supaya tidak terasa hasil rumus persis.
 */
const fingerprint: PatternModule = {
	id: 'fingerprint',
	name: 'Fingerprint',
	category: 'organic',
	params: { density: DENSITY, thickness: THICKNESS, focus: FOCUS },
	// Ridge lebih sedikit dan lebih tebal di thumbnail supaya loop terbaca.
	thumbParams: { density: 12, thickness: 1.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const focus = Number(params.focus);
		const unit = Math.min(width, height);
		const spacing = unit / density;
		const step = spacing * 0.2;

		// Seed: sisi delta, posisi vertikal inti, jarak delta, kemiringan
		// dasar, lalu fase goyangan. Urutan tetap sebelum jitter titik awal.
		const side = rng() < 0.5 ? 1 : -1;
		const core: Point = [
			width * (0.5 + (focus - 0.5) * 0.2) - side * unit * 0.03,
			height / 2 - unit * 0.16 + (rng() - 0.5) * unit * 0.07
		];
		const delta: Point = [
			clamp(width / 2 + side * unit * (0.37 + (rng() - 0.5) * 0.06), width * 0.12, width * 0.88),
			clamp(core[1] + unit * (0.4 + rng() * 0.08), height * 0.12, height * 0.88)
		];
		const base = (rng() - 0.5) * 0.22;
		const phase = [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2];

		// Arah ridge di titik: setengah sudut ke inti dikurangi setengah
		// sudut ke delta. Di dekat inti arah berputar membentuk loop, di
		// dekat delta tiga arah bertemu membentuk segitiga delta.
		const direction = (x: number, y: number, px: number, py: number): Point => {
			const wobble =
				0.055 * Math.sin((x / unit) * 5.1 + phase[0]) +
				0.045 * Math.sin((y / unit) * 4.3 + phase[1]) +
				0.035 * Math.sin(((x + y) / unit) * 3.1 + phase[2]);
			const angle =
				base +
				wobble +
				0.5 * Math.atan2(y - core[1], x - core[0]) -
				0.5 * Math.atan2(y - delta[1], x - delta[0]);
			const dx = Math.cos(angle);
			const dy = Math.sin(angle);
			return dx * px + dy * py < 0 ? [-dx, -dy] : [dx, dy];
		};

		// Grid titik ridge yang sudah digambar, untuk menjaga jarak antar
		// ridge tetap sekitar satu spacing tanpa memeriksa semua titik.
		const grid = new Map<string, Point[]>();
		const nearDrawn = (x: number, y: number, radius: number) => {
			const cx = Math.floor(x / spacing);
			const cy = Math.floor(y / spacing);
			for (let i = cx - 1; i <= cx + 1; i++) {
				for (let j = cy - 1; j <= cy + 1; j++) {
					for (const [px, py] of grid.get(`${i},${j}`) ?? []) {
						if ((px - x) ** 2 + (py - y) ** 2 < radius * radius) return true;
					}
				}
			}
			return false;
		};

		// Telusuri satu arah dari titik awal (RK2 titik tengah). Berhenti di
		// tepi kanvas, saat mendekati ridge lain atau inti, atau saat ridge
		// mulai menimpa jalurnya sendiri — ujung berhenti itu jadi minutiae
		// alami seperti ujung dan cabang ridge sidik jari sungguhan.
		const trace = (start: Point, sign: number): Point[] => {
			const segment: Point[] = [];
			let [x, y] = start;
			let [dx, dy] = direction(x, y, sign, 0);
			for (let i = 0; i < 1200; i++) {
				[dx, dy] = direction(x, y, dx, dy);
				[dx, dy] = direction(x + (dx * step) / 2, y + (dy * step) / 2, dx, dy);
				const nx = x + dx * step;
				const ny = y + dy * step;
				if (nx < -spacing || nx > width + spacing || ny < -spacing || ny > height + spacing) {
					segment.push([nx, ny]);
					break;
				}
				if (i > 12 && nearDrawn(nx, ny, spacing * 0.78)) break;
				if (Math.hypot(nx - core[0], ny - core[1]) < spacing * 0.4) break;
				let selfHit = false;
				for (let k = 0; k + 40 < segment.length; k += 3) {
					const [px, py] = segment[k];
					if ((px - nx) ** 2 + (py - ny) ** 2 < (spacing * 0.55) ** 2) {
						selfHit = true;
						break;
					}
				}
				if (selfHit) break;
				segment.push([nx, ny]);
				x = nx;
				y = ny;
			}
			return segment;
		};

		// Titik awal di grid miring berjitter, diurutkan dari yang terdekat
		// ke inti supaya loop dalam terbentuk dulu dan ridge luar mengisi
		// sela yang tersisa.
		const seeds: Point[] = [];
		let row = 0;
		for (let y = spacing * 0.35; y < height; y += spacing * 0.78, row++) {
			const offset = row % 2 ? spacing * 0.42 : 0;
			for (let x = spacing * 0.35 + offset; x < width; x += spacing * 0.84) {
				seeds.push([x + (rng() - 0.5) * spacing * 0.36, y + (rng() - 0.5) * spacing * 0.36]);
			}
		}
		seeds.sort(
			(a, b) =>
				(a[0] - core[0]) ** 2 +
				(a[1] - core[1]) ** 2 -
				((b[0] - core[0]) ** 2 + (b[1] - core[1]) ** 2)
		);

		const strokeWidth = Math.max(0.8, spacing * 0.42 * thickness);
		let out = el('rect', { width, height, fill: background });
		for (const seed of seeds) {
			if (nearDrawn(seed[0], seed[1], spacing * 0.86)) continue;
			if (Math.hypot(seed[0] - core[0], seed[1] - core[1]) < spacing * 0.75) continue;
			if (Math.hypot(seed[0] - delta[0], seed[1] - delta[1]) < spacing * 0.55) continue;
			const points = [...trace(seed, -1).reverse(), seed, ...trace(seed, 1)];
			let length = 0;
			let minCoreDist = Infinity;
			for (let i = 0; i < points.length; i++) {
				if (i > 0) {
					length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
				}
				minCoreDist = Math.min(
					minCoreDist,
					Math.hypot(points[i][0] - core[0], points[i][1] - core[1])
				);
			}
			if (length < spacing * 1.1) continue;
			for (const [px, py] of points) {
				const key = `${Math.floor(px / spacing)},${Math.floor(py / spacing)}`;
				const cell = grid.get(key);
				if (cell) cell.push([px, py]);
				else grid.set(key, [[px, py]]);
			}
			// Warna mengikuti pita jarak terdekat ridge ke inti, sekitar dua
			// ridge per warna, bergilir melewati kelima warna palet.
			const band = Math.floor(minCoreDist / (spacing * 2.2)) % COLORS;
			// Haluskan poligon telusuran jadi kurva kuadratik lewat titik tengah.
			const kept = points.filter((_, i) => i % 2 === 0 || i === points.length - 1);
			let d = `M${num(kept[0][0])} ${num(kept[0][1])}`;
			for (let i = 1; i < kept.length - 1; i++) {
				const mx = (kept[i][0] + kept[i + 1][0]) / 2;
				const my = (kept[i][1] + kept[i + 1][1]) / 2;
				d += `Q${num(kept[i][0])} ${num(kept[i][1])} ${num(mx)} ${num(my)}`;
			}
			const last = kept[kept.length - 1];
			d += `L${num(last[0])} ${num(last[1])}`;
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[band],
				'stroke-width': strokeWidth,
				'stroke-linecap': 'round',
				'stroke-linejoin': 'round'
			});
		}
		return out;
	}
};

export default fingerprint;
