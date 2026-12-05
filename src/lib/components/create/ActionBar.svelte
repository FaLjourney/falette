<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { Translate } from '#lib/i18n/index.ts';

	interface Props {
		t: Translate;
		onshuffle: () => void;
		ondownload: () => void;
		/** A PNG is being made (EXP-07). */
		busy: boolean;
		/** This browser cannot make a PNG of the design's size (EXP-06). */
		tooLarge: boolean;
		/** ID of the message that says why Download is off, while it is. */
		describedby?: string;
	}

	let { t, onshuffle, ondownload, busy, tooLarge, describedby }: Props = $props();

	const shuffleLabel = $derived(t('create.actions.shuffle'));
</script>

<!-- Always in view under the controls (PRD 8.1). The buttons stay focusable while off, so
     aria-disabled is used and the click handlers check the state themselves. -->
<div class="bar">
	<button
		type="button"
		class="pop shuffle type-label"
		title={shuffleLabel}
		aria-keyshortcuts="R"
		onclick={onshuffle}
	>
		<Icon name="shuffle" />
		<span class="label">{shuffleLabel}</span>
		<span class="key" aria-hidden="true">R</span>
	</button>
	<button
		type="button"
		class="pop download type-label"
		aria-disabled={busy || tooLarge ? 'true' : undefined}
		aria-describedby={tooLarge ? describedby : undefined}
		data-off={tooLarge ? '' : undefined}
		onclick={() => {
			if (!busy && !tooLarge) ondownload();
		}}
	>
		{#if busy}
			<span class="label">{t('create.actions.preparing')}</span>
		{:else}
			<Icon name="download" />
			<span class="label">{t('create.actions.download', { format: 'PNG' })}</span>
		{/if}
	</button>
</div>

<style>
	/* The right and bottom padding leave room for the 4 px shadow of the buttons. */
	.bar {
		container-type: inline-size;
		display: flex;
		gap: var(--space-4);
		padding: var(--space-4) calc(var(--space-4) + var(--space-1))
			calc(var(--space-4) + var(--space-1)) var(--space-4);
		border-block-start: 2px solid var(--color-border-strong);
		background: var(--color-surface);
	}

	.pop {
		position: relative;
		flex: 1 1 0;
		min-inline-size: 0;
		block-size: 52px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-2);
		padding: 0;
		border: 4px solid var(--color-border-strong);
		box-shadow: var(--shadow-pop-s);
		font-family: inherit;
		/* The label style at the size of the pop buttons (docs/design-system/components/Button). */
		font-size: 0.875rem;
		white-space: nowrap;
		cursor: pointer;
		translate: 0px;
		transition:
			background-color 150ms ease-out,
			box-shadow 150ms ease-out,
			translate 150ms ease-out;
	}

	.pop:focus-visible {
		outline-offset: 8px;
	}

	.label {
		text-box: trim-both cap alphabetic;
	}

	.shuffle {
		background: var(--color-bg);
		color: var(--color-text);
	}

	.download {
		background: var(--color-coral);
		color: var(--color-on-field);
	}

	.key {
		/* 2 px and 8 px: a keycap inside the 52 px button. */
		padding: calc(var(--space-1) / 2) var(--space-2);
		border: 2px solid currentColor;
		font-size: 0.75rem;
		letter-spacing: 0;
	}

	@media (hover: hover) {
		.pop:not([aria-disabled='true']):hover {
			background: var(--color-honey);
			color: var(--color-on-field);
			box-shadow: var(--shadow-pop-l);
		}
	}

	.pop:not([aria-disabled='true']):active {
		box-shadow: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.pop:not([aria-disabled='true']):active {
			translate: 6px 6px;
		}
	}

	/* Busy keeps the look of the pop button; only a size the browser cannot make looks off
	   (docs/design-system/components/Button). */
	.pop[aria-disabled='true'] {
		cursor: default;
	}

	.download[data-off] {
		background: var(--color-surface-sunken);
		color: var(--color-text-muted);
		border-color: var(--color-border-control);
		box-shadow: none;
	}

	/* In the 380 px desktop panel the two labels do not fit in two equal halves in English. Each
	   button starts from its own content and the room left is shared equally, so both labels stay
	   whole and the space between label and edge is the same in both buttons. */
	@media (min-width: 1024px) {
		.pop {
			flex: 1 1 auto;
		}
	}

	/* Short desktop screens: a tighter bar, with the same room for the shadow (AccordionRow). */
	@media (min-width: 1024px) and (max-height: 879px) {
		.bar {
			padding: var(--space-3) calc(var(--space-4) + var(--space-1)) var(--space-4) var(--space-4);
		}
	}

	/* The sheet layout has no keyboard hint; touch screens have no R key. */
	@media (max-width: 1023px) {
		.key {
			display: none;
		}
	}

	/* Too narrow for both labels: Shuffle keeps only its icon, and its name for screen readers. */
	@container (max-width: 329px) {
		.shuffle {
			flex: none;
			inline-size: 52px;
		}

		.shuffle .label {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		.shuffle .key {
			display: none;
		}

		/* Download keeps one line at the normal text size; only large text wraps it, so it never
		   runs off the screen (NFR Aksesibilitas). */
		.download {
			block-size: auto;
			min-block-size: 52px;
			padding: var(--space-2);
			white-space: normal;
			text-align: center;
		}
	}

	@media (forced-colors: active) {
		.download[data-off] {
			color: GrayText;
			border-color: GrayText;
		}
	}
</style>
