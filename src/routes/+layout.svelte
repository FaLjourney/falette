<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import '@fontsource-variable/unbounded';
	import '@fontsource-variable/manrope';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
	import Navbar from '#lib/components/Navbar.svelte';
	import CreateNavbar from '#lib/components/CreateNavbar.svelte';
	import { initLang, setTheme, t } from '#lib/state.svelte.ts';
	import { recoverFromChunkError } from '#lib/pattern-store.svelte.ts';

	let { children } = $props();
	const isCreate = $derived(page.url.pathname.replace(/\/$/, '').endsWith('/create'));

	// URL sumber kebenaran bahasa. Sinkron sebelum anak dirender agar
	// prerender / selalu Indonesia dan /en/ selalu Inggris, lalu ikuti
	// setiap navigasi klien (layout persisten, onMount hanya sekali).
	initLang(page.url.pathname);
	$effect(() => {
		initLang(page.url.pathname);
	});

	onMount(() => {
		// Awal masuk selalu mode terang, sesuai yang dipasang sebelum paint.
		setTheme('light', false);
		// Chunk rute dari deploy lama yang sudah hilang: pulihkan sekali.
		window.addEventListener('vite:preloadError', recoverFromChunkError);
		return () => window.removeEventListener('vite:preloadError', recoverFromChunkError);
	});
</script>

<a class="skip-link" href="#konten">{t().skip}</a>
{#if isCreate}
	<CreateNavbar />
{:else}
	<Navbar />
{/if}
<main id="konten">
	{@render children()}
</main>
