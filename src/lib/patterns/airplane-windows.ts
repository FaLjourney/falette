import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 6, step: 1, default: 3 };
const SIZE: NumberParamDef = { type: 'number', min: 0.6, max: 1.5, step: 0.05, default: 1 };
const SPREAD: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/**
 * Cap lunak: di bawah `knee` nilai lewat apa adanya, di atasnya melengkung
 * mendekati `limit` tanpa pernah menyentuhnya, jadi parameter yang
 * mendorongnya tetap bergerak walau makin kecil langkahnya.
 */
const softCap = (v: number, knee: number, limit: number) =>
	v <= knee ? v : knee + (limit - knee) * Math.tanh((v - knee) / (limit - knee));

interface Scene {
	kind: number;
	skyShift: number;
	sunX: number;
	sunY: number;
	sunR: number;
	cloudX: number;
	cloudY: number;
	cloudW: number;
	cloud2X: number;
	cloud2Y: number;
	horizon: number;
	shade: number;
	stars: Array<[number, number, number]>;
}

/**
 * Deretan jendela pesawat oval berbingkai di dinding kabin, tiap jendela
 * membuka pemandangan langit yang berbeda: matahari dan awan, lautan awan,
 * bukit di horizon, bulan sabit berbintang, sayap, atau fajar berlapis.
 * `density` jumlah jendela per deret, `size` besar jendela dalam selnya,
 * `spread` jarak antar deret sekaligus geseran selang-selingnya.
 */
