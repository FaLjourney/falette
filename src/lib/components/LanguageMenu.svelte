<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import type { ResolvedPathname } from '$app/types';
	import { languages, type Language } from '../../params/lang';
	import { pathInLanguage, type Translate } from '#lib/i18n/index.ts';
	import Icon from './Icon.svelte';

	interface Props {
		lang: Language;
		t: Translate;
	}

	let { lang, t }: Props = $props();

	let open = $state(false);
	// The attribute is left out of the prerendered HTML and set once the page is running.
	let mounted = $state(false);
	let root = $state<HTMLElement>();
	let button = $state<HTMLButtonElement>();
	let list = $state<HTMLElement>();

	const current = $derived(t(`languages.${lang}`));

	onMount(() => {
		mounted = true;
	});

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
		options()[languages.indexOf(lang)]?.focus();
	}

	function closeList() {
		open = false;
		button?.focus();
	}

	async function choose(code: Language) {
		closeList();
		// Picking the language already shown is still a choice: it is stored so that `/` and `/create/`
		// stop following the browser's language (NAV-10).
		try {
			localStorage.setItem('falette:lang', code);
		} catch {
			// Storage is blocked: the page still changes language, it is just not remembered.
		}
		if (code === lang) return;
		// The query and hash are read here, not from `page.url`, which does not follow a hash that
		// Create wrote with `history.replaceState`. `reset: false` keeps the scroll position and focus.
		const path = `${pathInLanguage(location.pathname, code)}${location.search}${location.hash}`;
		await goto(path as ResolvedPathname, { reset: false });
	}

	function onKeydown(event: KeyboardEvent) {
		const items = options();
		const index = items.indexOf(event.target as HTMLElement);
		if (event.key === 'Escape' && open) {
			// preventDefault keeps the menu panel (a popover) open: the next Esc closes that.
			event.preventDefault();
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
		aria-expanded={mounted ? open : undefined}
		aria-label={t('navbar.language', { language: current })}
		onclick={() => (open ? closeList() : openList())}
	>
		<span class="label">
			<span class="current" {lang}>{current}</span>
			<!-- Every name is laid under the current one, so the button keeps one width in both languages. -->
			{#each languages as code (code)}
				<span class="sizer" aria-hidden="true">{t(`languages.${code}`)}</span>
			{/each}
		</span>
		<span class="chevron"><Icon name="chevron" /></span>
	</button>
	{#if open}
		<div class="list" role="listbox" aria-label={t('navbar.languageList')} bind:this={list}>
			{#each languages as code (code)}
				<button
					type="button"
					class="option type-control"
					role="option"
					lang={code}
					aria-selected={code === lang}
					tabindex="-1"
					onclick={() => choose(code)}
				>
					{t(`languages.${code}`)}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.menu {
		position: relative;
		flex: none;
		margin-top: var(--space-2);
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
		font-size: 1rem;
		text-align: left;
		cursor: pointer;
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

	.list {
		display: flex;
		flex-direction: column;
		margin-top: var(--space-1);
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

	/* Inline in the bar from 900 px: the button is as wide as its text and the list floats under it. */
	@media (min-width: 900px) {
		.menu {
			margin-top: 0;
		}

		.button {
			width: auto;
			font-size: 0.875rem;
		}

		.list {
			position: absolute;
			top: calc(100% + var(--space-1));
			right: 0;
			min-width: 100%;
			margin-top: 0;
		}

		.option {
			font-size: 0.875rem;
		}
	}
</style>
