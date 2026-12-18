<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import Icon from './Icon.svelte';
	import { t } from '#lib/state.svelte.ts';
	import type { Design } from '#lib/design.ts';
	import type { Category } from '#lib/engine/types.ts';
	import {
		filterPatterns,
		groupPatterns,
		patternCategories,
		type PatternMeta
	} from '#lib/pattern-picker.ts';

	let {
		open = $bindable(false),
		patterns,
		design,
		onselect,
		selected,
		allowAll = false,
		activeLabel
	}: {
		open?: boolean;
		patterns: readonly PatternMeta[];
		design: Design;
		onselect: (id: string) => void;
		/** Pola terpilih untuk ditandai; bawaan pola desain aktif (Studio).
		 *  'all' berarti semua pola (penyaring Galeri). */
		selected?: string;
		/** Tampilkan pilihan "Semua pola" di atas daftar (penyaring Galeri). */
		allowAll?: boolean;
		activeLabel?: string;
	} = $props();

	const selectedId = $derived(selected ?? design.pattern);

	let dialog: HTMLDialogElement | undefined = $state();
	let search: HTMLInputElement | undefined = $state();
	let query = $state('');
	let category = $state<Category | 'all'>('all');
	let returnFocus: HTMLElement | null = null;

	const categories = $derived(patternCategories(patterns));
	const groups = $derived(groupPatterns(filterPatterns(patterns, query, category)));
	const shown = $derived(groups.reduce((n, g) => n + g.patterns.length, 0));

	// <dialog> modal bawaan: Esc menutup, fokus terkurung di panel,
	// halaman di belakang tidak bisa di-scroll/diklik.
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			returnFocus = document.activeElement as HTMLElement | null;
			query = '';
			category = 'all';
			dialog.showModal();
			search?.focus();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	function onDialogClose() {
		open = false;
		returnFocus?.focus();
		returnFocus = null;
	}

	function onBackdropClick(e: MouseEvent) {
		// Klik pada backdrop mendarat di elemen <dialog> itu sendiri.
		if (e.target === dialog) dialog?.close();
	}
</script>

<dialog
	bind:this={dialog}
	class="picker"
	aria-labelledby="pattern-picker-title"
	onclose={onDialogClose}
	onclick={onBackdropClick}
