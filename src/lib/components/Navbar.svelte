<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from './Logo.svelte';
	import { app, setLang, setTheme, t } from '#lib/state.svelte.ts';
	import type { Lang } from '#lib/i18n.ts';

	let exploreOpen = $state(false);
	let langOpen = $state(false);
	let menuOpen = $state(false);
	let active = $state('');
	let exploreBtn: HTMLButtonElement | undefined = $state();
	let langBtn: HTMLButtonElement | undefined = $state();
	let navEl: HTMLElement | undefined = $state();
	const langOptions: [Lang, string][] = [
		['id', 'Indonesia'],
		['en', 'English']
	];
	let optionEls: (HTMLButtonElement | undefined)[] = $state([]);

	const links = $derived([
		['studio', t().nav.studio],
		['galeri', t().nav.gallery],
		['features', t().nav.features],
		['faq', t().nav.faq]
	] as const);
	const exploreLinks = $derived([
		['atas', t().nav.home],
		['preview', t().nav.preview],
		['jelajahi', t().nav.explore],
		['galeri', t().nav.patterns],
		['cara-kerja', t().nav.how]
	] as const);

	function closeAll() {
		exploreOpen = false;
		langOpen = false;
		menuOpen = false;
	}
	function onKeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		if (langOpen) {
			langOpen = false;
			langBtn?.focus();
		} else if (exploreOpen) {
			exploreOpen = false;
			exploreBtn?.focus();
		} else menuOpen = false;
	}
	function onDocClick(e: MouseEvent) {
		if (navEl && !navEl.contains(e.target as Node)) closeAll();
	}
	function pickLang(lang: Lang) {
		setLang(lang);
		langOpen = false;
		langBtn?.focus();
		// Dropdown Jelajahi tetap terbuka agar bahasa bisa diganti balik.
	}
	function langKeydown(e: KeyboardEvent, i: number) {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			optionEls[(i + 1) % 2]?.focus();
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			optionEls[(i + 1) % 2]?.focus();
		} else if (e.key === 'Home') {
			e.preventDefault();
			optionEls[0]?.focus();
		} else if (e.key === 'End') {
			e.preventDefault();
			optionEls[1]?.focus();
		}
	}

	$effect(() => {
		const ids = ['studio', 'galeri', 'features', 'faq', 'preview', 'jelajahi', 'cara-kerja'];
		const onScroll = () => {
			let current = '';
			for (const id of ids) {
				const el = document.getElementById(id);
				if (el && el.getBoundingClientRect().top <= 140) current = id;
			}
			active = current;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});
</script>

<svelte:window onclick={onDocClick} onkeydown={onKeydown} />

<div class="header-wrap">
	<nav aria-label={t().nav.main} bind:this={navEl}>
		<a
			class="logo"
			href="{resolve('/')}#atas"
			aria-label="Falette — {t().nav.home}"
			onclick={closeAll}
		>
			<Logo size={30} />Falette
		</a>
		<div class="nav-links" class:open={menuOpen}>
			{#each links as [id, label] (id)}
				<a href="{resolve('/')}#{id}" class:active={active === id} onclick={closeAll}>{label}</a>
			{/each}
			<div class="nav-more">
				<button
					class="nav-more-btn"
					class:open={exploreOpen}
					class:active={['preview', 'jelajahi', 'cara-kerja'].includes(active)}
					type="button"
					aria-haspopup="true"
					aria-expanded={exploreOpen}
					bind:this={exploreBtn}
					onclick={() => {
						exploreOpen = !exploreOpen;
						if (!exploreOpen) langOpen = false;
					}}
				>
					{t().nav.explore}
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="3"
						stroke-linecap="round"
						aria-hidden="true"
					>
						<path d="m5 9 7 7 7-7" />
					</svg>
				</button>
				<div
					class="nav-more-menu"
					class:open={exploreOpen}
					role="menu"
					aria-label={t().nav.moreSections}
				>
					<span class="nav-more-label">{t().nav.moreSections}</span>
					{#each exploreLinks as [id, label] (id)}
						<a
							href="{resolve('/')}#{id}"
							role="menuitem"
							class:active={active === id}
							onclick={closeAll}
						>
							{label}
						</a>
					{/each}
					<div class="nav-lang" role="group" aria-label={t().nav.language}>
						<span class="nav-more-label" id="langLabel">{t().nav.language}</span>
						<div class="lang-select">
							<button
								class="lang-select-btn"
								type="button"
								aria-haspopup="listbox"
								aria-expanded={langOpen}
								aria-labelledby="langLabel langSelectValue"
								bind:this={langBtn}
								onclick={() => (langOpen = !langOpen)}
								onkeydown={(e) => {
									if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
										e.preventDefault();
										langOpen = true;
										requestAnimationFrame(() => optionEls[app.lang === 'id' ? 0 : 1]?.focus());
									}
								}}
							>
								<span id="langSelectValue" lang={app.lang}>
									{app.lang === 'id' ? 'Indonesia' : 'English'}
								</span>
								<svg
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="3"
									stroke-linecap="round"
									aria-hidden="true"
								>
									<path d="m5 9 7 7 7-7" />
								</svg>
							</button>
							{#if langOpen}
								<div class="lang-list" role="listbox" aria-labelledby="langLabel">
									{#each langOptions as [code, label], i (code)}
										<button
											class="lang-option"
											type="button"
											role="option"
											aria-selected={app.lang === code}
											lang={code}
											bind:this={optionEls[i]}
											onclick={() => pickLang(code)}
											onkeydown={(e) => langKeydown(e, i)}
										>
											<span class="check" aria-hidden="true">✓</span>{label}
										</button>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				</div>
			</div>
		</div>
		<button
			class="icon-btn"
			type="button"
			aria-label={app.theme === 'dark' ? t().nav.themeLight : t().nav.themeDark}
			aria-pressed={app.theme === 'dark'}
			onclick={() => setTheme(app.theme === 'dark' ? 'light' : 'dark')}
		>
			{#if app.theme === 'dark'}
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
					aria-hidden="true"
				>
					<circle cx="12" cy="12" r="4" /><path
						d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
					/>
				</svg>
			{:else}
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
					aria-hidden="true"
				>
					<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z" />
				</svg>
			{/if}
		</button>
		<a class="nav-cta" href="https://falette.vercel.app/create/">{t().nav.create}</a>
		<button
			class="icon-btn burger"
			type="button"
			aria-label={menuOpen ? t().nav.closeMenu : t().nav.menu}
			aria-expanded={menuOpen}
			onclick={() => (menuOpen = !menuOpen)}
		>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M4 7h16M4 12h16M4 17h16" />
			</svg>
		</button>
	</nav>
</div>
