import { DICT, type Lang } from './i18n';
import { langFromPath, localizedPath } from './lang';
import type { Design, Mode } from './design';

export { langFromPath, localizedPath };

/** Keadaan bersama Home: bahasa, tema website, dan desain Studio. */
export const app = $state({
	lang: 'id' as Lang,
	theme: 'light' as 'light' | 'dark',
	themeManual: false,
	createSheetOpen: false,
	mode: 'light' as Mode,
	design: {
		pattern: 'hills',
		paletteId: 'senja',
		seed: '42137',
		params: {}
	} as Design
});

export const t = () => DICT[app.lang];

/**
 * Sinkronkan bahasa tampilan ke URL. Tidak menulis preferensi: membuka
 * tautan /en/ (atau prerender-nya) bukan pilihan bahasa pengguna.
 */
export function setLang(lang: Lang) {
	app.lang = lang;
	if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

/**
 * Bahasa selalu dari URL: / dan /create/ Indonesia, /en/ Inggris.
 * Preferensi tersimpan dan bahasa browser tidak mengubah isi URL mana pun,
 * dan tidak ada redirect otomatis dari root.
 */
export function initLang(pathname?: string) {
	const path = pathname ?? (typeof window === 'undefined' ? '/' : window.location.pathname);
	setLang(langFromPath(path));
}

/**
 * Pilihan bahasa eksplisit dari pemilih bahasa: simpan preferensi, lalu
 * kembalikan padanan URL bahasa tujuan (hash dipertahankan) untuk dinavigasi
 * pemanggil. Preferensi hanya catatan pilihan; URL tetap sumber kebenaran.
 */
export function chooseLang(lang: Lang, pathname: string, hash = ''): string {
	try {
		localStorage.setItem('falette-lang', lang);
	} catch {
		// Penyimpanan tidak tersedia (mode privat dsb.): navigasi tetap jalan.
	}
	return localizedPath(pathname, lang, hash);
}

export function setTheme(theme: 'light' | 'dark', manual = true) {
	app.theme = theme;
	if (manual) app.themeManual = true;
	if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
}

/** Muat variasi katalog ke Studio dan gulir ke sana. */
export function loadVariation(v: {
	pattern: string;
	paletteId: string;
	seed: string;
	variant?: 'light' | 'dark';
}) {
	if (v.variant) app.mode = v.variant;
	app.design = { pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} };
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	document
		.getElementById('studio')
		?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
}
