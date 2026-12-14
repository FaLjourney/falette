<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import { CATALOG } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { PATTERN_LIST } from '#lib/patterns/index.ts';
	import { app, loadVariation, t } from '#lib/state.svelte.ts';
	import type { Variant } from '#lib/engine/types.ts';

	let family = $state<string>('all');
	let modeFilter = $state<'all' | Variant>('all');
	let shown = $state(24);

	const filtered = $derived(
		CATALOG.filter(
			(v) =>
				(family === 'all' || v.pattern === family) &&
				(modeFilter === 'all' || v.variant === modeFilter)
		)
	);
	const visible = $derived(filtered.slice(0, shown));

	const paletteName = (id: string) =>
		(PALETTES.find((p) => p.id === id) ?? PALETTES[0]).name[app.lang];

	function setFamily(f: string) {
		family = f;
		shown = 24;
	}
	function setMode(m: 'all' | Variant) {
		modeFilter = m;
		shown = 24;
	}
</script>

<div class="filters">
	<div class="chips" role="group" aria-label={t().studio.pattern}>
		<button class="chip" aria-pressed={family === 'all'} onclick={() => setFamily('all')}>
			{t().gallery.all}
		</button>
		{#each PATTERN_LIST as p (p.id)}
			<button class="chip" aria-pressed={family === p.id} onclick={() => setFamily(p.id)}>
				{p.name}
			</button>
		{/each}
	</div>
	<div class="chips" role="group" aria-label={t().studio.mode}>
		<button class="chip" aria-pressed={modeFilter === 'all'} onclick={() => setMode('all')}>
			{t().gallery.all}
		</button>
		<button class="chip" aria-pressed={modeFilter === 'light'} onclick={() => setMode('light')}>
			{t().studio.light}
		</button>
		<button class="chip" aria-pressed={modeFilter === 'dark'} onclick={() => setMode('dark')}>
			{t().studio.dark}
		</button>
	</div>
</div>

<div class="grid">
	{#each visible as v (v.index)}
		<button
			class="card"
			onclick={() => loadVariation(v)}
			aria-label="{t().explore.use}: {v.pattern} · {paletteName(v.paletteId)}"
		>
			<span class="art">
				<Wallpaper
					design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
					variant={v.variant}
					width={540}
					height={720}
				/>
			</span>
			<span class="meta">
				{v.pattern} · {paletteName(v.paletteId)} ·
				{v.variant === 'dark' ? t().studio.dark : t().studio.light}
			</span>
		</button>
	{/each}
</div>

<div class="foot">
	<p>{t().gallery.showing(visible.length)}</p>
	{#if shown < filtered.length}
		<button class="btn" onclick={() => (shown += 24)}>{t().gallery.more}</button>
	{/if}
</div>

<style>
	.filters {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-bottom: 1.5rem;
	}
	.chips {
		display: flex;
		gap: 0.45rem;
		flex-wrap: wrap;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: 1.25rem;
	}
	.card {
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		text-align: left;
		display: grid;
		gap: 0.55rem;
	}
	.art {
		display: block;
		aspect-ratio: 3 / 4;
		border: var(--border-width) solid var(--color-border);
		border-radius: var(--radius-lg);
		overflow: hidden;
		transition: transform var(--motion-duration-micro) var(--motion-ease-standard);
	}
	.card:hover .art {
		transform: translateY(-3px);
	}
	.meta {
		font-size: 0.88rem;
		color: var(--color-text-muted);
		text-transform: capitalize;
	}
	.foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1.75rem;
		flex-wrap: wrap;
	}
	.foot p {
		margin: 0;
		color: var(--color-text-muted);
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 0.9rem;
		}
	}
</style>
