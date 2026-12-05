<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { HARMONIES, type Harmony } from '#lib/palettes/harmony.ts';

	interface Props {
		t: Translate;
		value: Harmony;
		onchange: (harmony: Harmony) => void;
	}

	let { t, value, onchange }: Props = $props();

	// The color panel renders only in the browser, so unlike LanguageMenu the attribute can be set
	// from the first render: there is no prerendered HTML to keep free of it.
	let open = $state(false);
	let root = $state<HTMLElement>();
	let button = $state<HTMLButtonElement>();
	let list = $state<HTMLElement>();

	const label = (harmony: Harmony) => t(`create.color.${harmony}`);
	const current = $derived(label(value));

	// A press outside closes the list without changing anything.
	$effect(() => {
		if (!open) return;
		const close = (event: PointerEvent) => {
			if (!root?.contains(event.target as Node)) open = false;
		};
		document.addEventListener('pointerdown', close);
		return () => document.removeEventListener('pointerdown', close);
	});

	const options = () => Array.from(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);

	async function openList() {
		open = true;
		await tick();
		options()[HARMONIES.indexOf(value)]?.focus();
	}

	function closeList() {
		open = false;
		button?.focus();
	}

	function choose(harmony: Harmony) {
		closeList();
		if (harmony !== value) onchange(harmony);
	}

	function onKeydown(event: KeyboardEvent) {
		const items = options();
		const index = items.indexOf(event.target as HTMLElement);
		if (event.key === 'Escape' && open) {
			// Only the list closes: stopping the event keeps the bottom sheet's Esc handler from also
			// closing the sheet (B6), and preventDefault keeps a surrounding popover open.
			event.preventDefault();
			event.stopPropagation();
			closeList();
		} else if (event.key === 'Tab') {
			// The focused option is removed before Tab moves on. Focus goes back to the button first, so
			// Tab and Shift+Tab continue from it and not from where the option used to be.
			if (open) closeList();
		} else if (index < 0) {
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				event.preventDefault();
				if (!open) void openList();
			}
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			items[Math.min(index + 1, items.length - 1)].focus();
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			items[Math.max(index - 1, 0)].focus();
		} else if (event.key === 'Home') {
			event.preventDefault();
			items[0].focus();
		} else if (event.key === 'End') {
			event.preventDefault();
			items[items.length - 1].focus();
		}
	}
</script>

<!-- A listbox of buttons, not a <select>: the browser draws a <select> list, which the design system cannot style. -->
<div class="menu" bind:this={root} onkeydown={onKeydown} role="presentation">
	<button
		type="button"
		class="button type-control"
		bind:this={button}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-label={t('create.color.harmony', { value: current })}
		onclick={() => (open ? closeList() : openList())}
	>
		<span class="label">
			<span class="current">{current}</span>
			<!-- Every name is laid under the current one, so the button is as wide as the longest option. -->
			{#each HARMONIES as harmony (harmony)}
				<span class="sizer" aria-hidden="true">{label(harmony)}</span>
			{/each}
		</span>
		<span class="chevron"><Icon name="chevron" /></span>
	</button>
	{#if open}
		<div class="list" role="listbox" aria-label={t('create.color.harmonyList')} bind:this={list}>
			{#each HARMONIES as harmony (harmony)}
				<button
					type="button"
					class="option type-control"
					role="option"
					aria-selected={harmony === value}
					tabindex="-1"
					onclick={() => choose(harmony)}
				>
					{label(harmony)}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.menu {
		position: relative;
		flex: none;
		max-width: 100%;
	}

	.button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		width: 100%;
		height: 44px;
		padding: 0 var(--space-3);
		border: 2px solid var(--color-border-strong);
		background: var(--color-surface);
		color: var(--color-text);
		font-family: inherit;
		/* 16 px below 1024 px so iOS does not zoom when the button takes focus. */
		font-size: 1rem;
		text-align: left;
		cursor: pointer;
		translate: 0px;
		transition: background-color 150ms ease-out;
	}

	.button:focus-visible {
		outline-offset: 0;
		box-shadow: var(--shadow-field);
	}

	.label {
		display: grid;
		min-width: 0;
	}

	.current,
	.sizer {
		grid-area: 1 / 1;
		min-width: 0;
		white-space: nowrap;
	}

	.current {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.sizer {
		height: 0;
		overflow: hidden;
		visibility: hidden;
	}

	.chevron {
		display: flex;
	}

	.button[aria-expanded='true'] .chevron {
		transform: rotate(180deg);
	}

	/* The list floats over the panel content below instead of pushing it down. */
	.list {
		position: absolute;
		top: calc(100% + var(--space-1));
		left: 0;
		z-index: 1;
		display: flex;
		flex-direction: column;
		min-width: 100%;
		border: 2px solid var(--color-border-strong);
		background: var(--color-surface);
	}

	.option {
		min-height: 44px;
		padding: 0 var(--space-3);
		border: 0;
		background: var(--color-surface);
		color: var(--color-text);
		font-family: inherit;
		font-size: 1rem;
		text-align: left;
		white-space: nowrap;
		cursor: pointer;
	}

	.option[aria-selected='true'] {
		background: var(--color-accent);
		color: var(--color-on-accent);
	}

	.option:focus-visible {
		outline-offset: -3px;
	}

	/* On the accent fill the focus colour is too faint in the dark theme (1.6:1), so the ring takes the
	   text colour of the fill (THM-06). */
	.option[aria-selected='true']:focus-visible {
		outline-color: var(--color-on-accent);
	}

	@media (hover: hover) {
		.button:hover {
			background: var(--color-surface-sunken);
		}

		.option[aria-selected='false']:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.button:active {
			translate: 2px 2px;
		}
	}

	/* Forced colours drop the fill, so the selected option is marked by an outline inside its edge. The
	   focus ring sits outside the edge, so the two stay apart. */
	@media (forced-colors: active) {
		.option[aria-selected='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		.option[aria-selected='true']:focus-visible {
			outline-color: Highlight;
			outline-offset: 0;
		}
	}

	@media (min-width: 1024px) {
		.button,
		.option {
			font-size: 0.875rem;
		}
	}
</style>
