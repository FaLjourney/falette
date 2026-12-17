import type { Category, Params } from './engine/types';

/** Metadata pola yang dibutuhkan pemilih; modul pola baru cukup menyediakan ini. */
export interface PatternMeta {
	id: string;
	name: string;
	category: Category;
	thumbParams?: Params;
}

export interface PatternGroup<T extends PatternMeta> {
	category: Category;
	patterns: T[];
}

/** Kategori yang benar-benar ada di daftar, urutan kemunculan pertama. */
export function patternCategories<T extends PatternMeta>(patterns: readonly T[]): Category[] {
	return [...new Set(patterns.map((p) => p.category))];
}

/** Saring menurut kategori dan nama (tidak peka huruf besar/kecil). */
export function filterPatterns<T extends PatternMeta>(
	patterns: readonly T[],
	query: string,
	category: Category | 'all'
): T[] {
	const q = query.trim().toLowerCase();
	return patterns.filter(
		(p) =>
			(category === 'all' || p.category === category) &&
			(q === '' || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
	);
}

/** Kelompokkan per kategori, urutan kategori dan pola mengikuti daftar asal. */
export function groupPatterns<T extends PatternMeta>(patterns: readonly T[]): PatternGroup<T>[] {
	return patternCategories(patterns).map((category) => ({
		category,
		patterns: patterns.filter((p) => p.category === category)
	}));
}

/**
 * Pola yang tampil di panel kiri Studio: sejumlah tetap pola pertama,
 * dengan pola terpilih selalu ikut walau bukan unggulan (menggantikan
 * unggulan terakhir), jadi tinggi panel tidak berubah saat pola bertambah.
 */
export function featuredPatterns<T extends PatternMeta>(
	patterns: readonly T[],
	selectedId: string,
	limit = 4
): T[] {
	const featured = patterns.slice(0, limit);
	const selected = patterns.find((p) => p.id === selectedId);
	if (selected && !featured.some((p) => p.id === selectedId)) {
		featured[featured.length - 1] = selected;
	}
	return featured;
}
