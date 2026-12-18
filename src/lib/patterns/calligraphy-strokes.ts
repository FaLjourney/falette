import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const THICKNESS: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.55 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5 };
const SPREAD: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.6 };

const COLORS = 5;
const SAMPLES = 56;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Pt {
	x: number;
	y: number;
}

/** Cubic Bezier point and derivative (the derivative is the brush velocity). */
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): { point: Pt; velocity: Pt } {
	const u = 1 - t;
	const point = {
		x: u ** 3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t ** 3 * p3.x,
		y: u ** 3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t ** 3 * p3.y
	};
	const velocity = {
		x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
		y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y)
	};
	return { point, velocity };
}

/**
 * Large calligraphy brush strokes stacked like lines of writing. Each stroke
 * is a filled outline, not a stroked path: its width swells where the brush
 * slows and presses on a downstroke, and tapers to a flick at both ends, so
 * the thick-thin rhythm comes from the curve's own velocity. Ragged ink
 * edges, dry-brush streaks and a few splatter drops at the tail finish it.
 * Every stroke is fitted inside the canvas afterwards, so its tapered ends
 * and splatter are never clipped by an edge.
 */
const calligraphyStrokes: PatternModule = {
	id: 'calligraphy-strokes',
	name: 'Calligraphy Strokes',
	category: 'lines-flow',
	params: { thickness: THICKNESS, curve: CURVE, spread: SPREAD },
	// Sapuan lebih tebal dan menyebar di thumbnail supaya ritmenya terbaca.
	thumbParams: { thickness: 0.7, curve: 0.6, spread: 0.45 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const thickness = Number(params.thickness);
		const curve = Number(params.curve);
		const spread = Number(params.spread);
		const unit = Math.min(width, height);
		const baseWidth = unit * lerp(0.028, 0.115, thickness);
		// Spread mengatur dua hal sekaligus: berapa baris sapuan dan seberapa
		// jauh baris-baris itu menyebar dari tengah kanvas.
		const rows = Math.round(lerp(4, 8, spread));
		const coverage = lerp(0.34, 0.92, spread);
		// Seed: urutan warna mulai dari mana.
		const colorOffset = Math.floor(rng() * COLORS);
		let out = el('rect', { width, height, fill: background });
		let strokeIndex = 0;

		const drawStroke = (rowY: number, lengthScale: number, widthScale: number) => {
			// Sapuan dibangun terpisah sambil mencatat kotak pembatasnya, supaya
			// di akhir bisa digeser/dikecilkan utuh ke dalam kanvas.
			let parts = '';
			const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
			const track = (x: number, y: number, pad = 0) => {
				bounds.minX = Math.min(bounds.minX, x - pad);
				bounds.minY = Math.min(bounds.minY, y - pad);
				bounds.maxX = Math.max(bounds.maxX, x + pad);
				bounds.maxY = Math.max(bounds.maxY, y + pad);
			};
			const centreY = clamp(rowY, unit * 0.1, height - unit * 0.1);
			// Seed: letak, panjang, arah gerak, dan bentuk lengkung sapuan ini.
			// Sebagian sapuan menyapu mendatar, sebagian menukik diagonal
			// seperti coretan turun, supaya ritmenya tidak seragam.
			const diagonal = rng() < 0.28;
			const length =
				width * (diagonal ? lerp(0.3, 0.55, rng()) : lerp(0.48, 0.96, rng())) * lengthScale;
			const startX = (width - length) * rng();
			const driftY = diagonal
				? (rng() < 0.5 ? -1 : 1) * unit * lerp(0.22, 0.42, rng())
				: (rng() - 0.5) * height * 0.16;
			const reversed = rng() < 0.3;
			const p0: Pt = { x: reversed ? startX + length : startX, y: centreY };
			const p3: Pt = { x: reversed ? startX : startX + length, y: centreY + driftY };
			const amplitude =
				curve * unit * lerp(0.1, 0.34, rng()) * (diagonal ? 0.55 : 1) * (rng() < 0.5 ? -1 : 1);
			// Sebagian sapuan melengkung satu arah (busur), sebagian berbalik
			// arah di tengah (S), seperti goresan huruf sungguhan.
			const sCurve = rng() < 0.45;
			const p1: Pt = {
				x: lerp(p0.x, p3.x, 0.33),
				y: lerp(p0.y, p3.y, 0.33) + amplitude
			};
			const p2: Pt = {
				x: lerp(p0.x, p3.x, 0.67),
				y: lerp(p0.y, p3.y, 0.67) + amplitude * (sCurve ? -0.7 : 0.85)
			};
			const strokeWidth = baseWidth * widthScale * lerp(0.75, 1.3, rng());
			const color = colors[(strokeIndex + colorOffset) % COLORS];
			const opacity = lerp(0.62, 0.97, rng());
			strokeIndex++;

			// Sampel garis tengah beserta kecepatan kuas di tiap titik.
			const samples = Array.from({ length: SAMPLES + 1 }, (_, s) => {
				const t = s / SAMPLES;
				const { point, velocity } = cubic(p0, p1, p2, p3, t);
				return { t, point, velocity, speed: Math.hypot(velocity.x, velocity.y) };
			});
			const meanSpeed =
				samples.reduce((sum, sample) => sum + sample.speed, 0) / samples.length || 1;

			// Lebar di tiap titik: taper ujung × tekanan (kuas lambat = tebal,
			// kuas cepat = tipis) × arah turun yang lebih menekan.
			const spine = samples.map(({ t, point, velocity, speed }) => {
				// Membengkak cepat di awal gerak, lalu ekor panjang yang menipis.
				const endFade = t > 0.93 ? lerp(1, 0.12, (t - 0.93) / 0.07) : 1;
				const taper = Math.max(0.02, Math.sin(Math.PI * t ** 0.62) ** 0.75) * endFade;
				const pressure = clamp((meanSpeed / Math.max(speed, 1)) ** 0.8, 0.38, 1.8);
				const downstroke = 1 + 0.3 * clamp(velocity.y / Math.max(speed, 1), -1, 1);
				const half = clamp(
					(strokeWidth / 2) * taper * pressure * downstroke,
					unit * 0.0012,
					strokeWidth * 0.95
				);
				const inv = 1 / Math.max(speed, 1);
				return { t, x: point.x, y: point.y, nx: -velocity.y * inv, ny: velocity.x * inv, half };
			});

			// Tepi tinta tidak mulus: gelombang kecil berfase acak di tiap sisi,
			// mereda di ujung supaya taper tetap runcing.
			const edgePhase = Array.from({ length: 4 }, () => rng() * Math.PI * 2);
			const edgeNoise = (t: number, side: number) => {
				const a = edgePhase[side * 2];
				const b = edgePhase[side * 2 + 1];
				const wave = (Math.sin(t * 23 + a) + 0.55 * Math.sin(t * 53 + b)) / 1.55;
				return wave * Math.sin(Math.PI * t) ** 0.5;
			};
			const outline = (scale: number, ragged: number) => {
				let d = '';
				for (let s = 0; s <= SAMPLES; s++) {
					const p = spine[s];
					const half =
						p.half * scale + edgeNoise(p.t, 0) * ragged * (p.half * 0.09 + unit * 0.0012);
					track(p.x + p.nx * half, p.y + p.ny * half);
					d += `${s === 0 ? 'M' : 'L'}${num(p.x + p.nx * half)} ${num(p.y + p.ny * half)}`;
				}
				for (let s = SAMPLES; s >= 0; s--) {
					const p = spine[s];
					const half =
						p.half * scale + edgeNoise(p.t, 1) * ragged * (p.half * 0.09 + unit * 0.0012);
					track(p.x - p.nx * half, p.y - p.ny * half);
					d += `L${num(p.x - p.nx * half)} ${num(p.y - p.ny * half)}`;
				}
				return `${d}Z`;
			};

			parts += el('path', { d: outline(1, 1), fill: color, 'fill-opacity': opacity });
			// Inti tinta yang lebih pekat di tengah sapuan.
			parts += el('path', { d: outline(0.62, 0.4), fill: color, 'fill-opacity': opacity * 0.16 });

			// Serat kuas kering: garis putus-putus sewarna latar mengikuti
			// sapuan, hanya di bagian tengah tempat kuas mulai kehabisan tinta.
			const streakWidth = Math.max(0.8, unit * 0.004);
			for (let streak = 0; streak < 2; streak++) {
				const offset = lerp(-0.48, 0.48, rng());
				let d = '';
				for (let s = 0; s <= SAMPLES; s += 2) {
					const p = spine[s];
					if (p.t < 0.14 || p.t > 0.88) continue;
					track(p.x + p.nx * p.half * offset, p.y + p.ny * p.half * offset, streakWidth / 2);
					d += `${d === '' ? 'M' : 'L'}${num(p.x + p.nx * p.half * offset)} ${num(p.y + p.ny * p.half * offset)}`;
				}
				parts += el('path', {
					d,
					fill: 'none',
					stroke: background,
					'stroke-width': streakWidth,
					'stroke-linecap': 'round',
					'stroke-dasharray': `${num(unit * 0.032)} ${num(unit * 0.02)}`,
					'stroke-opacity': 0.2
				});
			}

			// Percikan tinta di ekor sapuan saat kuas diangkat.
			if (rng() < 0.72) {
				const tail = spine[SAMPLES];
				const dirX = -tail.ny;
				const dirY = tail.nx;
				const drops = 3 + Math.floor(rng() * 5);
				for (let i = 0; i < drops; i++) {
					const along = rng() ** 2 * unit * 0.13;
					const aside = (rng() - 0.5) * unit * 0.07;
					const cx = tail.x + dirX * along + tail.nx * aside;
					const cy = tail.y + dirY * along + tail.ny * aside;
					const r = unit * lerp(0.002, 0.0085, rng());
					track(cx, cy, r);
					parts += el('circle', {
						cx,
						cy,
						r,
						fill: color,
						'fill-opacity': lerp(0.45, 0.85, rng())
					});
				}
			}

			// Pasang sapuan utuh ke dalam kanvas: geser seminimal mungkin, dan
			// kecilkan hanya bila sapuannya sendiri lebih besar dari kanvas.
			// Margin kecil menyisakan napas di ujung runcingnya.
			const margin = Math.min(Math.max(1.5, unit * 0.02), width / 4, height / 4);
			const fitScale = Math.min(
				1,
				(width - margin * 2) / (bounds.maxX - bounds.minX),
				(height - margin * 2) / (bounds.maxY - bounds.minY)
			);
			const tx = clamp(0, margin - bounds.minX * fitScale, width - margin - bounds.maxX * fitScale);
			const ty = clamp(
				0,
				margin - bounds.minY * fitScale,
				height - margin - bounds.maxY * fitScale
			);
			if (fitScale === 1 && tx === 0 && ty === 0) {
				out += parts;
			} else {
				const f = (n: number) => Number(n.toFixed(4));
				out += el('g', { transform: `translate(${f(tx)} ${f(ty)}) scale(${f(fitScale)})` }, parts);
			}
		};

		for (let row = 0; row < rows; row++) {
			const t = rows === 1 ? 0.5 : row / (rows - 1);
			const centreY = height * (0.5 + (t - 0.5) * coverage) + (rng() - 0.5) * unit * 0.05;
			drawStroke(centreY, 1, 1);
			// Kadang satu sapuan pendek pendamping, seperti coretan kedua
			// dalam satu huruf, supaya barisnya tidak seragam.
			if (rng() < 0.45) {
				drawStroke(centreY + (rng() - 0.5) * unit * 0.16, lerp(0.35, 0.6, rng()), 0.55);
			}
		}
		return out;
	}
};

export default calligraphyStrokes;
