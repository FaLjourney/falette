import type { Lang } from './i18n';

/**
 * URL adalah sumber kebenaran bahasa: `/` dan `/create/` selalu Indonesia,
 * `/en/` dan `/en/create/` selalu Inggris. Preferensi tersimpan dan bahasa
 * browser tidak pernah mengubah isi, lang, atau canonical di URL mana pun.
 */
export function langFromPath(pathname: string): Lang {
	return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'id';
}

/**
 * Padanan alamat yang sama dalam bahasa tujuan, hash dipertahankan
 * (hash Create berisi keadaan desain, hash Home berisi jangkar bagian).
 * Contoh: localizedPath('/create/', 'en', '#p=hills') -> '/en/create/#p=hills'.
 */
export function localizedPath(pathname: string, lang: Lang, hash = ''): string {
	const bare = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
	const path = lang === 'en' ? (bare === '/' ? '/en/' : `/en${bare}`) : bare;
	return path + hash;
}