>
	<div class="picker-head">
		<div>
			<h2 id="pattern-picker-title">{t().studio.picker.title}</h2>
			<p aria-live="polite">{shown} {t().studio.picker.count}</p>
		</div>
		<button
			class="picker-close"
			type="button"
			aria-label={t().studio.picker.close}
			onclick={() => dialog?.close()}
		>
			<Icon name="x" />
		</button>
	</div>

	<div class="picker-controls">
		<label class="picker-search">
			<span>{t().studio.picker.searchLabel}</span>
			<input
				bind:this={search}
				type="search"
				bind:value={query}
				placeholder={t().studio.picker.searchPlaceholder}
				autocomplete="off"
			/>
		</label>
		<div class="picker-families" role="group" aria-label={t().studio.picker.familyLabel}>
			<button
				class="fchip"
				type="button"
				aria-pressed={category === 'all'}
				onclick={() => (category = 'all')}
			>
				{t().studio.picker.all}
			</button>
			{#each categories as c (c)}
				<button
					class="fchip"
					type="button"
					aria-pressed={category === c}
					onclick={() => (category = c)}
				>
					{t().studio.picker.categories[c]}
				</button>
			{/each}
		</div>
	</div>

	<div class="picker-body">
		{#if allowAll}
			<button
				class="picker-all"
				type="button"
				aria-pressed={selectedId === 'all'}
				onclick={() => onselect('all')}
			>
				{t().gallery.allPatterns} ({patterns.length})
				{#if selectedId === 'all'}
					<span class="picker-active picker-active--inline">
						{activeLabel ?? t().studio.picker.active}
					</span>
				{/if}
			</button>
		{/if}
		{#if shown === 0}
			<p class="picker-empty">{t().studio.picker.empty}</p>
		{:else}
			{#each groups as group (group.category)}
				<section aria-label={t().studio.picker.categories[group.category]}>
					<h3>{t().studio.picker.categories[group.category]}</h3>
					<div class="picker-grid">
						{#each group.patterns as p (p.id)}
							<button
								class="picker-card"
								type="button"
								aria-pressed={selectedId === p.id}
								onclick={() => onselect(p.id)}
							>
								<span class="picker-thumb">
									<Wallpaper
										design={{
											...design,
											pattern: p.id,
											params: p.thumbParams ?? {},
											effects: undefined
										}}
										variant="light"
										width={240}
										height={300}
										defer
									/>
								</span>
								<span class="picker-name">{p.name}</span>
								{#if selectedId === p.id}
									<span class="picker-active">{activeLabel ?? t().studio.picker.active}</span>
								{/if}
							</button>
						{/each}
					</div>
				</section>
			{/each}
		{/if}
	</div>
</dialog>

<style>
	.picker {
		width: min(880px, calc(100vw - 32px));
		max-height: calc(100dvh - 32px);
		margin: auto;
		padding: 0;
		border: 1px solid var(--line);
		border-radius: 28px;
		background: var(--bg2);
		color: var(--text);
		box-shadow: var(--card-shadow);
	}
	.picker[open] {
		display: flex;
		flex-direction: column;
	}
	.picker::backdrop {
		background: rgba(20, 16, 31, 0.55);
	}
	.picker-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding: 24px 24px 16px;
	}
	.picker-head h2 {
		margin: 0;
		font-size: 24px;
		line-height: 1.15;
	}
	.picker-head p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: 14px;
		font-weight: 700;
	}
	.picker-close {
		flex: none;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--surface);
		color: var(--text);
	}
	.picker-close :global(.icon) {
		width: 18px;
		height: 18px;
	}
	.picker-controls {
		padding: 0 24px 16px;
		border-bottom: 1px solid var(--line);
	}
	.picker-search {
		display: block;
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.picker-search input {
		display: block;
		width: 100%;
		min-height: 44px;
		margin-top: 8px;
		padding: 10px 16px;
		border: 1.5px solid var(--line);
		border-radius: 14px;
		background: var(--surface);
		color: var(--text);
		font: inherit;
		font-size: 16px;
		letter-spacing: normal;
		text-transform: none;
	}
	.picker-families {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 12px;
	}
	.picker-body {
		overflow-y: auto;
		padding: 8px 24px 24px;
	}
	/* Kelompok kategori bukan section halaman: tanpa padding section
	   global (88px), jarak antar kelompok hanya margin judulnya. */
	.picker-body section {
		padding: 0;
	}
	.picker-body h3 {
		margin: 20px 0 12px;
		font-size: 12px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.picker-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
		gap: 12px;
	}
	.picker-card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 8px;
		border: 1.5px solid var(--line);
		border-radius: 16px;
		background: var(--surface);
		color: var(--text);
		text-align: left;
	}
	.picker-card[aria-pressed='true'] {
		border-color: var(--purple);
		background: #efe9ff;
		color: #2a1570;
	}
	:global([data-theme='dark']) .picker-card[aria-pressed='true'] {
		background: #2e2360;
		color: #ede8ff;
	}
	.picker-thumb {
		display: block;
		aspect-ratio: 4 / 5;
		border-radius: 10px;
		overflow: hidden;
	}
	.picker-name {
		padding: 0 4px 4px;
		font-weight: 800;
		font-size: 14px;
		line-height: 1.3;
	}
	.picker-active {
		position: absolute;
		top: 16px;
		left: 16px;
		padding: 4px 10px;
		border-radius: 999px;
		background: var(--purple);
		color: #fff;
		font-size: 11px;
		font-weight: 800;
	}
	.picker-all {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 44px;
		margin-top: 16px;
		padding: 10px 16px;
		border: 1.5px solid var(--line);
		border-radius: 14px;
		background: var(--surface);
		color: var(--text);
		font-weight: 800;
		font-size: 14px;
		text-align: left;
	}
	.picker-all[aria-pressed='true'] {
		border-color: var(--purple);
		background: #efe9ff;
		color: #2a1570;
	}
	:global([data-theme='dark']) .picker-all[aria-pressed='true'] {
		background: #2e2360;
		color: #ede8ff;
	}
	.picker-active--inline {
		position: static;
	}
	.picker-empty {
		margin: 32px 0;
		text-align: center;
		color: var(--muted);
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.picker {
			width: 100vw;
			max-width: 100vw;
			height: 100dvh;
			max-height: 100dvh;
			margin: 0;
			border: 0;
			border-radius: 0;
		}
		.picker-head,
		.picker-controls,
		.picker-body {
			padding-inline: 20px;
		}
		.picker-grid {
			grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
		}
	}
</style>
