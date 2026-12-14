<script lang="ts">
	import { onMount } from 'svelte';
	import '@fontsource-variable/unbounded';
	import '@fontsource-variable/manrope';
	import '@fontsource-variable/jetbrains-mono';
	import '../app.css';
	import Navbar from '#lib/components/Navbar.svelte';
	import { setTheme, t } from '#lib/state.svelte.ts';

	let { children } = $props();

	onMount(() => {
		// Awal masuk selalu mode terang, sesuai yang dipasang sebelum paint.
		setTheme('light', false);
	});
</script>

<a class="skip-link" href="#konten">{t().skip}</a>
<Navbar />
<main id="konten">
	{@render children()}
</main>
