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

/** Id pola dikenal: 200 pola UI + Diamonds tersembunyi untuk hash lama. */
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

const RELOAD_KEY = 'valchora-chunk-reload';

/** Muat ulang hanya bila pemulihan terakhir sudah lewat 30 detik (anti putaran). */
export function shouldRecoverFromChunkError(lastReloadAt: number, now: number): boolean {
	return now - lastReloadAt > 30_000;
}

/**
 * Chunk lazy gagal dimuat biasanya berarti tab lama menunjuk berkas
 * deploy sebelumnya yang sudah tidak ada. Tanpa pemulihan, placeholder
 * tampil selamanya karena error-nya ditelan komponen. Muat ulang sekali
 * mengambil HTML + chunk deploy terbaru; jeda 30 detik mencegah putaran
 * bila jaringan memang mati.
 */
export function recoverFromChunkError(): void {
	try {
		const now = Date.now();
		const last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0;
		if (!shouldRecoverFromChunkError(last, now)) return;
		sessionStorage.setItem(RELOAD_KEY, String(now));
		location.reload();
	} catch {
		// sessionStorage tidak tersedia: biarkan placeholder, jangan paksa.
	}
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
				recoverFromChunkError();
				throw error;
			}
		);
		pending.set(id, promise);
	}
	return promise;
}
