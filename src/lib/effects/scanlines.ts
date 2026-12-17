import { el } from '../engine/svg';
import type { EffectModule } from './types';

/** Jumlah baris garis per tinggi kanvas; jarak ikut skala kanvas. */
const ROWS = 200;

/**
 * Garis horizontal tipis berulang seperti layar CRT.
 * Satu <pattern> diulang ke seluruh kanvas, jadi elemen tetap sedikit
 * berapa pun resolusinya. Jarak garis sebanding tinggi kanvas sehingga
 * kerapatan relatif sama di thumbnail maupun wallpaper penuh.
 * strength mengendalikan kepekatan dan ketebalan garis; warna garis
 * dibalik mengikuti varian agar tetap terlihat di terang maupun gelap,
 * ditambah garis bayangan tipis berlawanan warna untuk kedalaman CRT
 * di atas warna pola yang jenuh.
 */
const scanlines: EffectModule = {
	id: 'scanlines',
	name: 'Scanlines',
	generate({ width, height, strength, variant }) {
		const s = Math.min(1, strength);
		if (!(s > 0) || width <= 0 || height <= 0) return '';

		const spacing = height / ROWS;
		const lineHeight = spacing * (0.3 + 0.2 * s);
		const shadowHeight = spacing * 0.08;
		const dark = variant === 'dark';
		const lineColor = dark ? '#ffffff' : '#000000';
		const shadowColor = dark ? '#000000' : '#ffffff';
		// Putih lebih mencolok daripada hitam, jadi plafonnya lebih rendah.
		const opacity = (dark ? 0.3 : 0.42) * s;

		const tile =
			el('rect', {
				width: spacing,
				height: lineHeight,
				fill: lineColor,
				opacity
			}) +
			el('rect', {
				y: lineHeight,
				width: spacing,
				height: shadowHeight,
				fill: shadowColor,
				opacity: opacity * 0.35
			});

		return (
			el(
				'defs',
				{},
				el(
					'pattern',
					{
						id: 'scanlines-pattern',
						width: spacing,
						height: spacing,
						patternUnits: 'userSpaceOnUse'
					},
					tile
				)
			) + el('rect', { width, height, fill: 'url(#scanlines-pattern)' })
		);
	}
};

export default scanlines;
