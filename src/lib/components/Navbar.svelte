<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from './Logo.svelte';
	import { app, setLang, setTheme, t } from '#lib/state.svelte.ts';
	import type { Lang } from '#lib/i18n.ts';

	let exploreOpen = $state(false);
	let langOpen = $state(false);
	let menuOpen = $state(false);
	let exploreBtn: HTMLButtonElement | undefined = $state();
	let navEl: HTMLElement | undefined = $state();

	const links = $derived([
		['#studio', t().nav.studio],
		['#galeri', t().nav.gallery],
		['#fitur', t().nav.features],
		['#faq', t().nav.faq]
	] as const);

	const exploreLinks = $derived([
		['#atas', t().nav.home],
		['#pratinjau', t().nav.preview],
		['#galeri', t().nav.patterns],
		['#cara-kerja', t().nav.how]
	] as const);

	function closeAll() {
		exploreOpen = false;
		langOpen = false;
		menuOpen = false;
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			if (langOpen) langOpen = false;
			else if (exploreOpen) {
				exploreOpen = false;
				exploreBtn?.focus();
			} else menuOpen = false;
		}
	}

	function onDocClick(e: MouseEvent) {
		if (navEl && !navEl.contains(e.target as Node)) closeAll();
	}

	function pickLang(lang: Lang) {
		setLang(lang);
		langOpen = false;
		// Dropdown Jelajahi tetap terbuka agar bahasa bisa diganti balik.
	}
</script>

<svelte:window onclick={onDocClick} onkeydown={onKeydown} />

