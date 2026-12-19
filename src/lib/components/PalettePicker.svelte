<script lang="ts">
	import Icon from './Icon.svelte';
	import { app, t } from '#lib/state.svelte.ts';
	import { PALETTES } from '#lib/palettes.ts';

	let {
		open = $bindable(false),
		selected,
		onselect
	}: {
		open?: boolean;
		/** Palet terpilih untuk ditandai; kosong bila warna kustom aktif. */
		selected?: string;
		onselect: (id: string) => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let search: HTMLInputElement | undefined = $state();
	let query = $state('');
	let returnFocus: HTMLElement | null = null;

	const shown = $derived(
		PALETTES.filter((pal) => {
			const q = query.trim().toLowerCase();
			return (
				!q ||
				pal.name.id.toLowerCase().includes(q) ||
				pal.name.en.toLowerCase().includes(q) ||
				pal.id.includes(q)
			);
		})
	);

	// <dialog> modal bawaan, sama seperti pemilih pola: Esc menutup,
	// fokus terkurung di panel, halaman di belakang tidak bisa diklik.
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			returnFocus = document.activeElement as HTMLElement | null;
			query = '';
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
		if (e.target === dialog) dialog?.close();
	}
</script>

<dialog
	bind:this={dialog}
	class="picker"
	aria-labelledby="palette-picker-title"
	onclose={onDialogClose}
	onclick={onBackdropClick}
>
	<div class="picker-head">
		<div>
			<h2 id="palette-picker-title">{t().studio.palettePicker.title}</h2>
			<p aria-live="polite">
				{shown.length}
				{shown.length === 1 ? t().studio.palettePicker.countOne : t().studio.palettePicker.count}
			</p>
		</div>
		<button
			class="picker-close"
			type="button"
			aria-label={t().studio.palettePicker.close}
			onclick={() => dialog?.close()}
		>
			<Icon name="x" />
		</button>
	</div>

	<div class="picker-controls">
		<label class="picker-search">
			<span>{t().studio.palettePicker.searchLabel}</span>
			<input
				bind:this={search}
				type="search"
				bind:value={query}
				placeholder={t().studio.palettePicker.searchPlaceholder}
				autocomplete="off"
			/>
		</label>
	</div>

	<div class="picker-body">
		{#if shown.length === 0}
			<p class="picker-empty">{t().studio.palettePicker.empty}</p>
		{:else}
			<div class="picker-grid">
				{#each shown as pal (pal.id)}
					<button
						class="picker-card"
						type="button"
						aria-pressed={selected === pal.id}
						onclick={() => onselect(pal.id)}
					>
						<span class="picker-strip">
							{#each pal.colors as c (c)}<i style="background:#{c}"></i>{/each}
						</span>
						<span class="picker-name">{pal.name[app.lang]}</span>
						{#if selected === pal.id}
							<span class="picker-active">{t().studio.picker.active}</span>
						{/if}
					</button>
				{/each}
			</div>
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
	.picker-body {
		overflow-y: auto;
		padding: 16px 24px 24px;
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
	.picker-strip {
		display: flex;
		height: 44px;
		border-radius: 10px;
		overflow: hidden;
	}
	.picker-strip i {
		flex: 1;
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
