import { el } from '../engine/svg';
import type { EffectModule } from './types';

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Angka matriks warna: 3 desimal cukup, tanpa nol ekor. */
const m = (n: number) => String(Number(n.toFixed(3)));

/**
 * Tekstur bintik halus seperti butiran film di atas pola apa pun.
 *
 * Satu `feTurbulence` dipecah dua cabang `feColorMatrix` dalam satu filter:
 * kanal R menjadi bintik hitam, kanal G terbalik menjadi bintik putih, lalu
 * digabung `feMerge`. Tanpa blend-mode, jadi hasil sama di pratinjau, ekspor
 * PNG (dirender dari SVG di browser), dan SVG mandiri. Dua arah bintik membuat
 * grain terbaca di latar terang maupun gelap; varian hanya menggeser bobotnya
 * sedikit ke arah yang kontras dengan latar.
 */
const grain: EffectModule = {
	id: 'grain',
	name: 'Grain',
	generate({ width, height, strength, rng, variant }) {
		const s = clamp01(strength);
		if (s === 0) return '';

		// Seed dari rng desain: pola + seed sama selalu menghasilkan grain sama.
		const seed = Math.floor(rng() * 100000);
		// Ukuran butir mengikuti sisi terpendek, dijepit 1–2,6 unit: tetap
		// terbaca di thumbnail, tetap halus (bukan bercak) di wallpaper besar.
		const grainSize = Math.min(2.6, Math.max(1, Math.min(width, height) / 360));
		// Sedikit variasi skala per seed agar grain tidak terasa seragam.
		const baseFrequency = (0.85 / grainSize) * (0.9 + rng() * 0.2);

		// Strength mengendalikan kepekatan (opacity) sekaligus kerapatan:
		// ambang turun dan kontras alfa naik, jadi bintik makin banyak dan
		// pekat. Lantai opacity membuat strength kecil tetap samar terlihat;
		// plafonnya menjaga pola tidak tenggelam di strength penuh.
		const opacity = 0.07 + 0.27 * Math.pow(s, 1.1);
		const contrast = 2.1 + 0.5 * s;
		const threshold = 0.455 - 0.065 * s;
		// Bintik yang kontras dengan latar sedikit lebih kuat dari lawannya.
		const darkK = contrast * (variant === 'light' ? 1.15 : 0.8);
		const lightK = contrast * (variant === 'light' ? 0.8 : 1.15);

		// Alfa hitam = darkK·(R − threshold); alfa putih = lightK·((1−threshold) − G).
		// Di luar rentang itu alfa dijepit 0–1 oleh renderer, membentuk bintik.
		const darkMatrix =
			`0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ` + `${m(darkK)} 0 0 0 ${m(-darkK * threshold)}`;
		const lightMatrix =
			`0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 ` + `0 ${m(-lightK)} 0 0 ${m(lightK * (1 - threshold))}`;

		const filter = el(
			'filter',
			{
				id: 'grain-filter',
				x: '0',
				y: '0',
				width: '100%',
				height: '100%',
				'color-interpolation-filters': 'sRGB'
			},
			el('feTurbulence', {
				type: 'fractalNoise',
				baseFrequency: Number(baseFrequency.toFixed(4)),
				numOctaves: 2,
				seed,
				result: 'grain-noise'
			}) +
				el('feColorMatrix', {
					in: 'grain-noise',
					type: 'matrix',
					values: darkMatrix,
					result: 'grain-dark'
				}) +
				el('feColorMatrix', {
					in: 'grain-noise',
					type: 'matrix',
					values: lightMatrix,
					result: 'grain-light'
				}) +
				el(
					'feMerge',
					{},
					el('feMergeNode', { in: 'grain-dark' }) + el('feMergeNode', { in: 'grain-light' })
				)
		);

		// Isi rect tidak dipakai filter (turbulence menggantikannya); geometrinya
		// yang menentukan wilayah grain seluas kanvas.
		return (
			filter +
			el('rect', {
				x: 0,
				y: 0,
				width,
				height,
				fill: '#000000',
				filter: 'url(#grain-filter)',
				opacity
			})
		);
	}
};

export default grain;
