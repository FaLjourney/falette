import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const SIZE: NumberParamDef = { type: 'number', min: 0.55, max: 1.35, step: 0.05, default: 1 };
const DENSITY: NumberParamDef = { type: 'number', min: 1, max: 9, step: 1, default: 5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.3 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Target panahan baku: sepuluh cincin dalam lima zona warna, dari zona
 * terluar sampai pusat, dengan anak panah berbulu menancap mengelompok
 * di dekat tengah. Spread 0 kelompoknya rapat di zona pusat, spread 1
 * tancapannya menyebar sampai cincin luar.
 */
const archeryTarget: PatternModule = {
	id: 'archery-target',
	name: 'Archery Target',
	category: 'geometry',
	params: { size: SIZE, density: DENSITY, spread: SPREAD },
	// Target lebih besar dan panah lebih sedikit supaya cincin dan bulu
	// ekornya tetap terbaca di thumbnail pemilih.
	thumbParams: { size: 1.1, density: 4, spread: 0.4 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const size = Number(params.size);
		const density = Math.round(Number(params.density));
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		// Layar yang jauh lebih panjang dari lebarnya (ponsel, ultrawide)
		// targetnya sedikit diperbesar supaya tidak tenggelam di tengah.
		const aspect = Math.max(width, height) / unit;
		const stretch = lerp(1, 1.14, Math.min(1, Math.max(0, (aspect - 1.3) / 0.9)));
		const radius = unit * 0.44 * size * stretch;
		// Seed: geseran pusat, letak kelompok tancapan, arah miring batang
		// panah (semua dari pemanah yang sama, jadi hampir sejajar), dan
		// rotasi warna panah.
		const cx = width / 2 + (rng() * 2 - 1) * unit * 0.045;
		const cy = height * 0.52 + (rng() * 2 - 1) * unit * 0.04;
		const clusterAngle = rng() * Math.PI * 2;
		const clusterDist = radius * 0.12 * rng();
		const clusterX = cx + Math.cos(clusterAngle) * clusterDist;
		const clusterY = cy + Math.sin(clusterAngle) * clusterDist;
		const shaftAngle = -Math.PI / 2 + (rng() < 0.5 ? -1 : 1) * lerp(0.45, 0.8, rng());
		const colorOffset = Math.floor(rng() * COLORS);

		let out = el('rect', { width, height, fill: background });
		// Garis bidik putus-putus dan satu cincin gema mengisi ruang kosong
		// di sisi target pada layar lebar atau tinggi.
		const sight = {
			stroke: colors[2],
			'stroke-width': Math.max(1, unit * 0.004),
			'stroke-dasharray': `${num(unit * 0.03)} ${num(unit * 0.022)}`,
			'stroke-opacity': 0.16
		};
		out += el('line', { x1: 0, y1: cy, x2: width, y2: cy, ...sight });
		out += el('line', { x1: cx, y1: 0, x2: cx, y2: height, ...sight });
		out += el('circle', {
			cx,
			cy,
			r: radius * 1.16,
			fill: 'none',
			stroke: colors[0],
			'stroke-width': Math.max(1.5, radius * 0.012),
			'stroke-dasharray': `${num(radius * 0.07)} ${num(radius * 0.05)}`,
			'stroke-opacity': 0.22
		});
		// Bayangan target, lalu sepuluh cincin: tiap zona warna dua cincin,
		// batas antar-zona digaris lebih tebal daripada batas di dalam zona.
		out += el('circle', {
			cx: cx + radius * 0.025,
			cy: cy + radius * 0.035,
			r: radius,
			fill: colors[1],
			'fill-opacity': 0.18
		});
		for (let i = 0; i < 10; i++) {
			out += el('circle', {
				cx,
				cy,
				r: radius * (1 - i / 10),
				fill: colors[Math.floor(i / 2)],
				stroke: background,
				'stroke-width': Math.max(1, radius * (i % 2 === 0 ? 0.011 : 0.005)),
				'stroke-opacity': 0.55
			});
		}
		// Cincin X dan titik pusat di tengah zona terdalam.
		out += el('circle', {
			cx,
			cy,
			r: radius * 0.05,
			fill: 'none',
			stroke: background,
			'stroke-width': Math.max(1, radius * 0.007),
			'stroke-opacity': 0.75
		});
		out += el('circle', {
			cx,
			cy,
			r: Math.max(1.2, radius * 0.012),
			fill: background,
			'fill-opacity': 0.8
		});

		const shaftWidth = Math.max(2, radius * 0.016);
		const featherWidth = radius * 0.075;
		const hitScale = radius * lerp(0.045, 0.62, spread);
		for (let i = 0; i < density; i++) {
			// Tancapan mengelompok di sekitar pusat kelompok; sebarannya
			// segitiga (jumlah dua rng) supaya rapat di tengah kelompok.
			let hitX = clusterX + (rng() + rng() - 1) * hitScale;
			let hitY = clusterY + (rng() + rng() - 1) * hitScale;
			const hitDist = Math.hypot(hitX - cx, hitY - cy);
			if (hitDist > radius * 0.9) {
				hitX = cx + ((hitX - cx) / hitDist) * radius * 0.9;
				hitY = cy + ((hitY - cy) / hitDist) * radius * 0.9;
			}
			const angle = shaftAngle + (rng() * 2 - 1) * 0.1;
			const length = radius * lerp(0.52, 0.88, rng());
			const dirX = Math.cos(angle);
			const dirY = Math.sin(angle);
			const perpX = -dirY;
			const perpY = dirX;
			const tailX = hitX + dirX * length;
			const tailY = hitY + dirY * length;
			const at = (t: number, side: number, outDist: number) =>
				[
					hitX + dirX * length * t + perpX * side * outDist,
					hitY + dirY * length * t + perpY * side * outDist
				] as const;
			const shaftColor = colors[(i + colorOffset) % COLORS];

			// Bayangan batang di permukaan target dan lubang tancapan.
			out += el('line', {
				x1: hitX + radius * 0.035,
				y1: hitY + radius * 0.045,
				x2: tailX + radius * 0.035,
				y2: tailY + radius * 0.045,
				stroke: colors[1],
				'stroke-width': shaftWidth * 1.7,
				'stroke-linecap': 'round',
				'stroke-opacity': 0.16
			});
			out += el('circle', {
				cx: hitX,
				cy: hitY,
				r: shaftWidth * 1.15,
				fill: background,
				'fill-opacity': 0.9
			});
			// Halo latar di bawah batang supaya panah terpisah dari cincin
			// warna apa pun yang dilewatinya.
			out += el('line', {
				x1: hitX,
				y1: hitY,
				x2: tailX,
				y2: tailY,
				stroke: background,
				'stroke-width': shaftWidth * 2.3,
				'stroke-linecap': 'round',
				'stroke-opacity': 0.9
			});
			// Dua bulu ekor menyapu ke belakang di kedua sisi batang,
			// lengkap dengan garis seratnya.
			for (const side of [-1, 1]) {
				const [frontX, frontY] = at(0.68, side, 0);
				const [midX, midY] = at(0.86, side, featherWidth * 1.12);
				const [backX, backY] = at(0.985, side, featherWidth * 0.92);
				out += el('path', {
					d:
						`M${num(frontX)} ${num(frontY)} Q${num(midX)} ${num(midY)} ` +
						`${num(backX)} ${num(backY)} L${num(tailX)} ${num(tailY)} Z`,
					fill: colors[(i + colorOffset + (side < 0 ? 2 : 3)) % COLORS],
					stroke: background,
					'stroke-width': Math.max(1, radius * 0.006),
					'stroke-linejoin': 'round'
				});
				for (const [t, reach] of [
					[0.76, 0.62],
					[0.84, 0.9],
					[0.92, 0.92]
				] as const) {
					const [x1, y1] = at(t, side, shaftWidth * 0.4);
					const [x2, y2] = at(t + 0.05, side, featherWidth * reach);
					out += el('line', {
						x1,
						y1,
						x2,
						y2,
						stroke: background,
						'stroke-width': Math.max(0.8, radius * 0.004),
						'stroke-opacity': 0.5
					});
				}
			}
			out += el('line', {
				x1: hitX,
				y1: hitY,
				x2: tailX,
				y2: tailY,
				stroke: shaftColor,
				'stroke-width': shaftWidth,
				'stroke-linecap': 'round'
			});
			// Nok di ujung ekor.
			out += el('circle', {
				cx: tailX,
				cy: tailY,
				r: shaftWidth * 0.95,
				fill: background,
				stroke: shaftColor,
				'stroke-width': Math.max(1, shaftWidth * 0.4)
			});
		}
		return out;
	}
};

export default archeryTarget;
