import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 4, step: 0.25, default: 2 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0, max: 3, step: 0.1, default: 1.4 };
const LAYERS: NumberParamDef = { type: 'number', min: 3, max: 18, step: 1, default: 10 };

const COLORS = 5;
// Sisi terpanjang grid; sel persegi mengikuti rasio kanvas.
const GRID = 120;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Noise dibengkokkan noise lain dua kali, seperti cat cair atau asap. */
const domainWarp: PatternModule = {
	id: 'domain-warp',
	name: 'Domain Warp',
	category: 'organic',
	params: { frequency: FREQUENCY, amplitude: AMPLITUDE, layers: LAYERS },
	// Fitur lebih besar dan pita lebih sedikit supaya pusarannya terbaca kecil.
	thumbParams: { frequency: 1.5, layers: 7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const frequency = Number(params.frequency);
		const amplitude = Number(params.amplitude);
		const layers = Math.round(Number(params.layers));

		// Seed: kunci hash kisi dan geseran medan, supaya tiap seed pusaran baru.
		const seed = Math.floor(rng() * 0x7fffffff);
		const offsetX = rng() * 64;
		const offsetY = rng() * 64;

		// Value noise: nilai acak deterministik di titik kisi, diinterpolasi halus.
		const hash = (x: number, y: number) => {
			let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
			h = Math.imul(h ^ (h >>> 13), 1274126177);
			return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
		};
		const noise = (x: number, y: number) => {
			const x0 = Math.floor(x);
			const y0 = Math.floor(y);
			const fx = smooth(x - x0);
			const fy = smooth(y - y0);
			return lerp(
				lerp(hash(x0, y0), hash(x0 + 1, y0), fx),
				lerp(hash(x0, y0 + 1), hash(x0 + 1, y0 + 1), fx),
				fy
			);
		};
		// Tiga oktaf: bentuk besar dari oktaf pertama, rincian dari sisanya.
		const fbm = (x: number, y: number) => {
			let sum = 0;
			let amp = 0.5;
			let px = x;
			let py = y;
			for (let octave = 0; octave < 3; octave++) {
				sum += amp * noise(px, py);
				px = px * 2.03 + 17.3;
				py = py * 2.03 + 9.1;
				amp *= 0.5;
			}
			return sum / 0.875;
		};
		// Bengkokan ganda: q menggeser r, r menggeser titik sampel akhir.
		const field = (x: number, y: number) => {
			const qx = fbm(x, y) - 0.5;
			const qy = fbm(x + 5.2, y + 1.3) - 0.5;
			const rx = fbm(x + amplitude * qx + 1.7, y + amplitude * qy + 9.2) - 0.5;
			const ry = fbm(x + amplitude * qx + 8.3, y + amplitude * qy + 2.8) - 0.5;
			return fbm(x + amplitude * rx, y + amplitude * ry);
		};

		// Pita warna bolak-balik latar -> warna terakhir -> latar, jadi
		// lapisan bertumpuk tanpa lompatan kasar di ujung palet.
		const stops = [background, ...colors];
		const period = 2 * (stops.length - 1);
		const stopAt = (band: number) => {
			const idx = band % period;
			return idx < stops.length ? idx : period - idx;
		};

		const cell = Math.max(width, height) / GRID;
		const cols = Math.max(1, Math.ceil(width / cell));
		const rows = Math.max(1, Math.ceil(height / cell));
		const cellW = width / cols;
		const cellH = height / rows;
		const short = Math.min(width, height);

		// Run sewarna sebaris digabung, lalu semua run sewarna jadi satu path;
		// pita latar tidak digambar karena rect latar sudah menutupinya.
		const paths: string[] = Array.from({ length: stops.length }, () => '');
		for (let row = 0; row < rows; row++) {
			const y = row * cellH;
			const py = ((row + 0.5) * cellH * frequency) / short + offsetY;
			let col = 0;
			while (col < cols) {
				const bandAt = (c: number) => {
					const px = ((c + 0.5) * cellW * frequency) / short + offsetX;
					// fbm berkumpul di sekitar 0,5; rentang ini memakai seluruh palet.
					const t = clamp((field(px, py) - 0.24) / 0.52, 0, 1);
					return Math.min(layers - 1, Math.floor(t * layers));
				};
				const stop = stopAt(bandAt(col));
				const start = col;
				col++;
				while (col < cols && stopAt(bandAt(col)) === stop) col++;
				if (stop === 0) continue;
				// Lebar/tinggi dilebihkan sedikit supaya tak ada garis rambut antar sel.
				const w = (col - start) * cellW + 0.4;
				paths[stop] += `M${num(start * cellW)} ${num(y)}h${num(w)}v${num(cellH + 0.4)}h${num(-w)}Z`;
			}
		}

		let out = el('rect', { width, height, fill: background });
		for (let i = 1; i < stops.length; i++) {
			if (paths[i]) out += el('path', { d: paths[i], fill: stops[i] });
		}
		return out;
	}
};

export default domainWarp;
