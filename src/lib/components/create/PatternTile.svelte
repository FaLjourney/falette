<script lang="ts">
	import { radioKeydown } from './radio-group';
	import { THUMBNAIL_SIZE, type TileAspect } from './thumbnails';

	interface Props {
		name: string;
		selected: boolean;
		aspect: TileAspect;
		/** The picture as a `data:` URI, or `null` until its first render. */
		src: string | null;
		onselect: () => void;
	}

	let { name, selected, aspect, src, onselect }: Props = $props();
</script>

<!-- One pattern to pick (docs/design-system/components/PatternTile): its picture and its name. -->
<button
	type="button"
	role="radio"
	class="tile"
	aria-checked={selected}
	tabindex={selected ? 0 : -1}
	data-aspect={aspect}
	onclick={onselect}
	onkeydown={radioKeydown}
>
	<span class="picture">
		{#if src !== null}
			<img {src} alt="" width={THUMBNAIL_SIZE.width} height={THUMBNAIL_SIZE.height} />
		{/if}
	</span>
	<span class="name type-control">{name}</span>
</button>

<style>
	.tile {
		box-sizing: border-box;
		min-inline-size: 0;
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) * 1.5);
		padding: var(--space-2);
		border: 2px solid var(--color-border-strong);
		border-radius: var(--radius-none);
		background: var(--color-surface);
		color: var(--color-text);
		font-family: inherit;
		text-align: start;
		cursor: pointer;
	}

	/* A 4 px edge: 2 px more border, 2 px less padding, so the picture does not move. */
	.tile[aria-checked='true'] {
		padding: calc(var(--space-2) - var(--space-1) / 2);
		border-width: 4px;
		background: var(--color-selected);
	}

	@media (hover: hover) {
		.tile[aria-checked='false']:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.tile:active {
			translate: 2px 2px;
		}
	}

	.picture {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		background: var(--color-surface-sunken);
		/* The colors of the picture are its content (PatternTile). */
		forced-color-adjust: none;
	}

	.tile[data-aspect='2:1'] .picture {
		aspect-ratio: 2 / 1;
	}

	.tile[data-aspect='1:1'] .picture {
		aspect-ratio: 1 / 1;
	}

	.tile[data-aspect='16:10'] .picture {
		aspect-ratio: 16 / 10;
	}

	/* The bottom of the portrait picture, where the patterns have their shapes (THUMBNAIL_SIZE). */
	img {
		position: absolute;
		inset: 0;
		display: block;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
		object-position: bottom;
	}

	.name {
		overflow: hidden;
		text-align: center;
		font-size: 0.8125rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@media (forced-colors: active) {
		.picture {
			border: 1px solid CanvasText;
		}

		.tile[aria-checked='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		.tile[aria-checked='true']:focus-visible {
			outline-offset: 2px;
		}
	}
</style>
