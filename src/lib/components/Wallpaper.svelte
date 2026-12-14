<script lang="ts">
	import { renderDesign, type Design } from '#lib/design.ts';
	import type { Variant } from '#lib/engine/types.ts';

	let {
		design,
		variant = 'light',
		width = 720,
		height = 1280
	}: { design: Design; variant?: Variant; width?: number; height?: number } = $props();

	const svg = $derived(renderDesign(design, variant, width, height));
</script>

<!-- SVG dihasilkan engine resmi dari data terstruktur (bukan masukan pengguna), jadi {@html} aman di sini. -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
<div class="wallpaper" aria-hidden="true">{@html svg}</div>

<style>
	.wallpaper {
		width: 100%;
		height: 100%;
		line-height: 0;
	}
	.wallpaper :global(svg) {
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
