<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import { app, chooseLang, setTheme, t } from '#lib/state.svelte.ts';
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

	// Tautan internal mengikuti bahasa URL aktif, bukan selalu versi Indonesia.
	const homeHref = $derived(app.lang === 'en' ? `${resolve('/en')}/` : resolve('/'));
	const createHref = $derived(
		app.lang === 'en' ? `${resolve('/en/create')}/` : `${resolve('/create')}/`
	);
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
	async function pickLang(lang: Lang) {
		langOpen = false;
		if (lang === app.lang) {
			langBtn?.focus();
			return;
		}
		// Bahasa ditentukan URL: pilihan menavigasi ke padanan alamat ini
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- padanan URL bahasa dari chooseLang
		await goto(chooseLang(lang, page.url.pathname, page.url.hash));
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
		<!-- eslint-disable svelte/no-navigation-without-resolve -- href sudah resolve() -->
		<a
			class="logo"
			href="{homeHref}#atas"
			aria-label="Valchora — {t().nav.home}"
			onclick={closeAll}
		>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<!-- Logo Valchora: V geometris balok + kotak koral terpisah di kanan bawah.
			     V mengikuti currentColor (hitam di terang, putih di gelap), koral tetap. -->
			<svg height="26" viewBox="0 0 621 584" aria-hidden="true" focusable="false" class="logo-mark">
				<path fill="currentColor" d="M0 0h145l110 355L366 0h145L328 584H183z" />
				<rect x="439" y="402" width="182" height="182" fill="#FF6B6B" />
			</svg>Valchora
		</a>
		<div class="nav-links" class:open={menuOpen}>
			{#each links as [id, label] (id)}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
				<a href="{homeHref}#{id}" class:active={active === id} onclick={closeAll}>{label}</a>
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
					<Icon name="chevron-down" />
				</button>
				<div
					class="nav-more-menu"
					class:open={exploreOpen}
					role="menu"
					aria-label={t().nav.moreSections}
				>
					<span class="nav-more-label">{t().nav.moreSections}</span>
					{#each exploreLinks as [id, label] (id)}
						<!-- eslint-disable svelte/no-navigation-without-resolve -- href sudah resolve() -->
						<a
							href="{homeHref}#{id}"
							role="menuitem"
							class:active={active === id}
							onclick={closeAll}
						>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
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
								<Icon name="chevron-down" />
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
				<Icon name="sun" />
			{:else}
				<Icon name="moon" />
			{/if}
		</button>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
		<a class="nav-cta" href={createHref} aria-label={t().nav.create}>
			<span class="nav-cta-label">{t().nav.create}</span><Icon name="arrow-right" />
		</a>
		<button
			class="icon-btn burger"
			type="button"
			aria-label={menuOpen ? t().nav.closeMenu : t().nav.menu}
			aria-expanded={menuOpen}
			onclick={() => (menuOpen = !menuOpen)}
		>
			{#if menuOpen}
				<Icon name="x" />
			{:else}
				<Icon name="menu" />
			{/if}
		</button>
	</nav>
</div>
