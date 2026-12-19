<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import { app, chooseLang, setTheme, t } from '#lib/state.svelte.ts';
	import type { Lang } from '#lib/i18n.ts';

	let langOpen = $state(false);
	let navEl: HTMLElement | undefined = $state();
	let langBtn: HTMLButtonElement | undefined = $state();
	// Tautan pulang mengikuti bahasa URL aktif.
	const homeHref = $derived(app.lang === 'en' ? `${resolve('/en')}/` : resolve('/'));

	async function pickLang(lang: Lang) {
		langOpen = false;
		if (lang !== app.lang) {
			// Bahasa ditentukan URL: navigasi ke padanan alamat ini,
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- padanan URL bahasa dari chooseLang
			await goto(chooseLang(lang, page.url.pathname, page.url.hash));
		}
		langBtn?.focus();
	}
	const langOptions: [Lang, string][] = [
		['id', 'Indonesia'],
		['en', 'English']
	];
</script>

<svelte:window
	onclick={(e) => {
		if (navEl && !navEl.contains(e.target as Node)) langOpen = false;
	}}
	onkeydown={(e) => {
		if (e.key === 'Escape') langOpen = false;
	}}
/>

<header class="create-nav-wrap" class:capsule={app.createSheetOpen}>
	<nav class="create-nav" aria-label={t().nav.main} bind:this={navEl}>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
		<a class="logo" href={homeHref} aria-label="Valchora — {t().createPage.home}">
			<!-- Logo Valchora: V geometris balok + kotak koral terpisah di kanan bawah.
			     V mengikuti currentColor (hitam di terang, putih di gelap), koral tetap. -->
			<svg height="26" viewBox="0 0 621 584" aria-hidden="true" focusable="false" class="logo-mark">
				<path fill="currentColor" d="M0 0h145l110 355L366 0h145L328 584H183z" />
				<rect x="439" y="402" width="182" height="182" fill="#FF6B6B" />
			</svg>Valchora
		</a>
		<div class="create-nav-right">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
			<a class="create-nav-link" href={homeHref}>{t().createPage.home}</a>
			<div class="lang-select">
				<button
					class="lang-select-btn"
					type="button"
					aria-haspopup="listbox"
					aria-expanded={langOpen}
					aria-label={t().nav.language}
					bind:this={langBtn}
					onclick={() => (langOpen = !langOpen)}
				>
					<span class="lang-full" lang={app.lang}>
						{app.lang === 'id' ? 'Indonesia' : 'English'}
					</span>
					<span class="lang-short" lang={app.lang}>{app.lang === 'id' ? 'ID' : 'EN'}</span>
					<Icon name="chevron-down" />
				</button>
				{#if langOpen}
					<div class="lang-list" role="listbox" aria-label={t().nav.language}>
						{#each langOptions as [code, label] (code)}
							<button
								class="lang-option"
								type="button"
								role="option"
								aria-selected={app.lang === code}
								lang={code}
								onclick={() => pickLang(code)}
							>
								<span class="check" aria-hidden="true">✓</span>{label}
							</button>
						{/each}
					</div>
				{/if}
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
		</div>
	</nav>
</header>

<style>
	.create-nav-wrap {
		position: relative;
		z-index: 100;
		padding: 12px var(--gutter) 0;
	}
	.create-nav {
		max-width: none;
	}
	.create-nav-link {
		font-weight: 700;
		text-decoration: none;
		color: var(--text);
		padding: 10px 8px 10px 12px;
		border-radius: 999px;
		white-space: nowrap;
	}
	.create-nav-right {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.lang-short {
		display: none;
	}
	.create-nav .lang-select {
		position: relative;
		padding: 0;
	}
	.create-nav .lang-list {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		min-width: 168px;
		z-index: 101;
		margin-top: 0;
		box-shadow: 0 16px 40px rgba(20, 16, 31, 0.18);
	}
	/* Tablet/ponsel: navbar kotak penuh membentang selebar layar, bukan kapsul
	   melayang. Tinggi total dipertahankan (76px, ponsel 74px) agar hitungan
	   tinggi halaman Create tidak berubah. */
	@media (max-width: 1023px) {
		.create-nav-wrap {
			padding: 0;
		}
		.create-nav {
			min-height: 76px;
			box-sizing: border-box;
			padding: 8px 16px;
			border-top: 0;
			border-inline: 0;
			border-radius: 0;
			background: var(--surface);
			backdrop-filter: none;
		}
		/* Panel/bottom sheet terbuka: navbar kembali kapsul melayang seperti
		   semula, tinggi total tetap 76px (padding atas 12 + kapsul 64). */
		.create-nav-wrap.capsule {
			padding: 12px var(--gutter) 0;
		}
		.capsule .create-nav {
			min-height: 64px;
			padding: 8px 8px 8px 18px;
			border: 1px solid var(--line);
			border-radius: 999px;
			background: color-mix(in srgb, var(--surface) 86%, transparent);
			backdrop-filter: blur(16px);
		}
	}
	@media (max-width: 640px) {
		.create-nav {
			min-height: 74px;
			padding: 8px 12px;
			gap: 4px;
		}
		.capsule .create-nav {
			min-height: 62px;
			padding: 8px 8px 8px 12px;
		}
		.create-nav .logo {
			padding-left: 8px;
			gap: 6px;
			font-size: 15px;
			margin-right: 0;
		}
		.create-nav-link {
			padding: 10px 8px;
			font-size: 14px;
			white-space: nowrap;
		}
		.create-nav-right {
			gap: 4px;
		}
		.lang-full {
			display: none;
		}
		.lang-short {
			display: inline;
		}
		.create-nav .lang-select-btn {
			width: auto;
			padding: 10px;
			gap: 4px;
		}
	}
</style>
