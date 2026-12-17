import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 56, max: 140, step: 4, default: 96 };
const STRETCH: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.55 };
const ANGLE: NumberParamDef = { type: 'number', min: -36, max: 36, step: 4, default: 12 };

const COLORS = 5;
const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/**
 * Medan nilai seperti terang-gelap foto (gumpalan lembut di atas gradasi),
 * lalu piksel di atas ambang pada tiap kolom diurutkan terang ke gelap
 * menjadi goresan gradasi panjang khas glitch pixel sort. Nilai dipetakan
 * ke latar + lima warna palet sebagai pita terang-gelap.
 */
const pixelSort: PatternModule = {
	id: 'pixel-sort',
	name: 'Pixel Sort',
	category: 'retro-digital',
	params: { density: DENSITY, stretch: STRETCH, angle: ANGLE },
	// Di thumbnail kolom lebih kasar dan goresan lebih panjang agar terbaca.
	thumbParams: { density: 60, stretch: 0.7 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const density = Number(params.density);
		const stretch = Number(params.stretch);
		const angle = Number(params.angle);
		const rad = (angle * Math.PI) / 180;
		const cx = width / 2;
		const cy = height / 2;
		const diag = Math.hypot(width, height);
		// Kisi hidup di bingkai terputar sebesar angle; rentang u/v adalah
		// kotak pembatas kanvas dalam bingkai itu, jadi goresan miring tetap
		// menutupi sudut-sudut. density = sel melintasi diagonal, sehingga
		// kolom/baris tak pernah melebihi density (maks 140).
		const eu = (width * Math.abs(Math.cos(rad)) + height * Math.abs(Math.sin(rad))) / 2;
		const ev = (width * Math.abs(Math.sin(rad)) + height * Math.abs(Math.cos(rad))) / 2;
		const step = diag / density;
		const cols = Math.ceil((2 * eu) / step);
		const rows = Math.ceil((2 * ev) / step);
		const cw = (2 * eu) / cols;
		const ch = (2 * ev) / rows;
		// Seed: tiga gumpalan tonal (dua terang, satu gelap), arah gradasi
		// dasar, riak sinus, dan geseran urutan warna. Urutan rng tetap apa
		// pun parameternya, jadi mengubah parameter tidak mengacak medan.
		const blobs = [0, 1, 2].map((i) => ({
			x: lerp(0.1, 0.9, rng()),
			y: lerp(0.08, 0.92, rng()),
			sigma: lerp(0.16, 0.36, rng()),
			weight: (i === 2 ? -1 : 1) * lerp(0.5, 1, rng())
		}));
		const dir = rng() * Math.PI * 2;
		const rippleFreq = lerp(2, 5, rng());
		const ripplePhase = rng() * Math.PI * 2;
		const colorOffset = Math.floor(rng() * COLORS);
		// Medan nilai per sel, dinormalisasi ke 0..1 supaya ambang urut
		// selalu punya segmen di setiap seed. Jitter kecil memberi tekstur
		// piksel; di dalam segmen terurut ia menjadi gradasi halus.
		const values: number[][] = [];
		let lo = Infinity;
		let hi = -Infinity;
		for (let col = 0; col < cols; col++) {
			const nx = (col + 0.5) / cols;
			const column: number[] = [];
			for (let row = 0; row < rows; row++) {
				const ny = (row + 0.5) / rows;
				let v =
					0.35 +
					0.3 * ((nx - 0.5) * Math.cos(dir) + (ny - 0.5) * Math.sin(dir)) +
					0.07 *
						Math.sin(
							(nx * Math.cos(dir) + ny * Math.sin(dir)) * rippleFreq * Math.PI * 2 + ripplePhase
						);
				for (const blob of blobs) {
					const dx = (nx - blob.x) * ((2 * eu) / diag);
					const dy = (ny - blob.y) * ((2 * ev) / diag);
					v += blob.weight * Math.exp(-(dx * dx + dy * dy) / (2 * blob.sigma ** 2));
				}
				v += (rng() - 0.5) * 0.09;
				column.push(v);
				if (v < lo) lo = v;
				if (v > hi) hi = v;
			}
			values.push(column);
		}
		const span = hi - lo || 1;
		// stretch menurunkan ambang: makin besar, makin panjang segmen yang
		// ikut terurut dan makin jauh goresannya menjalar.
		const threshold = 0.88 - 0.62 * stretch;
		const ramp = [background, ...colors.map((_, i) => colors[(i + colorOffset) % COLORS])];
		let cells = '';
		for (let col = 0; col < cols; col++) {
			const column = values[col].map((v) => (v - lo) / span);
			// Inti pixel sort: tiap rentetan sel di atas ambang diurutkan
			// menurun, terang di atas memudar ke gelap di bawah.
			let row = 0;
			while (row < rows) {
				if (column[row] < threshold) {
					row++;
					continue;
				}
				let end = row + 1;
				while (end < rows && column[end] >= threshold) end++;
				const segment = column.slice(row, end).sort((a, b) => b - a);
				for (let i = 0; i < segment.length; i++) column[row + i] = segment[i];
				row = end;
			}
			// Gambar sebagai run vertikal sewarna; pita latar dilewati karena
			// rect latar di bawahnya sudah sewarna. Lebar/tinggi dilebihkan
			// sedikit agar tak ada celah rambut antar sel terputar.
			let runStart = 0;
			let runBand = Math.min(COLORS, Math.floor(Math.pow(column[0], 0.8) * (COLORS + 1)));
			for (let r = 1; r <= rows; r++) {
				const band =
					r < rows ? Math.min(COLORS, Math.floor(Math.pow(column[r], 0.8) * (COLORS + 1))) : -1;
				if (band === runBand) continue;
				if (runBand > 0) {
					cells += el('rect', {
						x: cx - eu + col * cw,
						y: cy - ev + runStart * ch,
						width: cw + 0.5,
						height: (r - runStart) * ch + 0.5,
						fill: ramp[runBand]
					});
				}
				runStart = r;
				runBand = band;
			}
		}
		const out = el('rect', { width, height, fill: background });
		return out + el('g', { transform: `rotate(${num(angle)} ${num(cx)} ${num(cy)})` }, cells);
	}
};

export default pixelSort;
