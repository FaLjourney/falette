/** The website theme as the navbar toggle shows it (NAV-03, THM-03, THM-05). */
export const theme = $state({ ready: false, dark: false });

function read() {
	theme.dark = document.documentElement.dataset.theme === 'dark';
}

/**
 * Follows `data-theme` on `<html>`, which src/lib/inline/theme.js writes before the first render and
 * again whenever the system setting changes without a stored choice. Returns the stop function, so
 * it can be the body of an `$effect`.
 */
export function watchTheme(): () => void {
	read();
	theme.ready = true;
	const observer = new MutationObserver(read);
	observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	return () => observer.disconnect();
}

/** Flips the theme and stores the choice on every click (THM-03). */
export function toggleTheme() {
	const next = theme.dark ? 'light' : 'dark';
	document.documentElement.dataset.theme = next;
	read();
	try {
		localStorage.setItem('falette:theme', next);
	} catch {
		// Storage is blocked: the theme still changes, it is just not remembered.
	}
}
