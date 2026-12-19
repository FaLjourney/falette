<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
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

	// Id judul unik per instans: Home memasang dua picker (Studio+Galeri).
	const uid = $props.id();
	const titleId = `${uid}-pattern-picker-title`;

	let dialog: HTMLDialogElement | undefined = $state();
	let search: HTMLInputElement | undefined = $state();
	let bodyEl: HTMLDivElement | undefined = $state();
	let query = $state('');
	let category = $state<Category | 'all'>('all');
	let returnFocus: HTMLElement | null = null;
	// Roving tabindex: satu kartu saja yang masuk urutan Tab, sisanya
	// dicapai dengan tombol panah (200 kartu tidak membanjiri Tab).
	let activeIndex = $state(0);
	// Thumbnail yang sudah dekat viewport picker (IO bersama, 300px).
	// Dipertahankan antar-buka: modulnya sudah termuat, tampil seketika.
	const revealed = new SvelteSet<string>();

	const categories = $derived(patternCategories(patterns));
	const groups = $derived(groupPatterns(filterPatterns(patterns, query, category)));
	const shown = $derived(groups.reduce((n, g) => n + g.patterns.length, 0));
	// Indeks datar mengikuti urutan DOM (kelompok kategori berurutan).
	const flatIndex = $derived(
		new Map(groups.flatMap((g) => g.patterns).map((p, i) => [p.id, i] as const))
	);
	const rovingIndex = $derived(shown === 0 ? -1 : Math.min(activeIndex, shown - 1));

	// <dialog> modal bawaan: Esc menutup, fokus terkurung di panel,
	// halaman di belakang tidak bisa di-scroll/diklik. Isi dialog hanya
	// dirender saat open ({#if open} di templat), jadi HTML prerender
	// tidak membawa 200 kartu picker tertutup; efek ini berjalan setelah
	// DOM diperbarui, jadi input pencarian sudah terpasang saat difokus.
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			returnFocus = document.activeElement as HTMLElement | null;
			query = '';
			category = 'all';
			// Tab pertama ke grid mendarat di pola terpilih, bukan kartu pertama.
			activeIndex = untrack(() => Math.max(0, flatIndex.get(selectedId) ?? 0));
			dialog.showModal();
			search?.focus();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	function onDialogClose() {
		open = false;
		for (const io of observers.values()) io.disconnect();
		observers.clear();
		// Kembalikan fokus ke tombol pembuka bila masih ada di halaman.
		if (returnFocus?.isConnected) returnFocus.focus();
		returnFocus = null;
	}

	function onBackdropClick(e: MouseEvent) {
		// Klik pada backdrop mendarat di elemen <dialog> itu sendiri.
		if (e.target === dialog) dialog?.close();
	}

	function onDialogKeydown(e: KeyboardEvent) {
		// Esc bawaan <dialog> sudah menutup; tangani eksplisit agar jalur
		// tutupnya sama (onclose -> return focus) di semua peramban.
		if (e.key === 'Escape' && dialog?.open) {
			e.preventDefault();
			dialog.close();
		}
	}

	function focusCard(index: number) {
		if (shown === 0) return;
		const target = Math.max(0, Math.min(index, shown - 1));
		activeIndex = target;
		bodyEl?.querySelectorAll<HTMLElement>('.picker-card')[target]?.focus();
	}

	// Navigasi panah grid: kiri/kanan selangkah, atas/bawah sebaris
	// (jumlah kolom dari grid kartu ini), Home/End ke ujung daftar.
	function onCardKeydown(e: KeyboardEvent, index: number) {
		const grid = (e.currentTarget as HTMLElement).parentElement;
		const columns = grid
			? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length)
			: 1;
		let target: number | null = null;
		switch (e.key) {
			case 'ArrowRight':
				target = index + 1;
				break;
			case 'ArrowLeft':
				target = index - 1;
				break;
			case 'ArrowDown':
				target = index + columns;
				break;
			case 'ArrowUp':
				target = index - columns;
				break;
			case 'PageDown':
				target = index + columns * 3;
				break;
			case 'PageUp':
				target = index - columns * 3;
				break;
			case 'Home':
				target = 0;
				break;
			case 'End':
				target = shown - 1;
				break;
		}
		if (target === null) return;
		e.preventDefault();
		focusCard(target);
	}

	function onSearchKeydown(e: KeyboardEvent) {
		// Panah bawah dari pencarian masuk ke kartu roving saat ini.
		if (e.key === 'ArrowDown' && shown > 0) {
			e.preventDefault();
			focusCard(rovingIndex);
		}
	}

	// Satu IntersectionObserver bersama per wadah scroll (bukan satu per
	// thumbnail): kartu baru memasang Wallpaper-nya saat berada dalam
	// 300px dari viewport picker, jadi membuka picker tidak me-render
	// 200 SVG sekaligus dan scroll tidak memuat terlalu jauh ke depan.
	const observers = new SvelteMap<Element, IntersectionObserver>();
	const observedIds = new WeakMap<Element, string>();

	function reveal(node: HTMLElement, id: string) {
		observedIds.set(node, id);
		if (revealed.has(id)) return;
		if (!('IntersectionObserver' in window)) {
			revealed.add(id);
			return;
		}
		const root = node.closest('.picker-body');
		if (!root) {
			revealed.add(id);
			return;
		}
		let io = observers.get(root);
		if (!io) {
			io = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (!entry.isIntersecting) continue;
						const patternId = observedIds.get(entry.target);
						if (patternId) revealed.add(patternId);
						io?.unobserve(entry.target);
					}
				},
				{ root, rootMargin: '300px' }
			);
			observers.set(root, io);
		}
		io.observe(node);
		return {
			update(nextId: string) {
				observedIds.set(node, nextId);
			},
			destroy() {
				io?.unobserve(node);
			}
		};
	}
