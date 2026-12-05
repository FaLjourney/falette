// Language of the 404 page (PRD route table, U6): the stored language, then the language prefix of
// the address (/id/…), then the first supported browser language, then English.
// The page holds every language and CSS shows the one in <html lang>, so this runs before the
// first render. Inlined by src/hooks.server.ts and allowed by its hash in the CSP (vite.config.ts).
(() => {
	const supported = ['en', 'id'];
	/** @param {string | null} code */
	const known = (code) => supported.find((lang) => lang === code) ?? null;
	const stored = () => {
		try {
			return known(localStorage.getItem('falette:lang'));
		} catch {
			return null;
		}
	};
	const prefix = () => known(location.pathname.split('/')[1]);
	const browser = () =>
		navigator.languages
			.map((tag) => tag.toLowerCase().split('-')[0])
			.find((code) => supported.includes(code));
	const lang = stored() ?? prefix() ?? browser() ?? 'en';
	if (lang === document.documentElement.lang) return;
	document.documentElement.lang = lang;
	document.addEventListener('DOMContentLoaded', () => {
		const title = document
			.querySelector(`[lang="${lang}"][data-title]`)
			?.getAttribute('data-title');
		if (title) document.title = title;
	});
})();
