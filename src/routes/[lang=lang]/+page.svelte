<script lang="ts">
	import Alternates from '#lib/components/Alternates.svelte';
	import Faq from '#lib/components/home/Faq.svelte';
	import Features from '#lib/components/home/Features.svelte';
	import Footer from '#lib/components/home/Footer.svelte';
	import Hero from '#lib/components/home/Hero.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.t('meta.home.title')}</title>
	<meta name="description" content={data.t('meta.home.description')} />
</svelte:head>
<Alternates path="" />

<!--
	The sections in their final order (HOME-15). Preview, Patterns, How it works, and the closing call
	come in later sessions; the footer stays outside main (HOME-22).
-->
<main id="main" tabindex="-1">
	<Hero lang={data.lang} t={data.t} />
	<Features t={data.t} />
	<Faq t={data.t} />
</main>
<Footer t={data.t} />

<style>
	/* The skip link moves focus here (HOME-22); the ring would only outline the whole page. */
	main:focus {
		outline: none;
	}

	/* Body paragraphs of Home are a little softer than headings (design system, Bidang warna dan
	   pesan). The dimmed ones (Features, FAQ answers) override this with a more specific rule. */
	main :global(p) {
		color: var(--color-text-body);
	}
</style>