<header class="nav-shell">
	<nav class="nav" aria-label={t().nav.main} bind:this={navEl}>
		<a
			class="brand"
			href="{resolve('/')}#atas"
			aria-label="Falette — {t().nav.home}"
			onclick={closeAll}
		>
			<Logo size={26} />
			<span>Falette</span>
		</a>

		<button
			class="burger"
			aria-expanded={menuOpen}
			aria-label={menuOpen ? t().nav.closeMenu : t().nav.menu}
			onclick={() => (menuOpen = !menuOpen)}
		>
			☰
		</button>

		<div class="links" class:open={menuOpen}>
			{#each links as [href, label] (href)}
				<a href="{resolve('/')}{href}" onclick={closeAll}>{label}</a>
			{/each}

			<div class="explore">
				<button
					class="explore-btn"
					aria-haspopup="menu"
					aria-expanded={exploreOpen}
					bind:this={exploreBtn}
					onclick={() => (exploreOpen = !exploreOpen)}
				>
					{t().nav.explore} <span aria-hidden="true">⌄</span>
				</button>
				{#if exploreOpen}
					<div class="menu" role="menu">
						{#each exploreLinks as [href, label] (href)}
							<a href="{resolve('/')}{href}" role="menuitem" onclick={closeAll}>{label}</a>
						{/each}
						<div class="lang-block">
							<span class="lang-label" id="lang-label">{t().nav.language}</span>
							<button
								class="lang-btn"
								aria-haspopup="listbox"
								aria-expanded={langOpen}
								aria-labelledby="lang-label"
								onclick={() => (langOpen = !langOpen)}
							>
								{app.lang === 'id' ? 'Indonesia' : 'English'}
								<span aria-hidden="true">⌄</span>
							</button>
							{#if langOpen}
								<div class="lang-list" role="listbox" aria-labelledby="lang-label">
									{#each [['id', 'Indonesia'], ['en', 'English']] as [code, label] (code)}
										<button
											role="option"
											aria-selected={app.lang === code}
											class:active={app.lang === code}
											onclick={() => pickLang(code as Lang)}
										>
											{label}
											{#if app.lang === code}<span aria-hidden="true">✓</span>{/if}
										</button>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{/if}
			</div>
		</div>

		<button
			class="theme-btn"
			aria-label={app.theme === 'dark' ? t().nav.themeLight : t().nav.themeDark}
			onclick={() => setTheme(app.theme === 'dark' ? 'light' : 'dark')}
		>
			{app.theme === 'dark' ? '☀' : '☾'}
		</button>
		<a class="btn btn-primary cta" href="https://falette.vercel.app/create/">{t().nav.create}</a>
	</nav>
</header>

<style>
	.nav-shell {
		position: sticky;
		top: 0.75rem;
		z-index: 50;
		padding-inline: 0.75rem;
	}
	.nav {
		max-width: var(--container);
		margin-inline: auto;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--color-surface);
		border: var(--border-width) solid var(--color-border-strong);
		border-radius: var(--radius-pill);
		padding: 0.4rem 0.6rem 0.4rem 1rem;
		box-shadow: var(--shadow-ui);
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		font-family: var(--font-display);
		font-weight: 700;
		text-decoration: none;
		min-height: var(--touch-min);
		margin-right: auto;
	}
	.links {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.links > a,
	.explore-btn {
		display: inline-flex;
		align-items: center;
		min-height: var(--touch-min);
		padding: 0.4rem 0.8rem;
		border-radius: var(--radius-pill);
		text-decoration: none;
		font-weight: 700;
		background: none;
		border: none;
		color: inherit;
	}
	.links > a:hover,
	.explore-btn:hover {
		background: var(--color-surface-muted);
	}
	.explore {
		position: relative;
	}
	.menu {
		position: absolute;
		right: 0;
		top: calc(100% + 0.5rem);
		min-width: 230px;
		background: var(--color-surface);
		border: var(--border-width) solid var(--color-border-strong);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-ui);
		padding: 0.5rem;
		display: grid;
		gap: 0.15rem;
	}
	.menu > a {
		display: flex;
		align-items: center;
		min-height: var(--touch-min);
		padding: 0.4rem 0.8rem;
		border-radius: var(--radius-md);
		text-decoration: none;
		font-weight: 700;
	}
	.menu > a:hover {
		background: var(--color-surface-muted);
	}
	.lang-block {
		border-top: 1px solid var(--color-border);
		margin-top: 0.4rem;
		padding-top: 0.6rem;
		display: grid;
		gap: 0.4rem;
	}
	.lang-label {
		font-family: var(--font-mono);
		font-size: var(--text-eyebrow);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted);
		padding-inline: 0.8rem;
	}
	.lang-btn {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: var(--touch-min);
		padding: 0.4rem 0.8rem;
		border-radius: var(--radius-md);
		border: var(--border-width) solid var(--color-border);
		background: var(--color-surface);
		color: inherit;
		font-weight: 700;
	}
	.lang-list {
		display: grid;
		gap: 0.15rem;
	}
	.lang-list button {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: var(--touch-min);
		padding: 0.4rem 0.8rem;
		border-radius: var(--radius-md);
		border: none;
		background: none;
		color: inherit;
		font-weight: 700;
		text-align: left;
	}
	.lang-list button:hover {
		background: var(--color-surface-muted);
	}
	.lang-list button.active {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}
	.theme-btn,
	.burger {
		width: var(--touch-min);
		height: var(--touch-min);
		border-radius: var(--radius-pill);
		border: var(--border-width) solid var(--color-border);
		background: var(--color-surface);
		color: inherit;
		font-size: 1.1rem;
		flex: none;
	}
	.burger {
		display: none;
	}
	.cta {
		min-height: var(--touch-min);
		padding: 0.5rem 1.1rem;
		white-space: nowrap;
	}
	@media (max-width: 820px) {
		.burger {
			display: block;
			order: 3;
		}
		.theme-btn {
			order: 2;
		}
		.cta {
			order: 1;
		}
		.links {
			display: none;
			position: absolute;
			left: 0.75rem;
			right: 0.75rem;
			top: calc(100% + 0.5rem);
			flex-direction: column;
			align-items: stretch;
			background: var(--color-surface);
			border: var(--border-width) solid var(--color-border-strong);
			border-radius: var(--radius-lg);
			box-shadow: var(--shadow-ui);
			padding: 0.6rem;
		}
		.links.open {
			display: flex;
		}
		.explore .menu {
			position: static;
			border: none;
			box-shadow: none;
			padding: 0.25rem 0 0.25rem 0.8rem;
		}
		.nav {
			position: relative;
			flex-wrap: wrap;
		}
	}
	@media (max-width: 430px) {
		.cta {
			padding-inline: 0.8rem;
		}
		.brand span {
			display: none;
		}
	}
</style>
