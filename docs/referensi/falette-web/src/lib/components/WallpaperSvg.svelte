<script lang="ts">
	import {
		generateSvg,
		paletteById,
		type PatternId,
		type WallpaperMode
	} from '#lib/generator/index.ts';

	interface Props {
		seed: string;
		pattern: PatternId;
		paletteId: string;
		mode: WallpaperMode;
		layers?: number;
		width?: number;
		height?: number;
		label?: string;
	}

	let {
		seed,
		pattern,
		paletteId,
		mode,
		layers = 6,
		width = 450,
		height = 800,
		label = 'Wallpaper Falette'
	}: Props = $props();

	const svg = $derived(
		generateSvg({ seed, pattern, palette: paletteById(paletteId), mode, layers, width, height })
	);
</script>

<div class="wallpaper" role="img" aria-label={label}>
	<!-- SVG dihasilkan generator sendiri dari seed/palet, bukan input pengguna mentah. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html svg}
</div>

<style>
	.wallpaper {
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
	.wallpaper :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
