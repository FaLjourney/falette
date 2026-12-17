import type { Variant } from '../engine/types';

/** Konteks satu efek lapisan yang diterapkan di atas pola apa pun. */
export interface EffectContext {
	width: number;
	height: number;
	/** Kekuatan efek 0–1; 0 berarti tidak terlihat. */
	strength: number;
	/** Sumber acak deterministik dari seed desain + id efek. */
	rng: () => number;
	/** Latar varian ini sebagai `#rrggbb`. */
	background: string;
	/** Warna pola varian ini sebagai `#rrggbb`. */
	colors: readonly string[];
	variant: Variant;
}

/** Satu modul efek lapisan (katalog: grain, scanlines, reeded-glass, light-leaks). */
export interface EffectModule {
	id: string;
	name: string;
	/**
	 * Mengembalikan elemen SVG lapisan yang digambar di atas pola.
	 * ID definisi (gradien/filter) wajib diawali `${id}-` agar unik antar-efek;
	 * penyalinan di halaman yang sama diurus Wallpaper.svelte.
	 */
	generate(ctx: EffectContext): string;
}
