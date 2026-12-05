<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { SECTIONS, type Section } from './summary';

	interface Props {
		t: Translate;
		/** The open row, or `null` when all are closed. */
		open: Section | null;
		summaries: Record<Section, string>;
		ontoggle: (section: Section) => void;
		/** What the Pattern row holds: the tiles and the params (PAT-01 to PAT-03). */
		patternContent?: Snippet;
		/** What the Export row holds in this session: the PNG messages (EXP-06, EXP-07). */
		exportContent?: Snippet;
		/** What the Color row holds (COL-01 to COL-05); rendered only while the row is open. */
		colorContent?: Snippet;
	}

	let { t, open, summaries, ontoggle, patternContent, exportContent, colorContent }: Props =
		$props();

	let scroll: HTMLElement;

	// Opening a row starts the rows at the top again (docs/design-system/components/AccordionRow).
	$effect(() => {
		if (open !== null) scroll.scrollTop = 0;
	});
</script>

<!-- The five rows of the desktop panel (PRD 8.1): one open at a time, their titles stuck to the
     edges of the scroll area so every summary stays in view. -->
<div
	class="scroll"
	bind:this={scroll}
	data-open={open === null ? undefined : SECTIONS.indexOf(open)}
>
	{#each SECTIONS as section (section)}
		<div class="row">
			<h2>
				<button
					type="button"
					class="head"
					aria-expanded={open === section}
					onclick={() => ontoggle(section)}
				>
					<Icon name="chevron" />
					<span class="title type-label">{t(`create.section.${section}`)}</span>
					<span class="summary">{summaries[section]}</span>
				</button>
			</h2>
			{#if section === 'pattern' && patternContent}
				<div class="body" hidden={open !== 'pattern'}>
					{@render patternContent()}
				</div>
			{/if}
			{#if section === 'color' && colorContent && open === 'color'}
				<div class="body">
					{@render colorContent()}
				</div>
			{/if}
			{#if section === 'export' && exportContent}
				<div class="body" hidden={open !== 'export'}>
					{@render exportContent()}
				</div>
			{/if}
		</div>
	{/each}
</div>

<style>
	.scroll {
		--hp: 57px;
		--oi: 0;
		flex: 1 1 0;
		min-block-size: 0;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--color-border-strong) transparent;
		scroll-padding-block: calc(var(--hp) * (var(--oi) + 1)) calc(var(--hp) * (4 - var(--oi)));
	}

	.scroll[data-open='1'] {
		--oi: 1;
	}

	.scroll[data-open='2'] {
		--oi: 2;
	}

	.scroll[data-open='3'] {
		--oi: 3;
	}

	.scroll[data-open='4'] {
		--oi: 4;
	}

	.row {
		--i: 0;
		display: contents;
	}

	.row:nth-child(2) {
		--i: 1;
	}

	.row:nth-child(3) {
		--i: 2;
	}

	.row:nth-child(4) {
		--i: 3;
	}

	.row:nth-child(5) {
		--i: 4;
	}

	/* The open title and those above it stack at the top, the ones after it at the bottom. */
	h2 {
		position: sticky;
		z-index: 2;
		inset-block: calc(var(--hp) * var(--i)) calc(var(--hp) * (4 - var(--i)));
		margin: 0;
		border-block-start: 1px solid var(--color-border-strong);
		background: var(--color-surface);
	}

	.row:first-child h2 {
		border-block-start-color: transparent;
	}

	.head {
		inline-size: 100%;
		min-block-size: 56px;
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: 0 var(--space-4);
		border: 0;
		background: transparent;
		color: var(--color-text);
		font: inherit;
		text-align: start;
		cursor: pointer;
		transition: background-color 150ms ease-out;
	}

	.head:focus-visible {
		outline-offset: -3px;
	}

	@media (hover: hover) {
		.head:hover {
			background: var(--color-surface-sunken);
		}
	}

	/* Points right while closed and down while open. */
	.head :global(svg) {
		rotate: -90deg;
	}

	.head[aria-expanded='true'] :global(svg) {
		rotate: none;
	}

	.title {
		font-size: 0.8125rem;
		text-wrap: balance;
	}

	.summary {
		margin-inline-start: auto;
		color: var(--color-text-muted);
		font-size: 0.875rem;
		font-weight: 400;
		text-align: end;
	}

	/* Holds the Pattern panel and the PNG messages; the other rows get their contents in sessions 6 to 10. */
	.body {
		padding: var(--space-1) var(--space-4) var(--space-5);
	}

	.body[hidden] {
		display: none;
	}

	/* The live regions stay in the page while empty (ExportMessage); they take no room then. */
	.body:not(:has([role] > *)) {
		padding: 0;
	}

	/* Short desktop screens: tighter rows so all five titles stay in view (AccordionRow). */
	@media (max-height: 879px) {
		.scroll {
			--hp: 49px;
		}

		.head {
			min-block-size: 48px;
		}

		.body {
			padding: 0 var(--space-4) var(--space-3);
		}
	}

	@media (max-height: 699px) {
		.scroll {
			--hp: 45px;
		}

		.head {
			min-block-size: 44px;
		}
	}
</style>
