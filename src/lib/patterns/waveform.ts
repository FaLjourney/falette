import { el } from '../engine/svg';
import type { NumberParamDef, PatternModule } from '../engine/types';

const DENSITY: NumberParamDef = { type: 'number', min: 12, max: 80, step: 1, default: 36 };
const AMPLITUDE: NumberParamDef = { type: 'number', min: 0.2, max: 1, step: 0.05, default: 0.75 };
const THICKNESS: NumberParamDef = { type: 'number', min: 0.2, max: 0.9, step: 0.05, default: 0.55 };

const COLORS = 5;

/** Vertical bars of varying height mirrored around the centre, like an audio waveform. */
const waveform: PatternModule = {
	id: 'waveform',
	name: 'Waveform',
	category: 'retro-digital',
	params: { density: DENSITY, amplitude: AMPLITUDE, thickness: THICKNESS },
	// Batang lebih sedikit dan lebih tebal di thumbnail supaya bentuk gelombangnya terbaca.
	thumbParams: { density: 18, amplitude: 0.85, thickness: 0.6 },
	colorCount: () => COLORS,
	generate({ width, height, params, rng, background, colors }) {
		const count = Math.round(Number(params.density));
		const amplitude = Number(params.amplitude);
		const thickness = Number(params.thickness);

		// Seed: frequencies and phases of three sine layers, so every seed
		// draws a different loudness contour over the bars.
		const layers = [
			{ freq: 1.5 + rng() * 2.5, phase: rng() * Math.PI * 2, weight: 0.55 },
			{ freq: 4 + rng() * 5, phase: rng() * Math.PI * 2, weight: 0.3 },
			{ freq: 9 + rng() * 10, phase: rng() * Math.PI * 2, weight: 0.15 }
		];

		const values: number[] = [];
		for (let i = 0; i < count; i++) {
			const t = count === 1 ? 0.5 : i / (count - 1);
			let raw = 0;
			for (const layer of layers)
				raw += layer.weight * Math.sin(t * layer.freq * Math.PI * 2 + layer.phase);
			// Sedikit kasar per batang, seperti sampel audio, bukan kurva mulus.
			raw += (rng() - 0.5) * 0.12;
			// Tepi lebih pelan daripada tengah, seperti rekaman yang memudar masuk dan keluar.
			const envelope = 0.45 + 0.55 * Math.pow(Math.sin(Math.PI * t), 0.8);
			values.push((0.5 + 0.5 * raw) * envelope);
		}
		// Normalise so the tallest bar always reaches the amplitude limit,
		// whatever contour the seed produced.
		const lo = Math.min(...values);
		const hi = Math.max(...values);
		const span = hi - lo || 1;

		const pad = width * 0.06;
		const slot = (width - pad * 2) / count;
		const barWidth = Math.max(1, slot * thickness);
		const cy = height / 2;
		// Cap by width too, so portrait bars stay a centred band instead of
		// stretching the full height of a tall screen.
		const maxHalf = Math.min(height * 0.44, width * 0.62) * amplitude;

		let out = el('rect', { width, height, fill: background });
		for (let i = 0; i < count; i++) {
			const t = count === 1 ? 0.5 : i / (count - 1);
			const level = Math.pow((values[i] - lo) / span, 0.85);
			const half = Math.max(barWidth / 2, maxHalf * (0.05 + 0.95 * level));
			// Warna berjalan kiri ke kanan dalam lima zona, bukan bergilir per
			// batang, supaya paletnya tenang dan tidak terasa confetti.
			const color = colors[Math.min(COLORS - 1, Math.floor(t * COLORS))];
			out += el('rect', {
				x: pad + i * slot + (slot - barWidth) / 2,
				y: cy - half,
				width: barWidth,
				height: half * 2,
				rx: barWidth / 2,
				fill: color
			});
		}
		return out;
	}
};

export default waveform;
