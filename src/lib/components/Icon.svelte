<script lang="ts">
	// Ikon Lucide (lisensi ISC), path di-inline supaya tanpa font ikon dan tanpa CDN.
	// Ukuran mengikuti font-size konteksnya (1em), warna mengikuti currentColor.
	const paths: Record<string, string[]> = {
		'arrow-left': ['m12 19-7-7 7-7', 'M19 12H5'],
		'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
		'arrow-down': ['M12 5v14', 'm19 12-7 7-7-7'],
		plus: ['M5 12h14', 'M12 5v14'],
		minus: ['M5 12h14'],
		menu: ['M4 5h16', 'M4 12h16', 'M4 19h16'],
		x: ['M18 6 6 18', 'm6 6 12 12'],
		'chevron-down': ['m6 9 6 6 6-6'],
		'chevron-left': ['m15 18-6-6 6-6'],
		'chevron-right': ['m9 18 6-6-6-6'],
		download: ['M12 15V3', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5'],
		shuffle: [
			'm18 14 4 4-4 4',
			'm18 2 4 4-4 4',
			'M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22',
			'M2 6h1.972a4 4 0 0 1 3.6 2.2',
			'M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45'
		],
		play: ['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'],
		moon: [
			'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'
		],
		sun: [
			'M12 2v2',
			'M12 20v2',
			'm4.93 4.93 1.41 1.41',
			'm17.66 17.66 1.41 1.41',
			'M2 12h2',
			'M20 12h2',
			'm6.34 17.66-1.41 1.41',
			'm19.07 4.93-1.41 1.41'
		]
	};

	let { name }: { name: string } = $props();
</script>

<svg
	class="icon"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'pause'}
		<rect x="14" y="3" width="5" height="18" rx="1" />
		<rect x="5" y="3" width="5" height="18" rx="1" />
	{:else if name === 'sun'}
		<circle cx="12" cy="12" r="4" />
		{#each paths.sun as d (d)}<path {d} />{/each}
	{:else}
		{#each paths[name] ?? [] as d (d)}<path {d} />{/each}
	{/if}
</svg>

<style>
	.icon {
		width: 1em;
		height: 1em;
		flex: none;
		display: inline-block;
		vertical-align: -0.125em;
	}
</style>
