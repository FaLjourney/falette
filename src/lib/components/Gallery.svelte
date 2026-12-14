<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import Icon from './Icon.svelte';
	import { CATALOG } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { PATTERN_LIST } from '#lib/design.ts';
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
	const patternName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

	function setFamily(f: string) {
		family = f;
		shown = 24;
	}
	function setMode(m: 'all' | Variant) {
		modeFilter = m;
		shown = 24;
	}
</script>

<div class="gal-filters" role="group" aria-label={t().gallery.familyLabel}>
	<button
		class="fchip"
		type="button"
		aria-pressed={family === 'all'}
		onclick={() => setFamily('all')}
	>
		{t().gallery.all}
	</button>
	{#each PATTERN_LIST as p (p.id)}
		<button
			class="fchip"
			type="button"
			aria-pressed={family === p.id}
			onclick={() => setFamily(p.id)}
		>
			{p.name}
		</button>
	{/each}
</div>
<div class="gal-filters" role="group" aria-label={t().gallery.modeLabel}>
	<button
		class="fchip mode-f"
		type="button"
		aria-pressed={modeFilter === 'all'}
		onclick={() => setMode('all')}
	>
		{t().gallery.allModes}
	</button>
	<button
		class="fchip mode-f"
		type="button"
		aria-pressed={modeFilter === 'light'}
		onclick={() => setMode('light')}
	>
		{t().studio.light}
	</button>
	<button
		class="fchip mode-f"
		type="button"
		aria-pressed={modeFilter === 'dark'}
		onclick={() => setMode('dark')}
	>
		{t().studio.dark}
	</button>
	<span class="gal-count">
		{t().gallery.showingA} <b>{visible.length}</b>
		{t().gallery.showingB} <b>{filtered.length}</b>
		{t().gallery.showingC}
	</span>
</div>

<div class="gal-track view-grid" aria-label={t().gallery.title}>
	{#each visible as v (v.index)}
		<button
			class="gcard"
			class:is-active={app.design.pattern === v.pattern &&
				app.design.paletteId === v.paletteId &&
				app.design.seed === v.seed}
			type="button"
			onclick={() => loadVariation(v)}
			aria-label="{t().explore.use} {patternName(v.pattern)} · {paletteName(v.paletteId)}"
		>
			<span class="gthumb">
				<Wallpaper
					design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
					variant={v.variant}
					width={420}
					height={518}
					defer
				/>
			</span>
			<span class="gbody">
				<span class="gtitle">{patternName(v.pattern)}</span>
				<span class="gsub">
					{paletteName(v.paletteId)} · {v.variant === 'dark' ? t().studio.dark : t().studio.light}
				</span>
			</span>
		</button>
	{/each}
</div>

{#if filtered.length === 0}
	<p class="gal-empty" style="display:block">{t().gallery.empty}</p>
{/if}
{#if shown < filtered.length}
	<div class="gal-more">
		<button class="btn-more" type="button" onclick={() => (shown += 24)}>
			{t().gallery.more}
			<Icon name="arrow-down" />
		</button>
	</div>
{/if}

<style>
	.gal-track {
		margin-inline: calc(50% - 50vw);
	}
</style>
