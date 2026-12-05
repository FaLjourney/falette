<script lang="ts">
	import { page } from '$app/state';
	import Navbar from '#lib/components/Navbar.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// The pages share this layout, and the language switch reuses it, so everything that depends on
	// `data` or on the page is derived.
	const current = $derived(page.route.id === '/[lang=lang]/create' ? 'create' : 'home');

	// The prerendered page already has the right <html lang>; this keeps it right after
	// navigating to another language in the browser (NAV-10).
	$effect(() => {
		document.documentElement.lang = data.lang;
	});
</script>

<!-- --navbar-height and --navbar-pad depend on the page (src/app.css), so everything below reads them from here. -->
<div data-page={current}>
	<a class="skip" href="#main">{data.t('navbar.skip')}</a>
	<Navbar lang={data.lang} t={data.t} {current} />
	{@render children()}
</div>

<style>
	/* Off screen until it gets focus, then shown over the bar (HOME-22). */
	.skip {
		position: fixed;
		top: -80px;
		left: var(--space-4);
		z-index: 10;
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--space-4);
		border: 4px solid var(--color-border-strong);
		background: var(--color-bg);
		color: var(--color-text);
		font-weight: 700;
		text-decoration: none;
	}

	.skip:focus-visible {
		top: var(--space-3);
	}
</style>
