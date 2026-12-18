import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 3, max: 12, step: 1, default: 7 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 1.8, step: 0.1, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Dinding terumbu karang berundak: rumpun karang tanduk rusa yang
 * pendek dan rimbun — bercabang dua berulang dengan cabang samping
 * pendek berujung polip — berpangkal di undakan batu; rumpun jauh di
 * undakan tinggi dan pudar, rumpun dekat di dasar dan tebal, plus
 * kipas laut kecil di sela undakan dan gelembung yang naik. Tumpukan
 * lapisannya mengisi komposisi dari dekat permukaan sampai dasar.
 */
const coralReef: PatternModule = {
	id: 'coral-reef',
	name: 'Coral Reef',
	category: 'organic',
	params: { density: DENSITY, thickness: THICKNESS, spread: SPREAD },
	// Thumbnail memakai komposisi yang sama dengan wallpaper; hanya
	// sedikit lebih renggang dan tebal supaya jari karangnya terbaca
	// pada ukuran pemilih pola.
	thumbParams: { density: 6, thickness: 1.15, spread: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Math.round(Number(params.density));
		const thickness = Number(params.thickness);
		const spread = Number(params.spread);
		const spreadT = (spread - SPREAD.min) / (SPREAD.max - SPREAD.min);
		const unit = Math.min(width, height);
		const slot = width / density;
		// Seed: rotasi palet, jadi peran warna bergeser antar-seed.
		const colorOffset = Math.floor(rng() * COLORS);
		const color = (i: number) => colors[(colorOffset + i) % COLORS];
		const fanColor = color(3);
		const tipColor = color(4);
		const bubbleColor = color(4);

		let out = el('rect', { width, height, fill: background });

		// Kedalaman berstrata lalu diacak posisinya: selalu ada rumpun jauh
		// yang tinggi dan rumpun dekat yang pendek, apa pun seed-nya.
		const stratifiedDepths = (count: number) => {
			const depths = Array.from({ length: count }, (_, i) => (i + 0.15 + rng() * 0.7) / count);
			for (let i = count - 1; i > 0; i--) {
				const j = Math.floor(rng() * (i + 1));
				[depths[i], depths[j]] = [depths[j], depths[i]];
			}
			return depths;
		};

		// Punggung dasar laut bergelombang tipis; karang tumbuh darinya.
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

		interface Fan {
			x: number;
			depthT: number;
			radius: number;
			half: number;
			tilt: number;
		}

		// Kipas laut kecil: sektor tembus pandang berusuk radial dengan
		// busur konsentris, pangkal tertanam di undakan. Radiusnya
		// dibatasi tinggi kanvas dan posisinya dijepit ke dalam kanvas,
		// jadi kipas tidak pernah raksasa, bertumpuk, atau terpotong tepi.
		const seaFan = (fan: Fan, baseY: number, opacity: number) => {
			const { x: baseX, radius, half, tilt } = fan;
			const point = (angle: number, r: number): [number, number] => [
				baseX + Math.sin(angle + tilt) * r,
				baseY - Math.cos(angle + tilt) * r
			];
			const [lx, ly] = point(-half, radius);
			const [rx, ry] = point(half, radius);
			let fanSvg = el('path', {
				d:
					`M${num(baseX)} ${num(baseY)}L${num(lx)} ${num(ly)}` +
					`A${num(radius)} ${num(radius)} 0 0 1 ${num(rx)} ${num(ry)}Z`,
				fill: fanColor,
				'fill-opacity': opacity * 0.34
			});
			const ribs = 11;
			for (let i = 0; i < ribs; i++) {
				const angle = lerp(-half, half, i / (ribs - 1));
				const [tx, ty] = point(angle, radius * 0.985);
				fanSvg += el('path', {
					d: `M${num(baseX)} ${num(baseY)}L${num(tx)} ${num(ty)}`,
					fill: 'none',
					stroke: fanColor,
					'stroke-width': Math.max(1.1, unit * 0.0045 * thickness),
					'stroke-linecap': 'round',
					'stroke-opacity': opacity * 0.85
				});
			}
			for (const frac of [0.38, 0.62, 0.85]) {
				const r = radius * frac;
				const [ax, ay] = point(-half, r);
				const [bx, by] = point(half, r);
				fanSvg += el('path', {
					d: `M${num(ax)} ${num(ay)}A${num(r)} ${num(r)} 0 0 1 ${num(bx)} ${num(by)}`,
					fill: 'none',
					stroke: fanColor,
					'stroke-width': Math.max(1, unit * 0.0032 * thickness),
					'stroke-opacity': opacity * 0.5
				});
			}
			// Gundukan kecil tempat pangkal kipas tertanam.
			fanSvg += el('path', {
				d:
					`M${num(baseX - radius * 0.42)} ${num(baseY + unit * 0.012)}` +
					`Q${num(baseX)} ${num(baseY - unit * 0.02)} ${num(baseX + radius * 0.42)} ${num(baseY + unit * 0.012)}Z`,
				fill: fanColor,
				'fill-opacity': opacity * 0.55
			});
			// Batang pendek tebal yang menancapkan kipas ke dasar.
			fanSvg += el('path', {
				d: `M${num(baseX)} ${num(baseY + unit * 0.015)}L${num(baseX + Math.sin(tilt) * radius * 0.16)} ${num(baseY - Math.cos(tilt) * radius * 0.16)}`,
				fill: 'none',
				stroke: fanColor,
				'stroke-width': Math.max(2.5, unit * 0.013 * thickness),
				'stroke-linecap': 'round',
				'stroke-opacity': opacity
			});
			return fanSvg;
		};

		// Satu rumpun karang tanduk rusa yang pendek dan rimbun: 3–4 batang
		// dari gundukan dasar bercabang dua berulang dengan segmen pendek,
		// cabang samping kecil (nubbin) berujung polip di sepanjang
		// segmen, dan ujung polip tumpul membesar. Percabangan mulai
		// dekat pangkal dan arah cabang ditarik kembali tegak.
		const coralCluster = (
			baseX: number,
			baseY: number,
			clusterH: number,
			depthT: number,
			fill: string,
			opacity: number
		) => {
			let coral = '';
			let budget = 74;
			// Lebar cabang mengikuti tinggi rumpun, bukan sisi kanvas,
			// supaya proporsinya sama di ponsel, desktop, dan thumbnail.
			const baseWidth =
				Math.min(clusterH * 0.042, slot * 0.42) * thickness * lerp(0.8, 1.12, depthT);
			const minWidth = Math.max(1.8, baseWidth * 0.26);
			const moundW =
				Math.min(slot * lerp(1.0, 1.35, spreadT), clusterH * 0.62) * lerp(0.85, 1.1, rng());
			const moundH = clusterH * lerp(0.035, 0.055, rng()) * lerp(0.8, 1.2, depthT);
			// Gundukan dasar tempat batang-batang karang berpangkal.
			coral += el('path', {
				d:
					`M${num(baseX - moundW / 2)} ${num(baseY)}` +
					`Q${num(baseX - moundW * 0.32)} ${num(baseY - moundH * lerp(1.1, 1.7, rng()))} ${num(baseX - moundW * 0.12)} ${num(baseY - moundH * lerp(0.8, 1.2, rng()))}` +
					`Q${num(baseX + moundW * 0.1)} ${num(baseY - moundH * lerp(1.2, 1.8, rng()))} ${num(baseX + moundW * 0.3)} ${num(baseY - moundH * lerp(0.7, 1.1, rng()))}` +
					`Q${num(baseX + moundW * 0.42)} ${num(baseY - moundH * 0.5)} ${num(baseX + moundW / 2)} ${num(baseY)}Z`,
				fill,
				'fill-opacity': opacity
			});

			const tip = (x: number, y: number, r: number) => {
				coral += el('circle', { cx: x, cy: y, r, fill: tipColor, 'fill-opacity': opacity });
			};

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
				const bend = lerp(-0.12, 0.12, rng()) * length;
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
				// Nubbin di sepanjang segmen: pengisi interior berujung polip.
				if (depth <= 3 && rng() < (depth === 0 ? 0.5 : 0.65) && budget > 4) {
					budget--;
					const t = lerp(0.3, 0.85, rng());
					const side = rng() < 0.5 ? -1 : 1;
					const nubAngle = clamp(angle + side * lerp(0.6, 1.0, rng()), -1.25, 1.25);
					const nubLen = length * lerp(0.24, 0.4, rng());
					const nubW = Math.max(minWidth, strokeW * 0.58);
					const sx = x + (endX - x) * t;
					const sy = y + (endY - y) * t;
					const nx = sx + Math.sin(nubAngle) * nubLen;
					const ny = sy - Math.cos(nubAngle) * nubLen;
					coral += el('path', {
						d: `M${num(sx)} ${num(sy)}L${num(nx)} ${num(ny)}`,
						fill: 'none',
						stroke: fill,
						'stroke-width': nubW,
						'stroke-linecap': 'round',
						'stroke-opacity': opacity
					});
					tip(nx, ny, Math.max(2, nubW * 0.62));
				}
				const terminal = depth >= 4 || (depth >= 3 && rng() < 0.38);
				if (terminal) {
					tip(endX, endY, Math.max(2.6, strokeW * 0.7));
					return;
				}
				const fork = lerp(0.2, 0.55, spreadT);
				let children = 2;
				if (depth === 0 && rng() < 0.15) children = 3;
				else if (depth >= 2 && rng() < 0.22) children = 1;
				for (let i = 0; i < children; i++) {
					const side =
						children === 1 ? (rng() < 0.5 ? -1 : 1) : children === 3 ? i - 1 : i === 0 ? -1 : 1;
					// Tarikan tegak: cabang tetap menjulang, tak pernah
					// menunduk melewati horizontal meski `spread` maksimum.
					const rawAngle =
						angle * 0.6 +
						side * fork * (1 - depth * 0.08) * lerp(0.6, 1.3, rng()) +
						lerp(-0.07, 0.07, rng());
					branch(
						endX,
						endY,
						clamp(rawAngle, -1.0, 1.0),
						length * lerp(0.73, 0.83, rng()),
						Math.max(minWidth, strokeW * lerp(0.78, 0.88, rng())),
						depth + 1
					);
				}
			};

			const stems = depthT > 0.65 ? 4 : 3;
			for (let s = 0; s < stems; s++) {
				const t = s / (stems - 1);
				const offsetX = lerp(-0.42, 0.42, t) * slot * lerp(0.7, 1.2, spreadT);
				const lean = lerp(-0.3, 0.3, t) * lerp(0.4, 1, spreadT) + lerp(-0.08, 0.08, rng());
				branch(
					baseX + offsetX,
					baseY - moundH * 0.9,
					lean,
					clusterH * 0.26 * lerp(0.85, 1.05, rng()),
					baseWidth * lerp(0.85, 1.05, rng()),
					0
				);
			}
			return coral;
		};

		// Dinding terumbu berundak: rumpun jauh berpangkal di undakan
		// batu yang tinggi dan pudar, rumpun dekat di dasar dan tebal.
		// Tiap rumpun pendek-rimbun; tumpukan lapisannya yang mengisi
		// komposisi dari dekat permukaan sampai dasar di semua rasio.
		const clusterDepths = stratifiedDepths(density);
		// Rumpun terjauh (tertinggi) jangan di slot tepi, supaya garis
		// langit terumbu tidak miring sebelah.
		const farthest = clusterDepths.indexOf(Math.min(...clusterDepths));
		if (farthest === 0 || farthest === density - 1) {
			const mid = Math.floor(density / 2);
			[clusterDepths[farthest], clusterDepths[mid]] = [clusterDepths[mid], clusterDepths[farthest]];
		}
		const clusters = Array.from({ length: density }, (_, i) => {
			const depthT = clusterDepths[i];
			return {
				x: ((i + 0.5) / density) * width + lerp(-0.26, 0.26, rng()) * slot,
				depthT,
				baseY: height * (lerp(0.56, 0.995, Math.pow(depthT, 1.12)) + lerp(-0.015, 0.015, rng())),
				clusterH: height * clamp(lerp(0.5, 0.54, depthT) * lerp(0.9, 1.03, rng()), 0.36, 0.6)
			};
		}).sort((a, b) => a.depthT - b.depthT);

		const fanCount = clamp(Math.round(density * 0.55), 2, 6);
		const fanDepths = stratifiedDepths(fanCount);
		const fans: Fan[] = Array.from({ length: fanCount }, (_, i) => {
			const depthT = fanDepths[i];
			const half = lerp(0.45, 0.75, spreadT) * lerp(0.85, 1.08, rng());
			const tilt = lerp(-0.14, 0.14, rng());
			let radius =
				Math.min(unit * lerp(0.18, 0.26, rng()), height * 0.13) * lerp(0.8, 1.05, depthT);
			// Jepit ke kanvas: bentang horizontal kipas tak boleh keluar tepi.
			const extent = radius * Math.sin(half + Math.abs(tilt));
			if (extent > width * 0.46) radius *= (width * 0.46) / extent;
			const safeExtent = radius * Math.sin(half + Math.abs(tilt)) + unit * 0.01;
			const x = clamp(
				((i + 0.5) / fanCount) * width + lerp(-0.3, 0.3, rng()) * (width / fanCount),
				safeExtent,
				width - safeExtent
			);
			return { x, depthT, radius, half, tilt };
		}).sort((a, b) => a.depthT - b.depthT);
		const fanBaseY = (fan: Fan) =>
			fan.depthT < 0.5
				? height * lerp(0.58, 0.68, fan.depthT * 2)
				: height * lerp(0.9, 0.995, (fan.depthT - 0.5) * 2);

		// Undakan batu jauh, kipas belakang di atasnya, lalu rumpun jauh.
		out += seabed(height * 0.55, height * 0.05, color(0), 0.12);
		for (const fan of fans.filter((f) => f.depthT < 0.5)) {
			out += seaFan(fan, fanBaseY(fan), lerp(0.5, 0.72, fan.depthT));
		}
		let midRockDrawn = false;
		for (const cluster of clusters) {
			if (!midRockDrawn && cluster.depthT >= 0.45) {
				// Undakan batu tengah di depan lapisan jauh.
				out += seabed(height * 0.76, height * 0.045, color(1), 0.16);
				midRockDrawn = true;
			}
			const fill = color(Math.round(cluster.depthT * 2));
			out += coralCluster(
				cluster.x,
				cluster.baseY,
				cluster.clusterH,
				cluster.depthT,
				fill,
				lerp(0.55, 1, cluster.depthT)
			);
		}
		if (!midRockDrawn) out += seabed(height * 0.76, height * 0.045, color(1), 0.16);

		// Kipas depan menyela di sela rumpun dekat dasar, lalu dasar dekat
		// tipis menanam semua pangkalnya.
		for (const fan of fans.filter((f) => f.depthT >= 0.5)) {
			out += seaFan(fan, fanBaseY(fan), lerp(0.78, 1, fan.depthT));
		}
		out += seabed(height * 0.98, height * 0.01, color(1), 0.8);

		// Gelembung kecil naik dari sela karang sampai dekat permukaan.
		const bubbleCount = density * 5;
		for (let i = 0; i < bubbleCount; i++) {
			const source = clusters[Math.floor(rng() * clusters.length)];
			const cx = clamp(
				source.x + lerp(-1, 1, rng()) * unit * 0.08 * (0.5 + spreadT),
				unit * 0.02,
				width - unit * 0.02
			);
			const cy = height * (0.05 + rng() ** 1.2 * 0.8);
			out += el('circle', {
				cx,
				cy,
				r: Math.max(1.3, unit * lerp(0.004, 0.011, rng())),
				fill: bubbleColor,
				'fill-opacity': 0.14,
				stroke: bubbleColor,
				'stroke-width': Math.max(1, unit * 0.0026),
				'stroke-opacity': lerp(0.3, 0.65, rng())
			});
		}
		return out;
	}
};

export default coralReef;
