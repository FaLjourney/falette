import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 4, max: 11, step: 1, default: 6 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.4 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.4 };

const COLORS = 5;
type Pt = [number, number];

/** Keep the half-plane of `poly` closer to `site` than to `other`. */
function clip(poly: Pt[], site: Pt, other: Pt): Pt[] {
	const mx = (site[0] + other[0]) / 2;
	const my = (site[1] + other[1]) / 2;
	const dx = other[0] - site[0];
	const dy = other[1] - site[1];
	const side = (p: Pt) => (p[0] - mx) * dx + (p[1] - my) * dy;
	const out: Pt[] = [];
	for (let i = 0; i < poly.length; i++) {
		const a = poly[i];
		const b = poly[(i + 1) % poly.length];
		const sa = side(a);
		const sb = side(b);
		if (sa <= 0) out.push(a);
		if (sa < 0 !== sb < 0) {
			const t = sa / (sa - sb);
			out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		}
	}
	return out;
}

/**
 * Crack network like dry earth or ceramic glaze: the edges of jittered
 * cells at two scales, coarse cracks over a finer web, drawn as lines
 * only so the background stays the plate.
 */
const crackle: PatternModule = {
	id: 'crackle',
	name: 'Crackle',
	category: 'organic',
	params: { density: DENSITY, thickness: THICKNESS, curve: CURVE },
	// Retakan lebih jarang dan tebal di thumbnail supaya jaringnya terbaca.
	thumbParams: { density: 4, thickness: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const thickness = Number(params.thickness);
		const curve = Number(params.curve);
		const minDim = Math.min(width, height);
		// Seed: arah pita warna; warna retakan bergeser mengikuti arah ini
		// supaya sambungan retak sewarna, bukan confetti per ruas.
		const dirs: Pt[] = [
			[1, 0],
			[0, 1],
			[1, 1],
			[1, -1]
		];
		const dir = dirs[Math.floor(rng() * dirs.length)];
		const corners: Pt[] = [
			[0, 0],
			[1, 0],
			[0, 1],
			[1, 1]
		];
		const proj = (x: number, y: number) => (x / width) * dir[0] + (y / height) * dir[1];
		const pMin = Math.min(...corners.map(([x, y]) => proj(x * width, y * height)));
		const pMax = Math.max(...corners.map(([x, y]) => proj(x * width, y * height)));
		const bandOf = (x: number, y: number) =>
			Math.min(COLORS - 1, Math.floor(((proj(x, y) - pMin) / (pMax - pMin)) * COLORS));

		// Satu lapis jaringan: ruas tepi sel yang digeser-geser, dikelompokkan
		// per warna jadi satu path per warna berapa pun banyak ruasnya.
		const layer = (across: number, widthScale: number) => {
			const cell = minDim / across;
			const cols = Math.ceil(width / cell);
			const rows = Math.ceil(height / cell);
			const cellW = width / cols;
			const cellH = height / rows;
			// Seed: posisi tiap titik sel di dalam kotaknya.
			const sites: Pt[] = [];
			for (let row = 0; row < rows; row++)
				for (let col = 0; col < cols; col++)
					sites.push([
						(col + 0.5 + (2 * rng() - 1) * 0.42) * cellW,
						(row + 0.5 + (2 * rng() - 1) * 0.42) * cellH
					]);
			const buckets: string[][] = Array.from({ length: COLORS }, () => []);
			const seen = new Set<string>();
			sites.forEach((site, i) => {
				const col = i % cols;
				const row = Math.floor(i / cols);
				let poly: Pt[] = [
					[0, 0],
					[width, 0],
					[width, height],
					[0, height]
				];
				// Tetangga dua kotak ke segala arah sudah membatasi sel ini.
				for (let r = Math.max(0, row - 2); r <= Math.min(rows - 1, row + 2) && poly.length; r++)
					for (let c = Math.max(0, col - 2); c <= Math.min(cols - 1, col + 2) && poly.length; c++) {
						if (c === col && r === row) continue;
						poly = clip(poly, site, sites[r * cols + c]);
					}
				for (let k = 0; k < poly.length; k++) {
					const a = poly[k];
					const b = poly[(k + 1) % poly.length];
					// Tepi kanvas bukan retakan; jangan membingkai gambar.
					if (
						(a[0] < 0.01 && b[0] < 0.01) ||
						(a[0] > width - 0.01 && b[0] > width - 0.01) ||
						(a[1] < 0.01 && b[1] < 0.01) ||
						(a[1] > height - 0.01 && b[1] > height - 0.01)
					)
						continue;
					const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
					if (len < cell * 0.06) continue;
					const pa = `${Math.round(a[0] * 10)},${Math.round(a[1] * 10)}`;
					const pb = `${Math.round(b[0] * 10)},${Math.round(b[1] * 10)}`;
					const key = pa < pb ? `${pa}|${pb}` : `${pb}|${pa}`;
					if (seen.has(key)) continue;
					seen.add(key);
					// Seed: titik tengah ruas digeser tegak lurus arah ruas,
					// sebesar curve, supaya retak tidak lurus penggaris.
					const off = (2 * rng() - 1) * curve * len * 0.16;
					const mx = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * off;
					const my = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * off;
					buckets[bandOf(mx, my)].push(
						`M${num(a[0])} ${num(a[1])} L${num(mx)} ${num(my)} L${num(b[0])} ${num(b[1])}`
					);
				}
			});
			return { buckets, stroke: Math.max(0.6, (minDim / density) * thickness * 0.05 * widthScale) };
		};

		const coarse = layer(density, 1);
		const fine = layer(density * 2 + 2, 0.45);
		let out = el('rect', { width, height, fill: background });
		// Jaring halus dulu, retak kasar menimpanya.
		for (const { buckets, stroke } of [fine, coarse])
			buckets.forEach((segments, i) => {
				if (!segments.length) return;
				out += el('path', {
					d: segments.join(' '),
					fill: 'none',
					stroke: colors[i],
					'stroke-width': stroke,
					'stroke-linecap': 'round',
					'stroke-linejoin': 'round'
				});
			});
		return out;
	}
};

export default crackle;
