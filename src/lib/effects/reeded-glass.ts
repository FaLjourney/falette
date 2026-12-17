import { el } from '../engine/svg';
import type { EffectModule } from './types';

/**
 * Profil satu reed dari tepi kiri ke kanan: [offset, warna, opasitas dasar].
 * Bayangan pekat di kedua alur (tepi), highlight putih asimetris agak kiri
 * dari tengah — meniru biasan flute silindris kaca bergaris. Putih/hitam
 * transparan saja, jadi bekerja di atas pola apa pun dan kedua varian.
 */
const PROFILE: readonly (readonly [number, string, number])[] = [
	[0, '#000000', 0.55],
	[0.07, '#000000', 0.3],
	[0.16, '#ffffff', 0.04],
	[0.27, '#ffffff', 0.2],
	[0.34, '#ffffff', 0.46],
	[0.42, '#ffffff', 0.16],
	[0.58, '#ffffff', 0.03],
	[0.74, '#000000', 0.1],
	[0.9, '#000000', 0.32],
	[1, '#000000', 0.55]
];

/** Kaca bergaris vertikal membiaskan warna di belakangnya (katalog efek). */
const reededGlass: EffectModule = {
	id: 'reeded-glass',
	name: 'Reeded Glass',
	generate({ width, height, strength, rng }) {
		const s = Math.min(1, Math.max(0, strength));
		if (s === 0) return '';
		// Lebar reed mengikuti lebar kanvas (~44 reed melintang), dibatasi
		// agar tetap terbaca di kanvas kecil dan tidak raksasa di 8K.
		const reed = Math.min(160, Math.max(6, width / 44));
		// Fase awal dari seed: posisi alur bergeser antar-desain.
		const phase = rng() * reed;
		const stops = PROFILE.map(([offset, color, opacity]) =>
			el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity * s })
		).join('');
		const gradient = el(
			'linearGradient',
			{ id: 'reeded-glass-flute', x1: 0, y1: 0, x2: 1, y2: 0 },
			stops
		);
		const pattern = el(
			'pattern',
			{
				id: 'reeded-glass-reeds',
				patternUnits: 'userSpaceOnUse',
				x: -phase,
				width: reed,
				height
			},
			el('rect', { width: reed, height, fill: 'url(#reeded-glass-flute)' })
		);
		// Selubung putih sangat tipis: kesan buram kaca di atas biasan.
		const frost = el('rect', { width, height, fill: '#ffffff', opacity: 0.05 * s });
		const reeds = el('rect', { width, height, fill: 'url(#reeded-glass-reeds)' });
		return el('defs', {}, gradient + pattern) + frost + reeds;
	}
};

export default reededGlass;
