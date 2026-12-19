import { DICT, type Lang } from './i18n';
import type { Design, Mode } from './design';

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

export function setLang(lang: Lang) {
	app.lang = lang;
	if (typeof document !== 'undefined') document.documentElement.lang = lang;
	if (typeof localStorage !== 'undefined') localStorage.setItem('falette-lang', lang);
}

/** Bahasa awal: alamat /en/ menang, lalu pilihan tersimpan, lalu bahasa browser. */
export function initLang() {
	if (typeof window === 'undefined') return;
	if (window.location.pathname.startsWith('/en/')) return setLang('en');
	const saved = localStorage.getItem('falette-lang');
	if (saved === 'id' || saved === 'en') return setLang(saved);
	setLang(navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en');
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
	document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
