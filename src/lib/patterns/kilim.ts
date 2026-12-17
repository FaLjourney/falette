import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 8, step: 1, default: 5 };
const SIZE: NumberParamDef = { type: 'number', min: 0.45, max: 0.95, step: 0.05, default: 0.7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.6, max: 1.8, step: 0.1, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pts = (points: readonly (readonly [number, number])[]) =>
	points.map(([x, y]) => `${num(x)},${num(y)}`).join(' ');

/** Belah ketupat polos berpusat di (cx, cy). */
const diamond = (cx: number, cy: number, hw: number, hh: number) =>
	pts([
		[cx, cy - hh],
		[cx + hw, cy],
		[cx, cy + hh],
		[cx - hw, cy]
	]);

/**
 * Belah ketupat berundak seperti tenunan slit-weave kilim: tiap sisi miring
 * diganti tangga kecil, simetris di keempat kuadran.
 */
function steppedDiamond(cx: number, cy: number, hw: number, hh: number, steps: number): string {
	const vertices: [number, number][] = [
		[cx, cy - hh],
		[cx + hw, cy],
		[cx, cy + hh],
		[cx - hw, cy]
	];
	const points: [number, number][] = [vertices[0]];
	for (let edge = 0; edge < 4; edge++) {
		const [x1, y1] = vertices[edge];
		const [x2, y2] = vertices[(edge + 1) % 4];
		// Sisi genap mendatar dulu, sisi ganjil menurun dulu, supaya tangga
		// di kuadran seberang adalah cerminnya, bukan putarannya.
		const horizontalFirst = edge % 2 === 0;
		for (let k = 1; k <= steps; k++) {
			const xk = lerp(x1, x2, k / steps);
			const yk = lerp(y1, y2, k / steps);
			const xPrev = lerp(x1, x2, (k - 1) / steps);
			const yPrev = lerp(y1, y2, (k - 1) / steps);
			points.push(horizontalFirst ? [xk, yPrev] : [xPrev, yk]);
			points.push([xk, yk]);
		}
	}
	return pts(points);
}

/** Karpet kilim: medali belah ketupat berundak di tengah, border bergerigi. */
const kilim: PatternModule = {
	id: 'kilim',
	name: 'Kilim',
	category: 'tiles-textiles',
	params: { layers: LAYERS, size: SIZE, thickness: THICKNESS },
	// Medali lebih besar dan border lebih tebal supaya terbaca di thumbnail.
	thumbParams: { layers: 4, size: 0.85, thickness: 1.3 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const layers = Math.round(Number(params.layers));
		const size = Number(params.size);
		const thickness = Number(params.thickness);
		const unit = Math.min(width, height);
		const cx = width / 2;
		const cy = height / 2;
		// Seed: putaran palet, fase motif, regangan medali, motif pusat.
		const offset = Math.floor(rng() * COLORS);
		const phase = Math.floor(rng() * 4);
		const stretchJitter = lerp(0.94, 1.06, rng());
		const crossCenter = rng() < 0.5;
		const pick = (i: number) => colors[(i + offset) % COLORS];

		const inset = unit * 0.03;
		const border = unit * 0.085 * thickness;
		const fieldX = inset + border;
		const fieldY = inset + border;
		const innerW = width - fieldX * 2;
		const innerH = height - fieldY * 2;

		let out = el('rect', { width, height, fill: background });
		// Garis tepi karpet, pita border, lalu bidang tengah.
		out += el('rect', {
			x: inset * 0.45,
			y: inset * 0.45,
			width: width - inset * 0.9,
			height: height - inset * 0.9,
			fill: 'none',
			stroke: pick(3),
			'stroke-width': unit * 0.008
		});
		out += el('rect', {
			x: inset,
			y: inset,
			width: width - inset * 2,
			height: height - inset * 2,
			fill: pick(1)
		});
		out += el('rect', { x: fieldX, y: fieldY, width: innerW, height: innerH, fill: pick(0) });
		// Dua garis tipis mengapit motif di dalam pita border.
		for (const f of [0.14, 0.86]) {
			const m = inset + border * f;
			out += el('rect', {
				x: m,
				y: m,
				width: width - m * 2,
				height: height - m * 2,
				fill: 'none',
				stroke: pick(4),
				'stroke-width': border * 0.07
			});
		}
		// Garis tipis di dalam bidang, bingkai kedua sebelum motif.
		const frameM = unit * 0.014;
		out += el('rect', {
			x: fieldX + frameM,
			y: fieldY + frameM,
			width: innerW - frameM * 2,
			height: innerH - frameM * 2,
			fill: 'none',
			stroke: pick(2),
			'stroke-width': unit * 0.006
		});

		// Belah ketupat kecil mengelilingi pita border; sudutnya lebih besar
		// dengan inti sewarna latar. Jumlah per sisi dibatasi supaya rasio
		// ekstrem pun elemennya tetap sedikit.
		const bandCx = inset + border / 2;
		const bandCy = inset + border / 2;
		const r = border * 0.3;
		const countX = clamp(Math.round((width - bandCx * 2) / (border * 1.15)) + 1, 5, 41);
		const countY = clamp(Math.round((height - bandCy * 2) / (border * 1.15)) + 1, 5, 41);
		const borderMotif = (x: number, y: number, i: number, corner: boolean) => {
			const rr = corner ? r * 1.18 : r;
			let s = el('polygon', {
				points: diamond(x, y, rr, rr),
				fill: pick(2 + ((i + phase) % 3))
			});
			if (corner) {
				s += el('polygon', { points: diamond(x, y, rr * 0.45, rr * 0.45), fill: background });
			}
			return s;
		};
		for (let i = 0; i < countX; i++) {
			const x = lerp(bandCx, width - bandCx, countX === 1 ? 0.5 : i / (countX - 1));
			const corner = i === 0 || i === countX - 1;
			out += borderMotif(x, bandCy, i, corner);
			out += borderMotif(x, height - bandCy, i + countX, corner);
		}
		for (let i = 1; i < countY - 1; i++) {
			const y = lerp(bandCy, height - bandCy, i / (countY - 1));
			out += borderMotif(bandCx, y, i, false);
			out += borderMotif(width - bandCx, y, i + countY, false);
		}

		// Medali memanjang mengikuti sumbu panjang bidang, jadi di ponsel ia
		// tegak dan di desktop melebar, tanpa menyentuh border.
		const shortInner = Math.min(innerW, innerH);
		const longInner = Math.max(innerW, innerH);
		const ratio = longInner / shortInner;
		const stretch = (1 + 0.38 * clamp((ratio - 1) / 0.9, 0, 1)) * stretchJitter;
		const shortHalf = (shortInner / 2) * size;
		const longHalf = Math.min((longInner / 2) * size * stretch, longInner * 0.47);
		const hw = innerW >= innerH ? longHalf : shortHalf;
		const hh = innerW >= innerH ? shortHalf : longHalf;

		// Motif tabur kecil di bidang, kisi simetris yang menghindari medali.
		const spacing = Math.max(unit * 0.165, innerW / 13, innerH / 13);
		const cols = Math.max(1, Math.floor(innerW / spacing));
		const rows = Math.max(1, Math.floor(innerH / spacing));
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				const x = cx + (col - (cols - 1) / 2) * spacing;
				const y = cy + (row - (rows - 1) / 2) * spacing;
				if (Math.abs(x - cx) > innerW / 2 - spacing * 0.32) continue;
				if (Math.abs(y - cy) > innerH / 2 - spacing * 0.32) continue;
				const d = Math.abs(x - cx) / (hw * 1.22) + Math.abs(y - cy) / (hh * 1.22);
				if (d < 1) continue;
				const mr = spacing * 0.16;
				out += el('polygon', {
					points: diamond(x, y, mr, mr),
					fill: pick(1 + ((col + row + phase) % 4))
				});
				out += el('polygon', {
					points: diamond(x, y, mr * 0.45, mr * 0.45),
					fill: background
				});
			}
		}

		// Kait segitiga di empat ujung medali, panjangnya dibatasi ruang
		// tersisa sampai tepi bidang.
		for (const [dx, dy] of [
			[0, -1],
			[1, 0],
			[0, 1],
			[-1, 0]
		] as const) {
			const vx = cx + dx * hw;
			const vy = cy + dy * hh;
			const available =
				dx > 0
					? fieldX + innerW - vx
					: dx < 0
						? vx - fieldX
						: dy > 0
							? fieldY + innerH - vy
							: vy - fieldY;
			const hook = Math.min(unit * 0.055, available * 0.85);
			if (hook < unit * 0.012) continue;
			const base = Math.min(unit * 0.02, hook * 0.4);
			out += el('polygon', {
				points: pts([
					[vx - dy * base, vy - dx * base],
					[vx + dy * base, vy + dx * base],
					[vx + dx * hook, vy + dy * hook]
				]),
				fill: pick(2)
			});
			const tipX = vx + dx * hook * 0.68;
			const tipY = vy + dy * hook * 0.68;
			const tr = hook * 0.26;
			out += el('polygon', { points: diamond(tipX, tipY, tr, tr), fill: pick(4) });
		}

		// Lapisan medali dari luar ke dalam, lebar pita sama di tiap lapisan.
		let innerScale = 1;
		for (let i = 0; i < layers; i++) {
			innerScale = 1 - (i / layers) * 0.84;
			const steps = clamp(Math.round(9 * innerScale), 3, 9);
			out += el('polygon', {
				points: steppedDiamond(cx, cy, hw * innerScale, hh * innerScale, steps),
				fill: pick(1 + i)
			});
		}

		// Motif pusat: salib atau belah ketupat sewarna latar, berinti warna.
		const cr = Math.min(hw, hh) * innerScale * 0.55;
		if (crossCenter) {
			const t = cr * 0.34;
			out += el('polygon', {
				points: pts([
					[cx - t, cy - cr],
					[cx + t, cy - cr],
					[cx + t, cy - t],
					[cx + cr, cy - t],
					[cx + cr, cy + t],
					[cx + t, cy + t],
					[cx + t, cy + cr],
					[cx - t, cy + cr],
					[cx - t, cy + t],
					[cx - cr, cy + t],
					[cx - cr, cy - t],
					[cx - t, cy - t]
				]),
				fill: background
			});
		} else {
			out += el('polygon', { points: diamond(cx, cy, cr, cr), fill: background });
		}
		out += el('polygon', {
			points: diamond(cx, cy, cr * 0.42, cr * 0.42),
			fill: pick(1 + layers)
		});

		return out;
	}
};

export default kilim;
