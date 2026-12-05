<script lang="ts">
	import type { Translate } from '#lib/i18n/index.ts';
	import { CURATED_PALETTES, type PaletteId } from '#lib/palettes/curated.ts';
	import { curatedPaletteId } from './summary';

	interface Props {
		t: Translate;
		palette: readonly string[];
		onselect: (id: PaletteId) => void;
	}

	let { t, palette, onselect }: Props = $props();

	let group = $state<HTMLElement>();

	// A card is checked only when the palette matches it exactly; an edited palette checks none.
	const checked = $derived(curatedPaletteId(palette));
	// One Tab stop for the group: the checked card, or the first card when none is checked.
	const tabStop = $derived(checked ?? CURATED_PALETTES[0].id);

	// Radio pattern (Choice note): arrows, Home, and End move focus and select at once. The cards sit
	// in a 4-column grid, but the arrows step through them in reading order like the APG radio group
	// (Right/Down next, Left/Up previous, wrapping at the ends), so every key reaches every card the
	// same way whatever the column count.
	function onKeydown(event: KeyboardEvent) {
		const cards = Array.from(group?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
		const index = cards.indexOf(event.target as HTMLElement);
		if (index < 0) return;
		let next: number;
		if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % cards.length;
		else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
			next = (index - 1 + cards.length) % cards.length;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = cards.length - 1;
		else return;
		event.preventDefault();
		cards[next].focus();
		onselect(CURATED_PALETTES[next].id);
	}
</script>

<div
	class="list"
	role="radiogroup"
	aria-label={t('create.section.color')}
	tabindex="-1"
	bind:this={group}
	onkeydown={onKeydown}
>
	{#each CURATED_PALETTES as item (item.id)}
		<button
			type="button"
			class="card"
			role="radio"
			aria-checked={item.id === checked}
			tabindex={item.id === tabStop ? 0 : -1}
			onclick={() => onselect(item.id)}
		>
			<!-- Drawn with fill attributes: a style attribute would break the CSP (T2). Equal parts per
			     color, so a one-color palette is one field. -->
			<svg
				class="strip"
				viewBox="0 0 {item.colors.length} 1"
				preserveAspectRatio="none"
				aria-hidden="true"
				focusable="false"
			>
				{#each item.colors as color, i (i)}
					<rect x={i} y="0" width="1" height="1" fill="#{color}" />
				{/each}
			</svg>
			<span class="name">{t(`palettes.${item.id}`)}</span>
		</button>
	{/each}
</div>

<style>
	.list {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-2);
	}

	/* The group itself is focusable only from script; it never shows a ring of its own. */
	.list:focus {
		outline: none;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) * 1.5);
		min-width: 0;
		padding: var(--space-2);
		border: 2px solid var(--color-border-strong);
		background: var(--color-surface);
		color: var(--color-text);
		font-family: inherit;
		text-align: left;
		cursor: pointer;
		translate: 0px;
		transition: background-color 150ms ease-out;
	}

	/* Thin at rest, thick when chosen (Choice): a 2 px border plus a 2 px inner ring reads as 4 px. */
	.card[aria-checked='true'] {
		background: var(--color-selected);
		box-shadow: inset 0 0 0 2px var(--color-border-strong);
	}

	.strip {
		display: block;
		width: 100%;
		height: 28px;
		forced-color-adjust: none;
	}

	/* Centered under the strip, like the board and the pattern tiles (FaL, session 6 report). */
	.name {
		min-width: 0;
		overflow: hidden;
		text-align: center;
		font-size: 0.8125rem;
		line-height: 1.2;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (hover: hover) {
		.card[aria-checked='false']:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.card:active {
			translate: 2px 2px;
		}
	}

	/* Forced colours drop the fill and the inner ring, so the checked card gets an outline inside its
	   edge; the focus ring moves outside the edge so the two stay apart. The strip keeps its colors
	   and gets a system-colored edge. */
	@media (forced-colors: active) {
		.card[aria-checked='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		.card[aria-checked='true']:focus-visible {
			outline-offset: 0;
		}

		.strip {
			outline: 1px solid CanvasText;
		}
	}
</style>
