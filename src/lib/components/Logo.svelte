<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Language } from '../../params/lang';

	interface Props {
		lang: Language;
		/** Name of the link and the visible wordmark (NAV-01). */
		label: string;
	}

	let { lang, label }: Props = $props();
</script>

<!-- The mark is 28 px: a tile in the text colour holding an F made of three bars and a coral dot. -->
<a class="logo" href={resolve(`${lang}/`)} aria-label={label}>
	<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
		<rect class="tile" width="28" height="28" />
		<rect class="letter" x="6" y="6" width="5" height="16" />
		<rect class="letter" x="11" y="6" width="9" height="4" />
		<rect class="letter" x="11" y="12" width="6" height="4" />
		<rect class="dot" x="18" y="17" width="5" height="5" />
	</svg>
	<span class="name type-display-s">{label}<span class="period"></span></span>
</a>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		color: var(--color-text);
		text-decoration: none;
	}

	svg {
		flex: none;
	}

	.tile {
		fill: currentColor;
	}

	.letter {
		fill: var(--color-bg);
	}

	.dot {
		fill: var(--color-coral);
	}

	.name {
		font-weight: 900;
		letter-spacing: -0.02em;
	}

	.period {
		display: inline-block;
		width: 0.2em;
		height: 0.2em;
		margin-left: 0.06em;
		background: var(--color-coral);
	}

	/* Under 360 px only the mark stays, in a 44 px target (NAV-05). */
	@media (max-width: 359px) {
		.logo {
			min-width: 44px;
			justify-content: center;
		}

		.name {
			display: none;
		}
	}

	/* In forced colours the tile follows the page text, not the link colour, and the F the page background. */
	@media (forced-colors: active) {
		.tile {
			fill: CanvasText;
		}

		.letter {
			fill: Canvas;
		}

		.period {
			forced-color-adjust: none;
		}
	}
</style>
