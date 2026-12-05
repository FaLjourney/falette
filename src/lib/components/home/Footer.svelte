<script lang="ts">
	import type { Translate } from '#lib/i18n/index.ts';
	import { LICENSE_URL } from '../../site';
	import Icon from '../Icon.svelte';

	interface Props {
		t: Translate;
	}

	let { t }: Props = $props();
</script>

<!-- An inverted field with one row: the copyright line and the licence link (HOME-13). -->
<footer>
	<div class="row">
		<p class="copy">
			<span class="dim">{t('home.footer.copyright', { year: __BUILD_YEAR__ })}</span>
			<strong class="name">{t('home.footer.name')}</strong>
			<span class="dim">{t('home.footer.madeBy')}</span>
			<strong>{t('home.footer.author')}</strong>
		</p>
		<a class="license type-label" href={LICENSE_URL} rel="external"
			>{t('home.footer.license')}<Icon name="external" /></a
		>
	</div>
</footer>

<style>
	footer {
		background: var(--color-text);
		color: var(--color-bg);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--space-6);
		max-width: 1200px;
		margin: 0 auto;
		/* 28 px above and 32 px below (design system, Footer). */
		padding: calc(var(--space-6) - var(--space-1)) var(--space-6) var(--space-6);
	}

	.copy {
		margin: 0;
		padding: var(--space-2) 0;
		font-size: 1rem;
		line-height: 1.5;
		font-variant-numeric: tabular-nums;
	}

	/* Dimmed, but still above 4.5:1 on the inverted field in both themes (THM-06). */
	.dim {
		color: color-mix(in srgb, var(--color-bg) 70%, var(--color-text));
	}

	strong {
		font-weight: 700;
	}

	/* Written like the name in the navbar. */
	.name {
		font-size: 1.25rem;
		line-height: 1.2;
		font-weight: 900;
		letter-spacing: -0.02em;
	}

	.license {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: 44px;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
	}

	/* On the inverted field the ring takes the field's text color, as color-on-field does on the
	   color fields: the blue focus color is too faint on the dark theme's white footer. */
	.license:focus-visible {
		outline-color: currentColor;
	}

	@media (hover: hover) {
		.license:hover {
			text-decoration-thickness: 4px;
		}
	}
</style>
