<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
	import { app, localizedPath, t } from '#lib/state.svelte.ts';
</script>

<svelte:head>
	<title>{page.status} — {t().notFound.title} · Valchora</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="not-found">
	<Logo size={56} />
	<p class="code">{page.status}</p>
	<h1>{t().notFound.title}</h1>
	<p class="lead">{t().notFound.lead}</p>
	<!-- Bahasa halaman ini dari URL yang gagal (/en/… Inggris, selain itu Indonesia). -->
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
	<a class="home" href={localizedPath('/', app.lang)}>{t().notFound.home}</a>
</section>

<style>
	.not-found {
		max-width: 560px;
		margin: 0 auto;
		padding: 160px var(--gutter) 96px;
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.code {
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-weight: 700;
		color: var(--muted);
		margin: 24px 0 8px;
	}
	h1 {
		font-family:
			'Unbounded Variable', 'Unbounded', 'Manrope Variable', 'Manrope', system-ui, sans-serif;
		font-size: clamp(28px, 5vw, 40px);
		line-height: 1.1;
		margin: 0 0 16px;
	}
	.lead {
		color: var(--muted);
		font-size: 16.5px;
		margin: 0 0 32px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 12px 24px;
		border-radius: 999px;
		background: var(--ink);
		color: var(--cream);
		font-weight: 700;
		text-decoration: none;
	}
</style>
