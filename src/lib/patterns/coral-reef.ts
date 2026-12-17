import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 1.8, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Terumbu karang dari dasar: cabang tebal berujung bulat, kipas laut
 * berusuk, dan gelembung kecil yang naik ke permukaan.
 */
const coralReef: PatternModule = {
	id: 'coral-reef',
	name: 'Coral Reef',
	category: 'organic',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Rumpun lebih sedikit tapi lebih tebal di thumbnail supaya cabang dan
	// kipasnya tetap terbaca pada ukuran pemilih pola.
	thumbParams: { density: 5, thickness: 1.3, spread: 0.65 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		const spreadT = (spread - SPREAD.min) / (SPREAD.max - SPREAD.min);
		const unit = Math.min(width, height);
		// Seed: rotasi palet, jadi peran warna bergeser antar-seed.
		const colorOffset = Math.floor(rng() * COLORS);
		const color = (i: number) => colors[(colorOffset + i) % COLORS];
		const fanColor = color(3);
		const tipColor = color(4);
		const bubbleColor = color(4);

		let out = el('rect', { width, height, fill: background });

		// Punggung dasar laut bergelombang; karang dan kipas tumbuh darinya.
		const seabed = (baseY: number, amp: number, fill: string, opacity: number) => {
			const steps = 6;
			let d = `M0 ${num(height)}L0 ${num(baseY)}`;
			for (let i = 1; i <= steps; i++) {
				const x = (i / steps) * width;
				const y = baseY + lerp(-amp, amp, rng());
				const cx = ((i - 0.5) / steps) * width;
				const cy = baseY + lerp(-amp, amp, rng()) * 1.4;
				d += `Q${num(cx)} ${num(cy)} ${num(x)} ${num(y)}`;
			}
			d += `L${num(width)} ${num(height)}Z`;
			return el('path', { d, fill, 'fill-opacity': opacity });
		};

		// Kipas laut: sektor tembus pandang dengan rusuk radial dan busur
		// konsentris, pangkalnya tertanam di dasar. Lebarnya ikut `spread`.
		const seaFan = (baseX: number, baseY: number, radius: number, opacity: number) => {
			const tilt = lerp(-0.16, 0.16, rng());
			const half = lerp(0.42, 0.98, spreadT) * lerp(0.85, 1.1, rng());
			const point = (angle: number, r: number): [number, number] => [
				baseX + Math.sin(angle + tilt) * r,
				baseY - Math.cos(angle + tilt) * r
			];
			const [lx, ly] = point(-half, radius);
			const [rx, ry] = point(half, radius);
			let fan = el('path', {
				d:
					`M${num(baseX)} ${num(baseY)}L${num(lx)} ${num(ly)}` +
					`A${num(radius)} ${num(radius)} 0 0 1 ${num(rx)} ${num(ry)}Z`,
				fill: fanColor,
				'fill-opacity': opacity * 0.3
			});
			const ribs = 9;
			for (let i = 0; i < ribs; i++) {
				const angle = lerp(-half, half, i / (ribs - 1));
				const [tx, ty] = point(angle, radius * 0.985);
				fan += el('path', {
					d: `M${num(baseX)} ${num(baseY)}L${num(tx)} ${num(ty)}`,
					fill: 'none',
					stroke: fanColor,
					'stroke-width': Math.max(1.2, unit * 0.005 * thickness),
					'stroke-linecap': 'round',
					'stroke-opacity': opacity * 0.8
				});
			}
			for (const frac of [0.38, 0.62, 0.85]) {
				const r = radius * frac;
				const [ax, ay] = point(-half, r);
				const [bx, by] = point(half, r);
				fan += el('path', {
					d: `M${num(ax)} ${num(ay)}A${num(r)} ${num(r)} 0 0 1 ${num(bx)} ${num(by)}`,
					fill: 'none',
					stroke: fanColor,
					'stroke-width': Math.max(1, unit * 0.0035 * thickness),
					'stroke-opacity': opacity * 0.45
				});
			}
			// Batang pendek tebal yang menancapkan kipas ke dasar.
			fan += el('path', {
				d: `M${num(baseX)} ${num(baseY + unit * 0.02)}L${num(baseX + Math.sin(tilt) * radius * 0.14)} ${num(baseY - Math.cos(tilt) * radius * 0.14)}`,
				fill: 'none',
				stroke: fanColor,
				'stroke-width': Math.max(2.5, unit * 0.014 * thickness),
				'stroke-linecap': 'round',
				'stroke-opacity': opacity
			});
			return fan;
		};

		// Satu rumpun karang: cabang-cabang tebal meruncing ke ujung bulat.
		// Anggaran segmen per rumpun dibatasi supaya total elemen aman.
		const coralCluster = (
			baseX: number,
			baseY: number,
			clusterH: number,
			fill: string,
			opacity: number
		) => {
			let coral = '';
			let budget = 32;
			const baseWidth = Math.max(3, unit * 0.046 * thickness * lerp(0.8, 1.15, clusterH / height));
			const branch = (
				x: number,
				y: number,
				angle: number,
				length: number,
				strokeW: number,
				depth: number
			) => {
				if (budget-- <= 0) return;
				const endX = x + Math.sin(angle) * length;
				const endY = y - Math.cos(angle) * length;
				// Lengkung halus tegak lurus arah cabang, bukan garis kaku.
				const bend = lerp(-0.14, 0.14, rng()) * length;
				const ctrlX = (x + endX) / 2 + Math.cos(angle) * bend;
				const ctrlY = (y + endY) / 2 + Math.sin(angle) * bend;
				coral += el('path', {
					d: `M${num(x)} ${num(y)}Q${num(ctrlX)} ${num(ctrlY)} ${num(endX)} ${num(endY)}`,
					fill: 'none',
					stroke: fill,
					'stroke-width': strokeW,
					'stroke-linecap': 'round',
					'stroke-opacity': opacity
				});
				const terminal = depth >= 3 || (depth >= 2 && rng() < 0.18);
				if (terminal) {
					// Ujung bulat membesar seperti kuncup polip, warna kontras.
					coral += el('circle', {
						cx: endX,
						cy: endY,
						r: Math.max(2, strokeW * 0.62),
						fill: tipColor,
						'fill-opacity': opacity
					});
					return;
				}
				const fork = lerp(0.22, 0.72, spreadT);
				const children = depth === 0 && rng() < 0.35 ? 3 : 2;
				for (let i = 0; i < children; i++) {
					const side = children === 3 ? i - 1 : i === 0 ? -1 : 1;
					// Cabang selalu condong kembali ke atas, tak pernah menunduk
					// melewati horizontal meski `spread` maksimum.
					const rawAngle =
						angle * 0.82 +
						side * fork * (1 - depth * 0.18) * lerp(0.55, 1.25, rng()) +
						lerp(-0.08, 0.08, rng());
					const childAngle = Math.min(1.15, Math.max(-1.15, rawAngle));
					branch(
						endX,
						endY,
						childAngle,
						length * lerp(0.72, 0.86, rng()),
						Math.max(2.2, strokeW * lerp(0.66, 0.78, rng())),
						depth + 1
					);
				}
			};
			// Batang utama miring sedikit; cabang pertama mulai dari pangkalnya.
			branch(baseX, baseY, lerp(-0.14, 0.14, rng()), clusterH * 0.4, baseWidth, 0);
			return coral;
		};

		// Susun rumpun lebih dulu, lalu gambar dari yang jauh (kecil, pudar)
		// ke yang dekat (besar, pekat).
		const clusters = Array.from({ length: density }, (_, i) => {
			const depthT = rng();
			return {
				x: ((i + 0.5) / density) * width + lerp(-0.32, 0.32, rng()) * (width / density),
				depthT,
				clusterH: height * lerp(0.34, 0.62, rng()) * lerp(0.72, 1.08, depthT)
			};
		}).sort((a, b) => a.depthT - b.depthT);

		const fanCount = Math.max(2, Math.round(density * 0.65));
		const fans = Array.from({ length: fanCount }, (_, i) => {
			const depthT = rng();
			return {
				x: ((i + 0.5) / fanCount) * width + lerp(-0.38, 0.38, rng()) * (width / fanCount),
				depthT,
				radius: Math.min(height * lerp(0.16, 0.32, rng()), unit * 0.48) * lerp(0.75, 1.1, depthT)
			};
		}).sort((a, b) => a.depthT - b.depthT);

		// Kipas belakang dan punggung dasar jauh, sebelum karang.
		for (const fan of fans.filter((f) => f.depthT < 0.5)) {
			out += seaFan(fan.x, height * 0.985, fan.radius, lerp(0.45, 0.7, fan.depthT));
		}
		out += seabed(height * 0.93, height * 0.022, color(0), 0.4);

		for (const cluster of clusters) {
			const fill = color(Math.round(cluster.depthT * 2));
			out += coralCluster(
				cluster.x,
				height * 0.99,
				cluster.clusterH,
				fill,
				lerp(0.55, 1, cluster.depthT)
			);
		}

		// Kipas depan menyela di antara rumpun, lalu dasar dekat menanam
		// semua pangkalnya.
		for (const fan of fans.filter((f) => f.depthT >= 0.5)) {
			out += seaFan(fan.x, height * 0.99, fan.radius, lerp(0.75, 1, fan.depthT));
		}
		out += seabed(height * 0.965, height * 0.016, color(1), 0.85);

		// Gelembung kecil naik dari sela karang, makin rapat ke permukaan.
		const bubbleCount = density * 7;
		for (let i = 0; i < bubbleCount; i++) {
			const source = clusters[Math.floor(rng() * clusters.length)];
			const cx = source.x + lerp(-1, 1, rng()) * unit * 0.09 * (0.5 + spreadT);
			const cy = height * (0.06 + rng() ** 1.35 * 0.72);
			out += el('circle', {
				cx,
				cy,
				r: Math.max(1.4, unit * lerp(0.006, 0.018, rng())),
				fill: bubbleColor,
				'fill-opacity': 0.16,
				stroke: bubbleColor,
				'stroke-width': Math.max(1, unit * 0.0028),
				'stroke-opacity': lerp(0.35, 0.75, rng())
			});
		}
		return out;
	}
};

export default coralReef;
