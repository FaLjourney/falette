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
 * Pola yang tampil di panel: sejumlah tetap pola unggulan, dengan pola
 * terpilih selalu ikut walau bukan unggulan (menggantikan unggulan
 * terakhir), jadi tinggi panel tidak berubah saat pola bertambah.
 * Tanpa `baseIds` unggulannya pola pertama; dengan `baseIds` (hasil
 * acakan sesi) unggulannya mengikuti daftar itu.
 */
export function featuredPatterns<T extends PatternMeta>(
	patterns: readonly T[],
	selectedId: string,
	limit = 4,
	baseIds?: readonly string[]
): T[] {
	let featured: T[];
	if (baseIds) {
		featured = [];
		for (const id of baseIds) {
			const pattern = patterns.find((p) => p.id === id);
			if (pattern && !featured.some((p) => p.id === id)) featured.push(pattern);
			if (featured.length === limit) break;
		}
		// Daftar acakan kurang/berisi id tak dikenal: lengkapi dari awal daftar.
		for (const pattern of patterns) {
			if (featured.length === limit) break;
			if (!featured.some((p) => p.id === pattern.id)) featured.push(pattern);
		}
	} else {
		featured = patterns.slice(0, limit);
	}
	const selected = patterns.find((p) => p.id === selectedId);
	if (selected && featured.length > 0 && !featured.some((p) => p.id === selectedId)) {
		featured[featured.length - 1] = selected;
	}
	return featured;
}

/** Ambil `limit` id pola secara acak tanpa pengulangan (acak sebagian). */
export function pickRandomPatternIds<T extends PatternMeta>(
	patterns: readonly T[],
	limit = 4,
	random: () => number = Math.random
): string[] {
	const pool = patterns.map((p) => p.id);
	const count = Math.min(limit, pool.length);
	for (let i = 0; i < count; i++) {
		const j = i + Math.min(pool.length - i - 1, Math.floor(random() * (pool.length - i)));
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	return pool.slice(0, count);
}

// Unggulan acak satu sesi halaman: diundi sekali, dipakai bersama Studio
// dan Create, jadi tidak berubah-ubah saat berpindah halaman atau memilih
// pola. Kunjungan berikutnya (muat ulang) mengundi lagi.
let sessionFeaturedIds: string[] | null = null;

export function featuredIdsForSession<T extends PatternMeta>(
	patterns: readonly T[],
	limit = 4
): string[] {
	sessionFeaturedIds ??= pickRandomPatternIds(patterns, limit);
	return sessionFeaturedIds;
}
