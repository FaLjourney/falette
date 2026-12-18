import { SvelteMap } from 'svelte/reactivity';
import type { PatternModule } from './engine/types';
import { INITIAL_PATTERNS, loadPattern } from './patterns/index';
import { patternMeta } from './patterns/meta';

/**
 * Cache modul pola yang sudah dimuat. Modul pola dimuat per kebutuhan
 * (lazy loading): pemilih/galeri hanya memakai metadata ringan, chunk
 * pola baru diunduh saat polanya benar-benar ditampilkan atau dipakai.
 * Cache-nya SvelteMap: komponen yang membaca getLoadedPattern() di
 * dalam $derived hanya ter-render ulang saat polanya sendiri tiba,
 * bukan setiap ada pola lain yang termuat.
 */
const cache = new SvelteMap<string, PatternModule>(Object.entries(INITIAL_PATTERNS));
const pending = new SvelteMap<string, Promise<PatternModule>>();

/** Id pola dikenal: 150 pola UI + Diamonds tersembunyi untuk hash lama. */
export function isKnownPattern(id: string): boolean {
	return patternMeta(id) !== undefined;
}

/**
 * Modul pola bila sudah termuat, undefined bila belum. SvelteMap
 * melacak per id, jadi pemanggil di dalam $derived/$effect bereaksi
 * tepat saat modul pola ini tiba.
 */
export function getLoadedPattern(id: string): PatternModule | undefined {
	return cache.get(id);
}

/** Muat modul satu pola (sekali saja; panggilan bersamaan berbagi janji yang sama). */
export function ensurePattern(id: string): Promise<PatternModule> {
	const loaded = cache.get(id);
	if (loaded) return Promise.resolve(loaded);
	let promise = pending.get(id);
	if (!promise) {
		promise = loadPattern(id).then(
			(module) => {
				cache.set(id, module);
				pending.delete(id);
				return module;
			},
			(error: unknown) => {
				// Gagal unduh chunk: jangan kunci selamanya, percobaan
				// berikutnya (mis. klik unduh lagi) boleh mencoba ulang.
				pending.delete(id);
				throw error;
			}
		);
		pending.set(id, promise);
	}
	return promise;
}
