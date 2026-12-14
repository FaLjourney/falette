<script lang="ts">
	import { onMount } from 'svelte';
	import '@fontsource-variable/unbounded';
	import '@fontsource-variable/manrope';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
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

<a class="skip" href="#konten">{t().skip}</a>
<Navbar />
<main id="konten">
	{@render children()}
</main>

<style>
	.skip {
		position: absolute;
		left: -999px;
		top: 0;
		background: var(--color-primary);
		color: var(--color-on-primary);
		padding: 0.7rem 1.1rem;
		border-radius: 0 0 var(--radius-md) 0;
		font-weight: 800;
		z-index: 100;
	}
	.skip:focus {
		left: 0;
	}
</style>