const airplaneWindows: PatternModule = {
	id: 'airplane-windows',
	name: 'Airplane Windows',
	category: 'geometry',
	params: { density: DENSITY, size: SIZE, spread: SPREAD },
	// Tiga jendela besar per deret supaya bingkai dan awannya terbaca kecil.
	thumbParams: { density: 3, size: 1.2, spread: 0.35 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const cols = Math.round(Number(params.density));
		const size = Number(params.size);
		const spread = Number(params.spread);

		// Jendela oval tegak, tinggi 1,38× lebarnya. Lebar dasar diambil dari
		// yang lebih sempit antara sel kolom dan tinggi kanvas, lalu `size`
		// mengalikannya: begitu size selalu menggerakkan jendela, termasuk di
		// kanvas lebar-pendek yang dulu mentok cap tinggi. Cap lunak menjaga
		// jendela tak pernah menyentuh tepi selnya (limit 0,92 sel) dan tak
		// pernah setinggi kanvas (limit lebar 0,64×tinggi, jadi tinggi
		// jendela selalu di bawah 0,89×tinggi kanvas).
		const cellW = width / cols;
		const baseW = Math.min(cellW * 0.62, height * 0.52);
		const winW = softCap(
			softCap(baseW * size, cellW * 0.8, cellW * 0.92),
			height * 0.52,
			height * 0.64
		);
		const winH = winW * 1.38;
		// Deret mengisi tinggi kanvas; spread merenggangkan jarak antar deret
		// sehingga deretnya berkurang. Jumlah deret di-clamp dari tinggi
		// jendela: pitch tak boleh di bawah 1,08×tinggi jendela, kalau tidak
		// pembulatan deret ke atas membuat bingkai terkliping di tepi kanvas
		// dan bertumpang-tindih antar deret. Jumlah jendela dibatasi agar
		// elemen tetap jauh di bawah batas pada kanvas ekstrem.
		const targetPitch = winH * lerp(1.18, 1.85, spread);
		const maxRows = Math.floor(height / (winH * 1.08) + 1e-9);
		const rows = clamp(
			Math.min(Math.round(height / targetPitch), maxRows),
			1,
			Math.floor(120 / cols)
		);
		const pitchY = height / rows;
		const stagger = Math.min(cellW * 0.16 * spread, ((cellW - winW) / 2) * 0.9);

		// Seed: undian tetap per jendela di muka, urutannya tak tergantung
		// jenis pemandangan, jadi seed sama selalu menghasilkan gambar sama.
		const colorOffset = Math.floor(rng() * COLORS);
		const scenes: Scene[] = [];
		for (let i = 0; i < rows * cols; i++) {
			scenes.push({
				kind: Math.floor(rng() * 6),
				skyShift: 1 + Math.floor(rng() * (COLORS - 1)),
				sunX: lerp(-0.26, 0.26, rng()),
				sunY: lerp(-0.34, -0.08, rng()),
				sunR: lerp(0.1, 0.17, rng()),
				cloudX: lerp(-0.24, 0.24, rng()),
				cloudY: lerp(-0.05, 0.3, rng()),
				cloudW: lerp(0.42, 0.66, rng()),
				cloud2X: lerp(-0.3, 0.3, rng()),
				cloud2Y: lerp(-0.32, 0.05, rng()),
				horizon: lerp(0.16, 0.34, rng()),
				shade: rng() < 0.25 ? lerp(0.16, 0.4, rng()) : (rng(), 0),
				stars: Array.from({ length: 5 }, () => [rng(), rng(), rng()] as [number, number, number])
			});
		}

		const frame = colors[colorOffset % COLORS];
		const accent = colors[(colorOffset + 3) % COLORS];
		const detail = colors[(colorOffset + 4) % COLORS];
		const soft = colors[(colorOffset + 2) % COLORS];

		let out = el('rect', { width, height, fill: background });

		// Pita cheatline kabin di belakang tiap deret jendela. Tingginya
		// dibatasi pitch supaya pita antar deret tak bertumpang-tindih
		// (opasitasnya berlipat) saat deretnya rapat.
		const bandH = Math.min(winH * 1.16, pitchY);
		for (let r = 0; r < rows; r++) {
			const cy = pitchY * (r + 0.5);
			out += el('rect', {
				x: 0,
				y: cy - bandH / 2,
				width,
				height: bandH,
				fill: frame,
				opacity: 0.13
			});
			out += el('line', {
				x1: 0,
				y1: cy - bandH / 2,
				x2: width,
				y2: cy - bandH / 2,
				stroke: frame,
				'stroke-width': Math.max(1, winW * 0.012),
				opacity: 0.28
			});
		}

		const frameT = winW * 0.09;
		const innerW = winW - frameT * 2;
		const innerH = winH - frameT * 2;

		/** Awan tenang: tiga elips warna latar di atas langit berwarna. */
		const cloud = (cx: number, cy: number, w: number, opacity: number) => {
			let s = '';
			const puffs: Array<[number, number, number, number]> = [
				[0, 0.05, 0.5, 0.17],
				[-0.22, -0.04, 0.3, 0.2],
				[0.2, -0.08, 0.34, 0.24]
			];
			for (const [dx, dy, rx, ry] of puffs) {
				s += el('ellipse', {
					cx: cx + dx * w,
					cy: cy + dy * w,
					rx: rx * w,
					ry: ry * w,
					fill: background,
					opacity
				});
			}
			return s;
		};

		for (let r = 0; r < rows; r++) {
			for (let c = 0; c < cols; c++) {
				const i = r * cols + c;
				const scene = scenes[i];
				const cx = cellW * (c + 0.5) + (r % 2 ? stagger : -stagger);
				const cy = pitchY * (r + 0.5);
				const sky = colors[(colorOffset + scene.skyShift) % COLORS];
				const clipId = `airplane-windows-clip-${i}`;
				const ix = cx - innerW / 2;
				const iy = cy - innerH / 2;

				// Bingkai luar oval, lalu kaca yang dipotong bentuk dalam.
				out += el('rect', {
					x: cx - winW / 2,
					y: cy - winH / 2,
					width: winW,
					height: winH,
					rx: winW * 0.44,
					fill: frame
				});
				out += el(
					'defs',
					{},
					el(
						'clipPath',
						{ id: clipId },
						el('rect', { x: ix, y: iy, width: innerW, height: innerH, rx: innerW * 0.44 })
					)
				);

				let glass = el('rect', { x: ix, y: iy, width: innerW, height: innerH, fill: sky });
				const sunCx = cx + scene.sunX * innerW;
				const sunCy = cy + scene.sunY * innerH;
				const sunR = scene.sunR * innerW;
				if (scene.kind === 0) {
					// Matahari dan dua awan melayang.
					glass += el('circle', { cx: sunCx, cy: sunCy, r: sunR, fill: accent });
					glass += cloud(
						cx + scene.cloudX * innerW,
						cy + scene.cloudY * innerH,
						scene.cloudW * innerW,
						0.92
					);
					glass += cloud(
						cx + scene.cloud2X * innerW,
						cy + scene.cloud2Y * innerH,
						scene.cloudW * 0.62 * innerW,
						0.75
					);
				} else if (scene.kind === 1) {
					// Lautan awan di bawah, matahari kecil di atasnya.
					glass += el('circle', { cx: sunCx, cy: sunCy, r: sunR * 0.8, fill: accent });
					for (const [dx, dy, w, op] of [
						[-0.34, 0.34, 0.95, 0.95],
						[0.3, 0.3, 1.05, 0.95],
						[0, 0.46, 1.25, 1]
					] as Array<[number, number, number, number]>) {
						glass += cloud(cx + dx * innerW, cy + dy * innerH, w * innerW, op);
					}
				} else if (scene.kind === 2) {
					// Bukit atau laut di horizon, matahari rendah.
					const hy = cy + scene.horizon * innerH;
					glass += el('circle', { cx: sunCx, cy: hy - sunR * 0.7, r: sunR, fill: accent });
					glass += el('ellipse', {
						cx: cx - innerW * 0.42,
						cy: hy + innerH * 0.3,
						rx: innerW * 0.72,
						ry: innerH * 0.34,
						fill: soft,
						opacity: 0.85
					});
					glass += el('ellipse', {
						cx: cx + innerW * 0.45,
						cy: hy + innerH * 0.38,
						rx: innerW * 0.78,
						ry: innerH * 0.36,
						fill: detail
					});
					glass += cloud(
						cx + scene.cloud2X * innerW,
						cy + scene.cloud2Y * innerH,
						scene.cloudW * 0.7 * innerW,
						0.8
					);
				} else if (scene.kind === 3) {
					// Bulan sabit dan bintang, awan tipis di bawah.
					glass += el('circle', { cx: sunCx, cy: sunCy, r: sunR, fill: background });
					glass += el('circle', {
						cx: sunCx + sunR * 0.55,
						cy: sunCy - sunR * 0.3,
						r: sunR * 0.85,
						fill: sky
					});
					for (const [sx, sy, sr] of scene.stars) {
						glass += el('circle', {
							cx: ix + innerW * (0.14 + sx * 0.72),
							cy: iy + innerH * (0.08 + sy * 0.5),
							r: Math.max(0.8, innerW * (0.012 + sr * 0.014)),
							fill: background,
							opacity: 0.9
						});
					}
					glass += cloud(
						cx + scene.cloudX * innerW,
						cy + innerH * 0.36,
						scene.cloudW * innerW,
						0.85
					);
				} else if (scene.kind === 4) {
					// Sayap pesawat melintas di sudut bawah jendela.
					glass += el('circle', { cx: sunCx, cy: sunCy, r: sunR * 0.85, fill: accent });
					glass += cloud(
						cx + scene.cloud2X * innerW,
						cy + scene.cloud2Y * innerH,
						scene.cloudW * 0.75 * innerW,
						0.85
					);
					const wingBase = cy + innerH * 0.5;
					const wingTipY = cy + innerH * lerp(0.02, 0.16, scene.horizon);
					glass += el('path', {
						d:
							`M${num(ix - innerW * 0.05)} ${num(wingBase)} ` +
							`L${num(cx + innerW * 0.52)} ${num(wingTipY)} ` +
							`Q${num(cx + innerW * 0.58)} ${num(wingTipY + innerH * 0.05)} ` +
							`${num(cx + innerW * 0.5)} ${num(wingTipY + innerH * 0.1)} ` +
							`L${num(cx + innerW * 0.1)} ${num(wingBase)} Z`,
						fill: detail
					});
					glass += el('line', {
						x1: ix + innerW * 0.06,
						y1: wingBase - innerH * 0.04,
						x2: cx + innerW * 0.44,
						y2: wingTipY + innerH * 0.075,
						stroke: background,
						'stroke-width': Math.max(1, innerW * 0.018),
						opacity: 0.55,
						'stroke-linecap': 'round'
					});
				} else {
					// Fajar berlapis: pita langit, matahari separuh di horizon.
					const hy = cy + scene.horizon * innerH;
					for (const [t, op] of [
						[0.45, 0.35],
						[0.72, 0.55]
					] as Array<[number, number]>) {
						glass += el('rect', {
							x: ix,
							y: iy + innerH * t * 0.6,
							width: innerW,
							height: innerH * 0.16,
							fill: accent,
							opacity: op
						});
					}
					glass += el('circle', { cx: sunCx, cy: hy, r: sunR * 1.15, fill: accent });
					glass += el('rect', {
						x: ix,
						y: hy,
						width: innerW,
						height: iy + innerH - hy,
						fill: detail
					});
					glass += cloud(
						cx + scene.cloudX * innerW,
						cy - innerH * 0.28,
						scene.cloudW * 0.8 * innerW,
						0.85
					);
				}

				// Kilau kaca diagonal, lalu tirai jendela bila tertarik turun.
				glass += el('polygon', {
					points:
						`${num(cx - innerW * 0.08)},${num(iy)} ${num(cx + innerW * 0.22)},${num(iy)} ` +
						`${num(cx - innerW * 0.3)},${num(iy + innerH)} ${num(cx - innerW * 0.52)},${num(iy + innerH)}`,
					fill: background,
					opacity: 0.16
				});
				if (scene.shade > 0) {
					const shadeH = innerH * scene.shade;
					glass += el('rect', {
						x: ix,
						y: iy,
						width: innerW,
						height: shadeH,
						fill: frame,
						opacity: 0.94
					});
					glass += el('rect', {
						x: ix + innerW * 0.18,
						y: iy + shadeH - Math.max(2, innerH * 0.018),
						width: innerW * 0.64,
						height: Math.max(2, innerH * 0.018),
						rx: Math.max(1, innerH * 0.009),
						fill: background,
						opacity: 0.7
					});
				}
				out += el('g', { 'clip-path': `url(#${clipId})` }, glass);

				// Bibir dalam bingkai supaya kaca terasa menjorok ke dalam.
				out += el('rect', {
					x: ix,
					y: iy,
					width: innerW,
					height: innerH,
					rx: innerW * 0.44,
					fill: 'none',
					stroke: background,
					'stroke-width': Math.max(1, winW * 0.014),
					opacity: 0.4
				});
			}
		}
		return out;
	}
};

export default airplaneWindows;
