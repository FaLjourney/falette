<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import { app, setLang, setTheme, t } from '#lib/state.svelte.ts';
	import type { Lang } from '#lib/i18n.ts';

	let langOpen = $state(false);
	let navEl: HTMLElement | undefined = $state();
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

<header class="create-nav-wrap">
	<nav class="create-nav" aria-label={t().nav.main} bind:this={navEl}>
		<a class="logo" href={resolve('/')} aria-label="Falette — {t().createPage.home}">
			<Logo size={26} />Falette
		</a>
		<a class="create-nav-link" href={resolve('/')}>{t().createPage.home}</a>
		<span class="create-nav-active" aria-current="page">Create</span>
		<div class="create-nav-right">
			<div class="lang-select">
				<button
					class="lang-select-btn"
					type="button"
					aria-haspopup="listbox"
					aria-expanded={langOpen}
					aria-label={t().nav.language}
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
								onclick={() => {
									setLang(code);
									langOpen = false;
								}}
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
		padding: 12px var(--gutter) 0;
	}
	.create-nav {
		max-width: none;
	}
	.create-nav-link,
	.create-nav-active {
		font-weight: 700;
		text-decoration: none;
		color: var(--text);
		padding: 10px 12px;
		border-radius: 999px;
	}
	.create-nav-active {
		background: var(--yellow, #ffc94a);
		color: #14101f;
		padding-inline: 14px;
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
		z-index: 95;
		margin-top: 0;
		box-shadow: 0 16px 40px rgba(20, 16, 31, 0.18);
	}
	@media (max-width: 640px) {
		.create-nav-wrap {
			padding-inline: 12px;
		}
		.create-nav {
			padding: 8px;
			gap: 4px;
		}
		.create-nav .logo {
			padding-left: 4px;
			gap: 6px;
			font-size: 15px;
			margin-right: 0;
		}
		.create-nav-link {
			display: none;
		}
		.create-nav-active {
			padding: 10px 12px;
			min-height: 44px;
			display: inline-flex;
			align-items: center;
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
