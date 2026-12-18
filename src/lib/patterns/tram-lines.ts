import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 2, max: 8, step: 1, default: 4 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.55 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.5, max: 2.2, step: 0.1, default: 1 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Catenary wires and a pantograph crossing over dusk rooftops: two sagging
 * messenger/contact pairs on support poles, diagonal feeder wires cutting
 * across them, and a tram silhouette whose diamond pantograph touches the
 * near contact wire.
 */
const tramLines: PatternModule = {
	id: 'tram-lines',
	name: 'Tram Lines',
	category: 'lines-flow',
	params: { density: DENSITY, curve: CURVE, thickness: THICKNESS },
	// Tiang lebih sedikit, lengkung lebih dalam, kabel lebih tebal supaya
	// siluet pantograf dan katenarinya terbaca di thumbnail.
	thumbParams: { density: 3, curve: 0.7, thickness: 1.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const poles = Math.round(Number(params.density));
		const curve = Number(params.curve);
		const unit = Math.min(width, height);
		const wire = Math.max(0.8, unit * 0.0055 * Number(params.thickness));
		const post = wire * 2.1;
		// Seed: palette rotation, sun, pantograph position, lit windows.
		const offset = Math.floor(rng() * COLORS);
		const c = (i: number) => colors[(i + offset) % COLORS];
		const sunX = width * lerp(0.16, 0.84, rng());
		const litRate = lerp(0.75, 1.25, rng());

		const line = (
			x1: number,
			y1: number,
			x2: number,
			y2: number,
			stroke: string,
			w: number,
			opacity = 1
		) =>
			el('line', {
				x1,
				y1,
				x2,
				y2,
				stroke,
				'stroke-width': w,
				'stroke-linecap': 'round',
				'stroke-opacity': opacity
			});

		// Satu bentang kabel melengkung: parabola lewat titik tumpu, titik
		// tengahnya turun sejauh sag dari garis lurus antar tumpu.
		const sagFor = (span: number) => Math.min(height * 0.09, curve * span * 0.14);
		const wireY = (baseY: number, sag: number, t: number) => baseY + 4 * sag * t * (1 - t);
		const wirePath = (supports: number[], baseY: number, sagScale: number) => {
			let d = `M${num(supports[0])} ${num(baseY)}`;
			for (let i = 0; i < supports.length - 1; i++) {
				const x1 = supports[i];
				const x2 = supports[i + 1];
				const sag = sagFor(x2 - x1) * sagScale;
				d += ` Q${num((x1 + x2) / 2)} ${num(baseY + 2 * sag)} ${num(x2)} ${num(baseY)}`;
			}
			return d;
		};
		const wireEl = (
			supports: number[],
			baseY: number,
			sagScale: number,
			stroke: string,
			w: number,
			opacity = 1
		) =>
			el('path', {
				d: wirePath(supports, baseY, sagScale),
				fill: 'none',
				stroke,
				'stroke-width': w,
				'stroke-linecap': 'round',
				'stroke-opacity': opacity
			});
		// Penggantung vertikal (dropper) antara kabel messenger dan kontak.
		const droppers = (
			supports: number[],
			topY: number,
			topSag: number,
			bottomY: number,
			bottomSag: number,
			perSpan: number,
			stroke: string,
			opacity: number
		) => {
			let out = '';
			for (let i = 0; i < supports.length - 1; i++) {
				const x1 = supports[i];
				const x2 = supports[i + 1];
				for (let k = 1; k <= perSpan; k++) {
					const t = k / (perSpan + 1);
					const x = lerp(x1, x2, t);
					out += line(
						x,
						wireY(topY, sagFor(x2 - x1) * topSag, t),
						x,
						wireY(bottomY, sagFor(x2 - x1) * bottomSag, t),
						stroke,
						wire * 0.55,
						opacity
					);
				}
			}
			return out;
		};

		let out = el('rect', { width, height, fill: background });
		// Matahari senja rendah dengan halo, pita awan tipis, burung jauh.
		out += el('circle', {
			cx: sunX,
			cy: height * 0.3,
			r: unit * 0.13,
			fill: c(3),
			'fill-opacity': 0.16
		});
		out += el('circle', { cx: sunX, cy: height * 0.3, r: unit * 0.072, fill: c(3) });
		for (let i = 0; i < 3; i++) {
			const cy = height * lerp(0.07, 0.24, rng());
			const cx = width * rng();
			const len = unit * lerp(0.16, 0.34, rng());
			out += line(cx - len / 2, cy, cx + len / 2, cy, c(4), wire * 1.7, 0.3);
		}
		for (let i = 0; i < 3; i++) {
			const bx = width * lerp(0.08, 0.92, rng());
			const by = height * lerp(0.1, 0.26, rng());
			const s = unit * 0.016;
			out += el('path', {
				d: `M${num(bx - s)} ${num(by)} Q${num(bx - s / 2)} ${num(by - s * 0.7)} ${num(bx)} ${num(by)} Q${num(bx + s / 2)} ${num(by - s * 0.7)} ${num(bx + s)} ${num(by)}`,
				fill: 'none',
				stroke: c(0),
				'stroke-width': wire * 0.8,
				'stroke-linecap': 'round',
				'stroke-opacity': 0.65
			});
		}

		// Dua baris siluet atap: baris jauh samar, baris dekat lebih gelap
		// dengan atap miring, cerobong, antena, dan jendela menyala jarang.
		const groundY = height * 0.9;
		const rooftopRow = (
			topLo: number,
			topHi: number,
			fill: string,
			opacity: number,
			windows: boolean
		) => {
			let row = '';
			const count = clamp(Math.round(width / (unit * 0.17)), 5, 12);
			const weights = Array.from({ length: count }, () => lerp(0.65, 1.5, rng()));
			const total = weights.reduce((sum, w) => sum + w, 0);
			let x = 0;
			for (let i = 0; i < count; i++) {
				const bw = (weights[i] / total) * width;
				const topY = height * lerp(topLo, topHi, rng());
				const roofH = unit * lerp(0.03, 0.07, rng());
				const pitched = rng() < 0.55;
				const bodyY = pitched ? topY + roofH : topY;
				row += el('rect', {
					x,
					y: bodyY,
					width: bw,
					height: groundY - bodyY,
					fill,
					'fill-opacity': opacity
				});
				if (pitched) {
					row += el('polygon', {
						points: `${num(x - bw * 0.03)},${num(bodyY)} ${num(x + bw * lerp(0.35, 0.65, rng()))},${num(topY)} ${num(x + bw * 1.03)},${num(bodyY)}`,
						fill,
						'fill-opacity': opacity
					});
				} else if (rng() < 0.6) {
					// Cerobong di atap datar.
					const cw = Math.max(2, unit * 0.02);
					row += el('rect', {
						x: x + bw * lerp(0.15, 0.8, rng()),
						y: topY - unit * 0.045,
						width: cw,
						height: unit * 0.045,
						fill,
						'fill-opacity': opacity
					});
				}
				if (rng() < 0.3) {
					const ax = x + bw * lerp(0.2, 0.8, rng());
					row += line(ax, topY, ax, topY - unit * 0.06, fill, wire * 0.7, opacity);
					row += line(
						ax - unit * 0.02,
						topY - unit * 0.045,
						ax + unit * 0.02,
						topY - unit * 0.045,
						fill,
						wire * 0.7,
						opacity
					);
				}
				if (windows) {
					const cols = clamp(Math.round(bw / (unit * 0.09)), 1, 3);
					const rows = 2;
					for (let r = 0; r < rows; r++) {
						for (let col = 0; col < cols; col++) {
							if (rng() >= 0.32 * litRate) continue;
							row += el('rect', {
								x: x + ((col + 0.3) / cols) * bw,
								y: bodyY + unit * 0.035 + r * unit * 0.065,
								width: Math.max(1.5, unit * 0.018),
								height: unit * 0.028,
								fill: c(3),
								'fill-opacity': 0.85
							});
						}
					}
				}
				x += bw;
			}
			return row;
		};
		out += rooftopRow(0.47, 0.58, c(1), 0.38, false);
		out += rooftopRow(0.56, 0.68, c(1), 0.85, true);
		out += el('rect', {
			x: 0,
			y: groundY,
			width,
			height: height - groundY,
			fill: c(4),
			'fill-opacity': 0.5
		});

		// Tiang penyangga: posisi menentukan titik tumpu kabel dekat; kabel
		// jauh bertumpu di titik tengah antar tiang supaya lapisannya terasa.
		const poleXs = Array.from({ length: poles }, (_, i) =>
			clamp(
				width * ((i + 0.5) / poles) + unit * lerp(-0.02, 0.02, rng()),
				unit * 0.04,
				width - unit * 0.04
			)
		);
		const nearSupports = [-width * 0.06, ...poleXs, width * 1.06];
		const farSupports = [
			-width * 0.06,
			...poleXs.slice(0, -1).map((x, i) => (x + poleXs[i + 1]) / 2),
			width * 1.06
		];
		const farMessengerY = height * 0.17;
		const farContactY = height * 0.27;
		const nearMessengerY = height * 0.37;
		const nearContactY = height * 0.5;
		// Katenari jauh lebih tipis dan samar, katenari dekat jadi subjek.
		out += droppers(farSupports, farMessengerY, 0.8, farContactY, 0.15, 2, c(4), 0.5);
		out += wireEl(farSupports, farMessengerY, 0.8, c(4), wire * 0.75, 0.65);
		out += wireEl(farSupports, farContactY, 0.15, c(4), wire * 0.85, 0.75);
		out += droppers(nearSupports, nearMessengerY, 1, nearContactY, 0.18, 3, c(0), 0.8);
		out += wireEl(nearSupports, nearMessengerY, 1, c(0), wire);
		out += wireEl(nearSupports, nearContactY, 0.18, c(0), wire * 1.25);

		// Kabel pengumpan diagonal bersilangan memotong kedua katenari.
		const diagonals = 1 + Math.round(poles / 3);
		for (let i = 0; i < diagonals; i++) {
			const down = i % 2 === 0;
			const y1 = height * (down ? lerp(0.06, 0.2, rng()) : lerp(0.34, 0.52, rng()));
			const y2 = height * (down ? lerp(0.34, 0.52, rng()) : lerp(0.06, 0.2, rng()));
			const sag = curve * width * 0.045;
			out += el('path', {
				d: `M${num(-width * 0.04)} ${num(y1)} Q${num(width / 2)} ${num((y1 + y2) / 2 + 2 * sag)} ${num(width * 1.04)} ${num(y2)}`,
				fill: 'none',
				stroke: c(4),
				'stroke-width': wire * 0.8,
				'stroke-linecap': 'round',
				'stroke-opacity': 0.7
			});
		}

		// Tiang di atas kabel: batang, lengan silang atas, penopang miring,
		// dan isolator di titik kabel messenger dekat menempel.
		for (const px of poleXs) {
			const topY = height * 0.13;
			out += line(px, groundY, px, topY, c(0), post);
			out += line(
				px - unit * 0.085,
				height * 0.155,
				px + unit * 0.085,
				height * 0.155,
				c(0),
				post * 0.8
			);
			const dir = px < width / 2 ? 1 : -1;
			out += line(
				px,
				height * 0.26,
				px + dir * unit * 0.085,
				height * 0.155,
				c(0),
				wire * 0.9,
				0.85
			);
			out += line(px, nearMessengerY, px + dir * unit * 0.06, nearMessengerY, c(0), post * 0.7);
			out += el('circle', {
				cx: px + dir * unit * 0.06,
				cy: nearMessengerY,
				r: wire * 1.5,
				fill: c(3)
			});
			out += el('circle', { cx: px, cy: topY, r: wire * 1.3, fill: c(0) });
		}

		// Trem siluet di latar depan: badan, jendela menyala, pintu, garis
		// aksen, lampu depan, bogie, dan rel dengan bantalan.
		const tramX = width * 0.055;
		const tramW = width * 0.89;
		const roofY = height * 0.76;
		const tramBottom = height * 0.93;
		const trackY = height * 0.965;
		out += el('rect', {
			x: tramX,
			y: roofY,
			width: tramW,
			height: tramBottom - roofY,
			rx: unit * 0.035,
			fill: c(2)
		});
		out += line(
			tramX + unit * 0.02,
			height * 0.885,
			tramX + tramW - unit * 0.02,
			height * 0.885,
			c(3),
			wire * 1.6,
			0.9
		);
		const winCount = clamp(Math.round(width / (unit * 0.17)), 4, 10);
		const slot = tramW / winCount;
		for (let i = 0; i < winCount; i++) {
			const lit = rng() < 0.82 * litRate;
			out += el('rect', {
				x: tramX + i * slot + slot * 0.18,
				y: roofY + unit * 0.035,
				width: slot * 0.64,
				height: unit * 0.075,
				rx: unit * 0.012,
				fill: lit ? c(3) : background,
				'fill-opacity': lit ? lerp(0.65, 1, rng()) : 0.35
			});
		}
		for (const t of [0.3, 0.72]) {
			out += el('rect', {
				x: tramX + tramW * t,
				y: roofY + unit * 0.03,
				width: unit * 0.055,
				height: tramBottom - roofY - unit * 0.045,
				fill: 'none',
				stroke: background,
				'stroke-width': wire * 0.9,
				'stroke-opacity': 0.55
			});
		}
		out += el('circle', {
			cx: tramX + tramW - unit * 0.035,
			cy: height * 0.855,
			r: unit * 0.016,
			fill: c(3)
		});
		for (const t of [0.16, 0.78]) {
			out += el('rect', {
				x: tramX + tramW * t,
				y: tramBottom,
				width: tramW * 0.14,
				height: trackY - tramBottom,
				fill: c(0)
			});
		}
		const ties = clamp(Math.round(width / (unit * 0.09)), 8, 28);
		for (let i = 0; i < ties; i++) {
			const tx = ((i + 0.5) / ties) * width;
			out += line(tx, trackY - unit * 0.012, tx, trackY + unit * 0.016, c(0), wire * 1.1, 0.7);
		}
		out += line(0, trackY, width, trackY, c(0), wire * 1.5);

		// Pantograf belah ketupat di atap trem; strip kontaknya menempel
		// persis pada kabel kontak dekat di posisi x-nya, dengan percikan.
		const pantX = width * lerp(0.38, 0.62, rng());
		let stripY = nearContactY;
		for (let i = 0; i < nearSupports.length - 1; i++) {
			const x1 = nearSupports[i];
			const x2 = nearSupports[i + 1];
			if (pantX >= x1 && pantX <= x2) {
				stripY = wireY(nearContactY, sagFor(x2 - x1) * 0.18, (pantX - x1) / (x2 - x1));
			}
		}
		const midY = (roofY + stripY) / 2;
		// Lebar belah ketupat mengikuti tinggi pantograf supaya di layar
		// potret yang tinggi ia tidak jadi terlalu kurus.
		const pantH = roofY - stripY;
		const baseHalf = clamp(pantH * 0.16, unit * 0.04, unit * 0.07);
		const elbowHalf = clamp(pantH * 0.34, unit * 0.09, unit * 0.17);
		const topHalf = clamp(pantH * 0.24, unit * 0.06, unit * 0.11);
		out += line(pantX - baseHalf * 1.5, roofY, pantX + baseHalf * 1.5, roofY, c(0), post * 0.8);
		for (const s of [-1, 1]) {
			out += el('circle', {
				cx: pantX + s * baseHalf,
				cy: roofY - wire,
				r: wire * 1.4,
				fill: c(3)
			});
			out += line(pantX + s * baseHalf, roofY, pantX + s * elbowHalf, midY, c(0), post * 0.85);
			out += line(pantX + s * elbowHalf, midY, pantX + s * topHalf, stripY, c(0), post * 0.85);
			out += el('circle', { cx: pantX + s * elbowHalf, cy: midY, r: wire * 1.5, fill: c(0) });
		}
		out += line(pantX - baseHalf, roofY, pantX + elbowHalf, midY, c(0), wire * 0.8, 0.6);
		out += line(pantX - elbowHalf, midY, pantX + elbowHalf, midY, c(0), wire * 0.8, 0.6);
		out += line(pantX - topHalf * 1.45, stripY, pantX + topHalf * 1.45, stripY, c(0), post);
		for (const s of [-1, 1]) {
			out += line(
				pantX + s * topHalf * 1.45,
				stripY,
				pantX + s * topHalf * 1.7,
				stripY + unit * 0.018,
				c(0),
				post * 0.8
			);
		}
		// Percikan kontak kecil di atas strip.
		for (let i = 0; i < 3; i++) {
			const sx = pantX + unit * lerp(-0.05, 0.05, rng());
			out += line(
				sx,
				stripY - wire,
				sx + unit * lerp(-0.02, 0.02, rng()),
				stripY - unit * lerp(0.02, 0.04, rng()),
				c(3),
				wire * 0.9
			);
		}
		return out;
	}
};

export default tramLines;