</script>

<!-- Isi hanya dirender saat open: dialog tertutup tidak ikut ter-prerender
     (sebelumnya 200 kartu per picker memenuhi HTML Home). -->
<dialog
	bind:this={dialog}
	class="picker"
	aria-labelledby={titleId}
	onclose={onDialogClose}
	onclick={onBackdropClick}
	onkeydown={onDialogKeydown}
>
	{#if open}
		<div class="picker-head">
			<div>
				<h2 id={titleId}>{t().studio.picker.title}</h2>
				<p aria-live="polite">
					{shown}
					{shown === 1 ? t().studio.picker.countOne : t().studio.picker.count}
				</p>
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
					oninput={() => (activeIndex = 0)}
					onkeydown={onSearchKeydown}
					placeholder={t().studio.picker.searchPlaceholder}
					autocomplete="off"
				/>
			</label>
			<div class="picker-families" role="group" aria-label={t().studio.picker.familyLabel}>
				<button
					class="fchip"
					type="button"
					aria-pressed={category === 'all'}
					onclick={() => {
						category = 'all';
						activeIndex = 0;
					}}
				>
					{t().studio.picker.all}
				</button>
				{#each categories as c (c)}
					<button
						class="fchip"
						type="button"
						aria-pressed={category === c}
						onclick={() => {
							category = c;
							activeIndex = 0;
						}}
					>
						{t().studio.picker.categories[c]}
					</button>
				{/each}
			</div>
		</div>

		<div class="picker-body" bind:this={bodyEl}>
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
									tabindex={flatIndex.get(p.id) === rovingIndex ? 0 : -1}
									onclick={() => onselect(p.id)}
									onfocus={() => (activeIndex = flatIndex.get(p.id) ?? 0)}
									onkeydown={(e) => onCardKeydown(e, flatIndex.get(p.id) ?? 0)}
									use:reveal={p.id}
								>
									<span class="picker-thumb">
										{#if revealed.has(p.id)}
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
										{/if}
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
	{/if}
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
		background: var(--bg2);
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
