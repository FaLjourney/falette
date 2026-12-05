<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Language } from '../../params/lang';
	import type { Translate } from '#lib/i18n/index.ts';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import LanguageMenu from './LanguageMenu.svelte';
	import Logo from './Logo.svelte';
	import { navbar } from './navbar.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	interface Props {
		lang: Language;
		t: Translate;
		/** The page the bar sits on: Create has a shorter bar and its own Create link. */
		current: 'home' | 'create';
	}

	let { lang, t, current }: Props = $props();

	const sections = ['preview', 'patterns', 'features', 'faq'] as const;

	const home = $derived(current === 'home');

	let panel = $state<HTMLElement>();
	// The attribute is left out of the prerendered HTML and set once the page is running.
	let menuOpen = $state<boolean>();

	// The button can already have opened the panel before the page was running (it works without
	// JavaScript), and that `toggle` event is gone. The attribute starts from the real state.
	onMount(() => {
		menuOpen = panel?.matches(':popover-open') ?? false;
	});

	// From 900 px the panel is part of the bar. One left open when the window widens would still sit on
	// top of the page, so it is closed then.
	$effect(() => {
		const wide = matchMedia('(min-width: 900px)');
		const close = () => {
			if (wide.matches) panel?.hidePopover();
		};
		wide.addEventListener('change', close);
		return () => wide.removeEventListener('change', close);
	});

	// A popover does not close when a link inside it is followed. It is closed after the navigation, not
	// before, so the link is not lost while it is being followed (NAV-05). Back and Forward leave the
	// panel behind on the next page too. Shallow navigations are Create writing its hash, and `goto` is
	// the language menu: neither closes it.
	afterNavigate((navigation) => {
		if ((navigation.type === 'link' || navigation.type === 'popstate') && !navigation.shallow) {
			panel?.hidePopover();
		}
	});

	// afterNavigate does not run for a link that only changes the hash of the current page.
	function closeOnSamePage(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		if (event.currentTarget.pathname === location.pathname) panel?.hidePopover();
	}
</script>

