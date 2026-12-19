import { PALETTES } from './palettes';
import { PATTERN_LIST } from './design';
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
 * 100 variasi dari 200 pola, deterministik: urutan yang sama di setiap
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

/**
 * 12 variasi untuk satu pola saat Galeri disaring ke pola itu. Katalog 100
 * hanya memuat pola 0–99, jadi tanpa ini separuh pemilih pola (100–199)
 * selalu kosong. Variasi katalog pola itu (bila ada) tetap yang pertama;
 * sisanya dibangkitkan deterministik dari indeks pola, sama di setiap
 * kunjungan. Janji "100 variasi" tetap milik tampilan Semua pola.
 */
export function patternVariations(patternId: string): Variation[] {
	const p = PATTERN_LIST.findIndex((x) => x.id === patternId);
	if (p < 0) return [];
	const fromCatalog = CATALOG.find((v) => v.pattern === patternId);
	const generated = Array.from({ length: fromCatalog ? 11 : 12 }, (_, j) => ({
		index: p * 100 + j + 1,
		pattern: patternId,
		paletteId: PALETTES[(p * 7 + j * 5 + Math.floor(j / 3)) % PALETTES.length].id,
		// Offset 5000 + 311p menjamin seed tidak menabrak seed katalog
		// (1000 + 137p) untuk pola yang sama.
		seed: String(5000 + p * 311 + j * 137),
		variant: (j % 3 === 2 ? 'dark' : 'light') as Variant
	}));
	return fromCatalog ? [{ ...fromCatalog, index: p * 100 }, ...generated] : generated;
}
