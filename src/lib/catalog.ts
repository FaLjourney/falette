import { PALETTES } from './palettes';
import { PATTERN_LIST } from './patterns/index';
import type { Variant } from './engine/types';

/** Satu variasi katalog: kombinasi pola, palet, seed, dan mode. */
export interface Variation {
	index: number;
	pattern: string;
	paletteId: string;
	seed: string;
	variant: Variant;
}

/**
 * 100 variasi dari 4 pola MVP, deterministik: urutan yang sama di setiap
 * build dan kunjungan. Bukan 100 pola.
 */
export const CATALOG: Variation[] = Array.from({ length: 100 }, (_, i) => ({
	index: i,
	pattern: PATTERN_LIST[i % PATTERN_LIST.length].id,
	paletteId: PALETTES[(i * 5 + Math.floor(i / 4)) % PALETTES.length].id,
	seed: String(1000 + i * 137),
	variant: i % 3 === 2 ? 'dark' : 'light'
}));

/** 12 variasi pilihan untuk Jelajahi, tersebar antar keluarga pola. */
export const SHOWCASE: Variation[] = [0, 5, 10, 15, 21, 26, 33, 38, 45, 52, 61, 78].map(
	(i) => CATALOG[i]
);
