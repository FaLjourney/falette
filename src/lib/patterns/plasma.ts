import { el, num } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const FREQUENCY: NumberParamDef = { type: 'number', min: 1, max: 6, step: 0.25, default: 2.25 };
const CURVE: NumberParamDef = { type: 'number', min: 0, max: 2, step: 0.1, default: 0.8 };
const SOFTNESS: NumberParamDef = { type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.65 };

const COLORS = 5;
/** Sel pada sisi terpanjang; sisi pendek mengikuti rasio kanvas. */
const LONG_SIDE = 128;

/**
 * Gradasi bergelombang-berpilin dari penjumlahan sinus, efek demoscene:
 * empat gelombang sinus (sumbu x, sumbu y, diagonal, dan radial dari titik
 * seed) dijumlahkan di atas koordinat yang dipilin sebanding jarak dari
 * tengah, lalu nilainya dipetakan siklik ke palet plus latar, jadi pita
 * warna berputar terus mengikuti kontur gelombangnya.
 */
const plasma: PatternModule = {
	id: 'plasma',
	name: 'Plasma',
	category: 'gradient',
	params: { frequency: FREQUENCY, curve: CURVE, softness: SOFTNESS },
	// Gelombang lebih lebar di thumbnail supaya pilinnya terbaca kecil.
	thumbParams: { frequency: 1.5, curve: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const frequency = Number(params.frequency);
		const curve = Number(params.curve);
		const softness = Number(params.softness);

		// Seed: fase tiap gelombang, pusat gelombang radial, putaran awal,
		// dan geseran siklus palet. Jumlah panggilan rng tetap untuk semua
		// nilai parameter, jadi mengubah parameter tidak mengacak ulang fase.
		const phaseX = rng() * Math.PI * 2;
		const phaseY = rng() * Math.PI * 2;
		const phaseDiag = rng() * Math.PI * 2;
		const phaseRadial = rng() * Math.PI * 2;
		const centerX = (rng() - 0.5) * 0.7;
		const centerY = (rng() - 0.5) * 0.7;
		const rotation = rng() * Math.PI;
		const paletteShift = rng();

		const palette = [background, ...colors];
		// Makin lunak, makin sedikit putaran palet melintasi rentang nilai,
		// jadi pitanya lebar dan gradasinya tenang; makin keras, pita rapat.
		const cycles = 2.4 - 1.3 * softness;
		const k = Math.PI * 2 * frequency;
		const minSide = Math.min(width, height);

		const cols =
			width >= height ? LONG_SIDE : Math.max(24, Math.round((LONG_SIDE * width) / height));
		const rows =
			height > width ? LONG_SIDE : Math.max(24, Math.round((LONG_SIDE * height) / width));
		const cellW = width / cols;
		const cellH = height / rows;

		// Run sewarna sebaris digabung, lalu semua run sewarna jadi satu path;
		// pita latar tidak digambar karena rect latar sudah menutupinya.
		const paths: string[] = Array.from({ length: palette.length }, () => '');
		for (let row = 0; row < rows; row++) {
			const y0 = ((row + 0.5) * cellH - height / 2) / minSide;
			let runStart = 0;
			let runIndex = -1;
			const flush = (end: number) => {
				if (runIndex <= 0) return;
				// Lebar/tinggi dilebihkan sedikit supaya tak ada garis rambut antar sel.
				const w = (end - runStart) * cellW + 0.4;
				paths[runIndex] +=
					`M${num(runStart * cellW)} ${num(row * cellH)}h${num(w)}v${num(cellH + 0.4)}h${num(-w)}Z`;
			};
			for (let col = 0; col <= cols; col++) {
				let index = -1;
				if (col < cols) {
					const x0 = ((col + 0.5) * cellW - width / 2) / minSide;
					// Pilin: putaran bertambah sebanding jarak dari tengah.
					const twist = rotation + curve * Math.hypot(x0, y0) * 1.6;
					const cos = Math.cos(twist);
					const sin = Math.sin(twist);
					const x = x0 * cos - y0 * sin;
					const y = x0 * sin + y0 * cos;
					const radial = Math.hypot(x - centerX, y - centerY);
					const sum =
						(Math.sin(k * x + phaseX) +
							Math.sin(k * y + phaseY) +
							Math.sin((k * (x + y)) / Math.SQRT2 + phaseDiag) +
							Math.sin(k * 1.2 * radial + phaseRadial)) /
						4;
					// Jumlah sinus berkumpul di sekitar nol; tanh meregangkannya
					// supaya seluruh palet terpakai, bukan hanya warna tengahnya.
					const value = Math.tanh(sum * 1.5);
					const pos = (value * 0.5 + 0.5) * cycles + paletteShift;
					const wrapped = ((pos % 1) + 1) % 1;
					index = Math.min(palette.length - 1, Math.floor(wrapped * palette.length));
				}
				if (index !== runIndex) {
					flush(col);
					runStart = col;
					runIndex = index;
				}
			}
		}

		let out = el('rect', { width, height, fill: background });
		for (let i = 1; i < palette.length; i++) {
			if (paths[i]) out += el('path', { d: paths[i], fill: palette[i] });
		}
		return out;
	}
};

export default plasma;
