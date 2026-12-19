<script lang="ts">
	import { untrack } from 'svelte';
	import {
		designColors,
		ensurePattern,
		getLoadedPattern,
		renderDesign,
		type Design
	} from '#lib/design.ts';
	import { scopeSvgIds } from '#lib/engine/svg.ts';
	import type { Variant } from '#lib/engine/types.ts';

	let {
		design,
		variant = 'light',
		width = 720,
		height = 1280,
		defer = false,
		cover = false,
		align = 'center'
	}: {
		design: Design;
		variant?: Variant;
		width?: number;
		height?: number;
		/** Tunda render SVG sampai mendekati viewport; placeholder warna palet menjaga layout. */
		defer?: boolean;
		/** Isi wadah penuh (crop) alih-alih letterbox bila rasio wadah beda dari pola. */
		cover?: boolean;
		/** Jangkar crop saat cover: 'bottom' menjaga motif di tepi bawah tetap terlihat. */
		align?: 'center' | 'bottom';
	} = $props();

	// ID di dalam SVG (gradien, motif <use>) deterministik dari isinya, jadi
	// dua salinan desain yang sama di satu halaman berbagi ID yang sama dan
	// url(#id)/href="#id" menunjuk salinan pertama — bila salinan itu
	// display:none (panel desktop di tablet/ponsel), thumbnail di lembar
	// tampil kosong. Akhiran per instance (scopeSvgIds) membuat tiap salinan
	// menunjuk definisinya sendiri.
	const instanceId = $props.id();
	const uid = instanceId.replace(/[^a-zA-Z0-9]/g, '') || 'x';

	let el: HTMLDivElement | undefined = $state();
	// Keadaan awal sama di server dan klien: defer berarti placeholder dulu,
	// jadi HTML prerender tidak membawa puluhan SVG thumbnail (audit I3).
	let ready = $state(untrack(() => !defer));

	// Modul pola dimuat per kebutuhan: sampai chunk-nya tiba tampil
	// placeholder warna palet (layout sama), lalu SVG menggantikannya.
	const loaded = $derived(getLoadedPattern(design.pattern) !== undefined);
	const svg = $derived(
		ready && loaded
			? scopeSvgIds(renderDesign(design, variant, width, height), uid).replace(
					'<svg ',
					cover
						? `<svg preserveAspectRatio="xMidY${align === 'bottom' ? 'Max' : 'Mid'} slice" `
						: '<svg '
				)
			: ''
	);
	const placeholder = $derived(`#${designColors(design)[0]}`);

	$effect(() => {
		if (!ready) return;
		// Gagal unduh chunk: placeholder tetap tampil, percobaan ulang
		// terjadi saat pola ini ditampilkan lagi / unduhan diminta.
		ensurePattern(design.pattern).catch(() => {});
	});

	$effect(() => {
		if (ready || !el) return;
		if (!('IntersectionObserver' in window)) {
			ready = true;
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					ready = true;
					io.disconnect();
				}
			},
			{ rootMargin: '300px' }
		);
		io.observe(el);
		return () => io.disconnect();
	});
</script>

<!-- SVG dihasilkan engine resmi dari data terstruktur (bukan masukan pengguna), jadi {@html} aman di sini. -->
<div
	class="wallpaper"
	bind:this={el}
	aria-hidden="true"
	style={ready && loaded ? '' : `background:${placeholder}`}
>
	{#if ready && loaded}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html svg}
	{/if}
</div>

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
