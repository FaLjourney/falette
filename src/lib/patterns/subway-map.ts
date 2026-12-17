import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 2, max: 4, step: 1, default: 3 };
const DENSITY: NumberParamDef = { type: 'number', min: 6, max: 14, step: 1, default: 9 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 1.8, step: 0.1, default: 1 };

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Point {
	x: number;
	y: number;
}

/**
 * Satu rute dalam koordinat kisi abstrak: `u` searah perjalanan, `v` melintang.
 * Segmen hanya lurus atau diagonal 45 derajat, seperti peta transit sungguhan.
 * Rute dibatasi pita di sekitar lajurnya supaya jalur sejajar tidak bertumpuk.
 */
function route(
	mainSpan: number,
	crossSpan: number,
	laneIndex: number,
	laneCount: number,
	rng: () => number
): Point[] {
	const laneFraction =
		laneCount === 1 ? lerp(0.42, 0.52, rng()) : [0.3, 0.68][laneIndex] + lerp(-0.03, 0.03, rng());
	const lane = laneFraction * crossSpan;
	const band =
		laneCount === 1
			? Math.max(1, Math.round(crossSpan * 0.2))
			: Math.max(1, Math.floor(crossSpan * 0.13));
	const vMin = clamp(Math.ceil(lane - band), 1, crossSpan - 1);
	const vMax = clamp(Math.floor(lane + band), 1, crossSpan - 1);
	let v = clamp(Math.round(lane), vMin, vMax);
	let u = 0;
	const points: Point[] = [
		{ x: -0.7, y: v },
		{ x: 0, y: v }
	];
	// Lari lurus lalu geser melintang, bergantian, sampai menyeberangi kanvas.
	for (let guard = 0; u < mainSpan && guard < 64; guard++) {
		u = Math.min(mainSpan, u + 1 + Math.floor(rng() * 3));
		points.push({ x: u, y: v });
		if (u >= mainSpan) break;
		const steps = band >= 3 ? [-3, -2, -1, -1, 1, 1, 2, 3] : [-2, -1, -1, 1, 1, 2];
		const target = clamp(v + steps[Math.floor(rng() * steps.length)], vMin, vMax);
		const dv = target - v;
		if (dv === 0) continue;
		// Kebanyakan geseran diagonal 45 derajat; sisanya tegak lurus.
		if (rng() < 0.72 && u + Math.abs(dv) <= mainSpan) u += Math.abs(dv);
		v = target;
		points.push({ x: u, y: v });
	}
	points.push({ x: mainSpan + 0.7, y: v });
	return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

/** Titik potong dua segmen, atau null bila sejajar / tidak bertemu. */
function intersect(a: Point, b: Point, c: Point, d: Point): Point | null {
	const r = { x: b.x - a.x, y: b.y - a.y };
	const s = { x: d.x - c.x, y: d.y - c.y };
	const denom = r.x * s.y - r.y * s.x;
	if (Math.abs(denom) < 1e-9) return null;
	const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / denom;
	const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / denom;
	if (t < 0 || t > 1 || u < 0 || u > 1) return null;
	return { x: a.x + t * r.x, y: a.y + t * r.y };
}

/** Peta transit: sedikit jalur warna bersudut 45 derajat, stasiun titik, transfer bercincin. */
const subwayMap: PatternModule = {
	id: 'subway-map',
	name: 'Subway Map',
	category: 'lines-flow',
	params: { layers: LAYERS, density: DENSITY, thickness: THICKNESS },
	// Jalur lebih tebal dan stasiun lebih jarang supaya terbaca sebagai peta di thumbnail.
	thumbParams: { layers: 3, density: 6, thickness: 1.4 },
	// Satu warna per jalur, ditambah satu warna tinta untuk cincin stasiun.
	colorCount: (params) => Number(params.layers) + 1,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Number(params.layers);
		const density = Number(params.density);
		const unit = Math.min(width, height);
		const nx = Math.max(3, Math.round((density * width) / unit));
		const ny = Math.max(3, Math.round((density * height) / unit));
		const cell = Math.min(width / nx, height / ny);
		const lineWidth = cell * 0.15 * Number(params.thickness);
		const ink = colors[layers];

		// Jalur bergantian mendatar dan tegak; yang sejajar berbagi lajur terpisah.
		const orientations = Array.from({ length: layers }, (_, i) => (i % 2 === 0 ? 'h' : 'v'));
		const lines: Point[][] = orientations.map((orientation, i) => {
			const laneIndex = orientations.slice(0, i).filter((o) => o === orientation).length;
			const laneCount = orientations.filter((o) => o === orientation).length;
			const grid =
				orientation === 'h'
					? route(nx, ny, laneIndex, laneCount, rng)
					: route(ny, nx, laneIndex, laneCount, rng);
			return grid.map((p) =>
				orientation === 'h'
					? { x: (p.x / nx) * width, y: (p.y / ny) * height }
					: { x: (p.y / nx) * width, y: (p.x / ny) * height }
			);
		});

		// Setiap persilangan antarjalur menjadi stasiun transfer.
		const transfers: Point[] = [];
		for (let i = 0; i < lines.length; i++) {
			for (let j = i + 1; j < lines.length; j++) {
				for (let a = 0; a + 1 < lines[i].length; a++) {
					for (let b = 0; b + 1 < lines[j].length; b++) {
						const hit = intersect(lines[i][a], lines[i][a + 1], lines[j][b], lines[j][b + 1]);
						if (!hit) continue;
						const inset = cell * 0.45;
						if (hit.x < inset || hit.x > width - inset || hit.y < inset || hit.y > height - inset)
							continue;
						if (transfers.some((t) => Math.hypot(t.x - hit.x, t.y - hit.y) < cell * 0.6)) continue;
						transfers.push(hit);
					}
				}
			}
		}

		let out = el('rect', { width, height, fill: background });
		lines.forEach((line, i) => {
			const d = line
				.map((p, k) => `${k === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
				.join(' ');
			out += el('path', {
				d,
				fill: 'none',
				stroke: colors[i],
				'stroke-width': lineWidth,
				'stroke-linejoin': 'round',
				'stroke-linecap': 'round'
			});
		});

		// Stasiun berjarak merata di sepanjang jalur, mengalah pada transfer dan tepi.
		const spacing = cell * 1.08;
		for (const line of lines) {
			let next = spacing * lerp(0.35, 0.85, rng());
			let walked = 0;
			for (let a = 0; a + 1 < line.length; a++) {
				const from = line[a];
				const to = line[a + 1];
				const length = Math.hypot(to.x - from.x, to.y - from.y);
				while (next <= walked + length) {
					const t = length === 0 ? 0 : (next - walked) / length;
					const x = lerp(from.x, to.x, t);
					const y = lerp(from.y, to.y, t);
					const inset = cell * 0.38;
					const nearTransfer = transfers.some((tr) => Math.hypot(tr.x - x, tr.y - y) < cell * 0.62);
					if (
						!nearTransfer &&
						x >= inset &&
						x <= width - inset &&
						y >= inset &&
						y <= height - inset
					) {
						out += el('circle', {
							cx: x,
							cy: y,
							r: lineWidth * 0.82,
							fill: background,
							stroke: ink,
							'stroke-width': lineWidth * 0.4
						});
					}
					next += spacing;
				}
				walked += length;
			}
		}

		// Transfer: cincin besar di atas semua jalur, pusatnya bersih.
		for (const transfer of transfers.slice(0, 10)) {
			out += el('circle', {
				cx: transfer.x,
				cy: transfer.y,
				r: lineWidth * 1.3,
				fill: background,
				stroke: ink,
				'stroke-width': lineWidth * 0.52
			});
		}
		return out;
	}
};

export default subwayMap;
