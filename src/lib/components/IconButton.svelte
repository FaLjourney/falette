<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		/** The icon; the button needs an `aria-label`, since it has no text. */
		children: Snippet;
	}

	let { children, ...rest }: Props = $props();
</script>

<button type="button" {...rest}>{@render children()}</button>

<style>
	button {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 2px solid var(--color-border-strong);
		background: transparent;
		color: var(--color-text);
		cursor: pointer;
		transition: background-color 150ms ease-out;
	}

	@media (hover: hover) {
		button:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		button:active {
			translate: 2px 2px;
		}
	}

	/* Forced colours drop the fill, so a pressed button is marked by an outline inside its edge. The focus
	   ring sits outside the edge (the offset the bar gives it), so the two stay apart. */
	@media (forced-colors: active) {
		button[aria-pressed='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		button[aria-pressed='true']:focus-visible {
			outline-offset: var(--focus-offset, 2px);
		}
	}
</style>
