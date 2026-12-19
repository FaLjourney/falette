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

	let { children } = $props();
	const isCreate = $derived(page.url.pathname.replace(/\/$/, '').endsWith('/create'));

	onMount(() => {
		// Awal masuk selalu mode terang, sesuai yang dipasang sebelum paint.
		setTheme('light', false);
		initLang();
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
