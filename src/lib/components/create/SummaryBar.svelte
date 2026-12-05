<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { SECTIONS, type Section } from './summary';

	interface Props {
		t: Translate;
		summaries: Record<Section, string>;
		/** The selected pattern with its params (answer 2 a), shown by its bottom; null until ready. */
		thumbnail: string | null;
		/** Light-variant colors of the palette as HEX without `#`. */
		palette: readonly string[];
		onopen: (section: Section) => void;
	}

	let { t, summaries, thumbnail, palette, onopen }: Props = $props();
</script>

<!-- Five cards under the preview below 1024 px (PRD 8.1): each opens its part in the sheet. -->
<div class="cards">
	{#each SECTIONS as section (section)}
		<button type="button" class="card" data-card={section} onclick={() => onopen(section)}>
			{#if section === 'device'}
				<Icon name="phone" />
			{:else if section === 'pattern'}
				<span class="visual thumb">
					{#if thumbnail !== null}
						<img src={thumbnail} alt="" width="28" height="28" />
					{/if}
				</span>
			{:else if section === 'color'}
				<!-- Drawn with fill attributes: a style attribute would break the CSP (T2). -->
				<svg
					class="visual strip"
					width="40"
					height="28"
					viewBox="0 0 {palette.length} 1"
					preserveAspectRatio="none"
					aria-hidden="true"
					focusable="false"
				>
					{#each palette as color, i (i)}
						<rect x={i} y="0" width="1" height="1" fill="#{color}" />
					{/each}
				</svg>
			{:else if section === 'mode'}
				<Icon name="mode" />
			{:else}
				<Icon name="download" />
			{/if}
			<span class="name">{t(`create.section.${section}`)}</span>
			<span class="summary">{summaries[section]}</span>
		</button>
	{/each}
</div>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 2px;
		padding: var(--space-2) var(--space-1);
	}

	/* Three columns on the narrowest phones, so each summary has room (B8). */
	@media (max-width: 371px) {
		.cards {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.card {
		min-inline-size: 0;
		min-block-size: 96px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-1);
		padding: var(--space-2) 0;
		border: 2px solid var(--color-border-strong);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		cursor: pointer;
		translate: 0px;
		transition: background-color 150ms ease-out;
	}

	.card :global(svg) {
		flex: none;
	}

	.card:focus-visible {
		outline-offset: -3px;
	}

	@media (hover: hover) {
		.card:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.card:active {
			translate: 2px 2px;
		}
	}

	.visual {
		display: block;
		flex: none;
		forced-color-adjust: none;
	}

	.thumb {
		inline-size: 28px;
		block-size: 28px;
		overflow: hidden;
		background: var(--color-surface-sunken);
	}

	.thumb img {
		display: block;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
		object-position: bottom;
	}

	.name {
		font-size: 0.75rem;
		font-weight: 700;
	}

	.summary {
		color: var(--color-text-muted);
		font-size: 0.75rem;
		line-height: 1.25;
		text-align: center;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}

	@media (forced-colors: active) {
		.visual {
			outline: 1px solid CanvasText;
		}
	}
</style>
