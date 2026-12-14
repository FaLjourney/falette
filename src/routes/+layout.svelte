<script lang="ts">
	import { onMount } from 'svelte';
	import '@fontsource-variable/unbounded';
	import '@fontsource-variable/manrope';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
	import '#lib/uicons.css';
	import Navbar from '#lib/components/Navbar.svelte';
	import { app, setTheme, t } from '#lib/state.svelte.ts';

	let { children } = $props();

	onMount(() => {
		// Samakan keadaan dengan tema sistem yang sudah dipasang sebelum paint.
		setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);
		const mq = window.matchMedia('(prefers-color-scheme: dark)');
		const onChange = (e: MediaQueryListEvent) => {
			if (!app.themeManual) setTheme(e.matches ? 'dark' : 'light', false);
		};
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	});
</script>

<a class="skip-link" href="#konten">{t().skip}</a>
<Navbar />
<main id="konten">
	{@render children()}
</main>
