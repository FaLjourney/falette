<script lang="ts">
	import type { Translate } from '#lib/i18n/index.ts';
	import Icon from '../Icon.svelte';

	interface Props {
		t: Translate;
	}

	let { t }: Props = $props();

	const ITEMS = ['1', '2', '3', '4', '5', '6'] as const;
</script>

<section id="faq" aria-labelledby="faq-title">
	<h2 id="faq-title">{t('home.faq.title')}</h2>
	<div class="list">
		<!-- The first question starts open (FaL's answer 5). -->
		{#each ITEMS as item, i (item)}
			<details open={i === 0}>
				<summary><Icon name="chevron" />{t(`home.faq.items.${item}.q`)}</summary>
				<p>{t(`home.faq.items.${item}.a`)}</p>
			</details>
		{/each}
	</div>
</section>

<style>
	/* At least one screen under the sticky navbar (HOME-15); the content may grow past it. */
	section {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: calc(100svh - var(--navbar-height));
		max-width: 1200px;
		margin: 0 auto;
		padding: var(--space-9) var(--space-6);
		scroll-margin-top: var(--navbar-height);
	}

	h2 {
		margin: 0 0 var(--space-6);
		font-size: clamp(2.25rem, 4.4vw, 3.5rem);
		line-height: 1;
		font-weight: 900;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	/* No boxes: the questions are only split by thick lines (HOME-11). */
	.list {
		border-top: 4px solid var(--color-border-strong);
	}

	details {
		padding: var(--space-3) 0;
		border-bottom: 4px solid var(--color-border-strong);
	}

	summary {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: 56px;
		font-size: clamp(1.125rem, 0.85rem + 1.2vw, 1.75rem);
		line-height: 1.3;
		font-weight: 900;
		letter-spacing: -0.015em;
		text-wrap: balance;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	/* The arrow before the question points right when closed and down when open, 3 px to balance the
	   900 weight next to it (design system, Ikon dan logo). */
	summary :global(svg) {
		width: 20px;
		height: 20px;
		rotate: -90deg;
	}

	summary :global(svg path) {
		stroke-width: 3px;
		vector-effect: non-scaling-stroke;
	}

	details[open] > summary :global(svg) {
		rotate: none;
	}

	/* More specific than the body color of Home paragraphs (main p). */
	details p {
		max-width: 64ch;
		margin: var(--space-2) 0 var(--space-3) var(--space-6);
		color: var(--color-text-muted);
		text-wrap: pretty;
	}

	@media (max-width: 640px) {
		summary {
			letter-spacing: 0;
		}
	}
</style>
