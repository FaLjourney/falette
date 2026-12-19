<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import Icon from './Icon.svelte';
	import PatternPicker from './PatternPicker.svelte';
	import { CATALOG, patternVariations, type Variation } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { PATTERN_LIST } from '#lib/design.ts';
	import { app, loadVariation, t } from '#lib/state.svelte.ts';
	import type { Variant } from '#lib/engine/types.ts';

	let family = $state<string>('all');
	let displayMode = $state<Variant | null>(null);
	let shown = $state(24);
	let pickerOpen = $state(false);

	// Semua pola: katalog 100. Satu pola: 12 variasi pola itu (dibangkitkan
	// deterministik untuk pola 100–199 yang tidak ada di katalog).
	const filtered = $derived(family === 'all' ? CATALOG : patternVariations(family));
	const shownVariant = (v: (typeof CATALOG)[number]) => displayMode ?? v.variant;
	const visible = $derived(filtered.slice(0, shown));
	const paletteName = (id: string) =>
		(PALETTES.find((p) => p.id === id) ?? PALETTES[0]).name[app.lang];
	const patternName = (id: string) => PATTERN_LIST.find((p) => p.id === id)?.name ?? id;

	function setFamily(f: string) {
		family = f;
		shown = 24;
		pickerOpen = false;
	}
	const selectedPattern = $derived(PATTERN_LIST.find((p) => p.id === family));
	function setMode(m: Variant) {
		displayMode = m;
	}
	// loadVariation menggulir smooth tanpa cek reduced-motion dan tidak
	// memindah fokus (state.svelte.ts di luar permukaan ini): timpa gulirnya
	// bila pengguna minta gerak dikurangi, lalu fokus ke Studio agar
	// pengguna keyboard/screen reader ikut pindah, bukan tertinggal di kartu.
	function useCard(v: Variation) {
		loadVariation({ ...v, variant: shownVariant(v) });
		const studio = document.getElementById('studio');
		if (!studio) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
			studio.scrollIntoView({ behavior: 'instant', block: 'start' });
		studio.focus({ preventScroll: true });
	}
</script>

<div class="gal-filters">
	<button
		class="gal-pattern-btn"
		type="button"
		aria-haspopup="dialog"
		aria-expanded={pickerOpen}
		aria-label="{t().gallery.patternLabel}: {selectedPattern
			? selectedPattern.name
			: t().gallery.allPatterns}"
		onclick={() => (pickerOpen = true)}
	>
		{selectedPattern ? selectedPattern.name : `${t().gallery.allPatterns} (${PATTERN_LIST.length})`}
		<Icon name="chevron-down" />
	</button>
	{#if selectedPattern}
		<button
			class="gal-pattern-reset"
			type="button"
			aria-label={t().gallery.resetPattern}
			onclick={() => setFamily('all')}
		>
			<Icon name="x" />
		</button>
	{/if}
	<div class="gal-mode" role="group" aria-label={t().gallery.modeLabel}>
		<button
			class="fchip mode-f"
			type="button"
			aria-pressed={displayMode === 'light'}
			aria-label={t().gallery.showLight}
			onclick={() => setMode('light')}
		>
			<Icon name="sun" />
		</button>
		<button
			class="fchip mode-f"
			type="button"
			aria-pressed={displayMode === 'dark'}
			aria-label={t().gallery.showDark}
			onclick={() => setMode('dark')}
		>
			<Icon name="moon" />
		</button>
	</div>
</div>
<p class="gal-count">
	{t().gallery.showingA} <b>{visible.length}</b>
	{t().gallery.showingB} <b>{filtered.length}</b>
	{filtered.length === 1 ? t().gallery.showingCOne : t().gallery.showingC}
</p>

<div class="gal-track view-grid" aria-label={t().gallery.title}>
	{#each visible as v (v.index)}
		<button
			class="gcard"
			class:is-active={app.design.pattern === v.pattern &&
				app.design.paletteId === v.paletteId &&
				app.design.seed === v.seed}
			type="button"
			onclick={() => useCard(v)}
			aria-label="{t().explore.use} {patternName(v.pattern)} · {paletteName(v.paletteId)}"
		>
			<span class="gthumb">
				<Wallpaper
					design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
					variant={shownVariant(v)}
					width={420}
					height={518}
					defer
				/>
			</span>
			<span class="gbody">
				<span class="gtitle">{patternName(v.pattern)}</span>
				<span class="gsub">
					{paletteName(v.paletteId)} · {shownVariant(v) === 'dark'
						? t().studio.dark
						: t().studio.light}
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

<PatternPicker
	bind:open={pickerOpen}
	patterns={PATTERN_LIST}
	design={app.design}
	selected={family}
	allowAll
	activeLabel={t().gallery.filterActive}
	onselect={setFamily}
/>

<style>
	.gal-pattern-btn {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 8px 16px;
		border: 1.5px solid var(--line);
		border-radius: 14px;
		background: var(--surface);
		color: var(--text);
		font-weight: 800;
		font-size: 14px;
	}
	.gal-pattern-btn :global(.icon) {
		width: 16px;
		height: 16px;
	}
	.gal-pattern-reset {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--muted);
	}
	.gal-pattern-reset :global(.icon) {
		width: 16px;
		height: 16px;
	}
	.gal-mode :global(.icon) {
		width: 18px;
		height: 18px;
	}
	.gal-mode {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		align-items: center;
		margin-left: auto;
	}
</style>