<nav class="nav" class:home aria-label={t('navbar.label')}>
	<div class="bar">
		<Logo {lang} label={t('navbar.logo')} />
		{#if home}
			<!-- The place stays when the button is hidden, and the hidden button is out of the Tab order (NAV-13, NAV-14). -->
			<a
				class="create type-label"
				href={resolve(`${lang}/create/`)}
				data-create-shown={navbar.createShown ? '' : undefined}
			>
				<span class="cap">{t('navbar.create')}</span>
			</a>
		{/if}
		<div
			id="nav-panel"
			class="panel"
			popover="auto"
			bind:this={panel}
			ontoggle={(event) => (menuOpen = event.newState === 'open')}
		>
			{#if !home}
				<a
					class="link"
					href={resolve(`${lang}/create/`)}
					aria-current="page"
					onclick={closeOnSamePage}>{t('navbar.create')}</a
				>
			{/if}
			{#each sections as section (section)}
				<a class="link" href={resolve(`${lang}/#${section}`)} onclick={closeOnSamePage}>
					{t(`navbar.${section}`)}
				</a>
			{/each}
			<LanguageMenu {lang} {t} />
		</div>
		<ThemeToggle label={t('navbar.theme')} />
		<div class="menu-button">
			<IconButton
				popovertarget="nav-panel"
				aria-controls="nav-panel"
				aria-expanded={menuOpen}
				aria-label={t('navbar.menu')}
			>
				<Icon name="menu" />
			</IconButton>
		</div>
	</div>
</nav>

<style>
	.nav {
		--focus-offset: 2px;

		/* The bar is a stacking context above the page, and the language list hangs out of it over the
		   content: that is what keeps the list on top. */
		position: sticky;
		top: 0;
		z-index: 5;
		height: var(--navbar-height);
		border-bottom: 4px solid var(--color-border-strong);
		background: var(--color-bg);
	}

	/* The 56 px bar leaves 4 px above and below a 44 px control: the ring (3 px) sits 1 px off it. */
	@media (max-width: 1023px) {
		.nav:not(.home) {
			--focus-offset: 1px;
		}
	}

	.nav :global(:where(:focus-visible)) {
		outline-offset: var(--focus-offset);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		height: 100%;
		max-width: 1200px;
		margin-inline: auto;
		padding-inline: var(--navbar-pad);
	}

	.nav:not(.home) .bar {
		max-width: 1440px;
	}

	.bar > :global(.logo) {
		flex: none;
		margin-right: auto;
	}

	.menu-button {
		display: flex;
		flex: none;
	}

	/* Create on Home: a pop button. */
	.create {
		display: inline-flex;
		flex: none;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--space-3);
		border: 4px solid var(--color-border-strong);
		background: var(--color-coral);
		color: var(--color-on-field);
		box-shadow: var(--shadow-pop-s);
		text-decoration: none;
		transition:
			background-color 150ms ease-out,
			box-shadow 150ms ease-out,
			translate 150ms ease-out;
	}

	/* Hidden only when scripts run (data-js from theme.js): without them the button stays (NAV-14). */
	:global(html[data-js]) .create:not([data-create-shown]) {
		visibility: hidden;
	}

	.cap {
		text-box: trim-both cap alphabetic;
	}

	.create:active {
		box-shadow: none;
	}

	.nav .create:focus-visible {
		outline-offset: 8px;
	}

	@media (hover: hover) {
		.create:hover {
			background: var(--color-honey);
			box-shadow: var(--shadow-pop-l);
		}

		.create:hover:active {
			box-shadow: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.create:active {
			translate: 6px 6px;
		}
	}

	/* Under 900 px the links are a panel that opens over the page, under the bar (NAV-05). The browser's
	   own popover styles (centred, bordered, padded, scrolling) are all reset here. */
	.panel {
		/* The panel scrolls, so the ring of its first link (3 px) must fit in the 4 px above the link. */
		--focus-offset: 1px;

		position: fixed;
		inset: var(--navbar-height) 0 auto;
		display: none;
		flex-direction: column;
		width: auto;
		height: auto;
		max-height: calc(100svh - var(--navbar-height));
		margin: 0;
		padding: var(--space-1) var(--navbar-pad) var(--space-4);
		overflow-y: auto;
		border: 0;
		border-bottom: 4px solid var(--color-border-strong);
		background: var(--color-bg);
		color: var(--color-text);
	}

	.panel:popover-open {
		display: flex;
	}

	.link {
		display: flex;
		align-items: center;
		min-height: 48px;
		color: var(--color-text);
		font-size: 1.25rem;
		line-height: 1.2;
		font-weight: 700;
		text-decoration: none;
	}

	.link[aria-current='page'] {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
	}

	/* From 900 px the panel is the row of links inside the bar and the menu button is gone. */
	@media (min-width: 900px) {
		.panel {
			--focus-offset: inherit;
		}

		.bar {
			gap: var(--space-4);
		}

		.menu-button {
			display: none;
		}

		.create {
			padding: 0 var(--space-4);
		}

		.panel {
			position: static;
			display: flex;
			flex: none;
			flex-direction: row;
			align-items: center;
			gap: var(--space-4);
			max-height: none;
			padding: 0;
			overflow: visible;
			border: 0;
			background: transparent;
			color: inherit;
		}

		.link {
			justify-content: center;
			min-height: 44px;
			padding: 0 var(--space-1);
			font-size: 0.75rem;
			line-height: 1.3;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			box-shadow: inset 0 -2px 0 transparent;
			transition: box-shadow 150ms ease-out;
		}

		.link[aria-current='page'] {
			text-decoration: none;
			box-shadow: inset 0 -2px 0 var(--color-text);
		}
	}

	@media (min-width: 900px) and (hover: hover) {
		.link:hover {
			box-shadow: inset 0 -2px 0 var(--color-coral);
		}
	}

	@media (min-width: 960px) {
		.panel {
			gap: var(--space-5);
		}

		.home .panel {
			margin-inline-start: var(--space-2);
		}
	}

	@media (forced-colors: active) {
		.link[aria-current='page'] {
			text-decoration: underline;
		}
	}
</style>
