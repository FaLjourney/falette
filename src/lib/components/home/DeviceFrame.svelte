<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Placement from the parent, which owns the position and size of the frame. */
		class?: string;
		children: Snippet;
	}

	let { class: className = '', children }: Props = $props();
</script>

<!--
	Generic device frame drawn with CSS (PRV-05): rounded corners and a generic camera dot, no maker's
	logo or assets. The frame takes the width of its content, so the wallpaper sets the screen ratio.
-->
<div class="frame {className}">
	{@render children()}
	<span class="camera" aria-hidden="true"></span>
</div>

<style>
	.frame {
		position: relative;
		overflow: hidden;
		border: 4px solid var(--color-border-strong);
		border-radius: 5.8cqw;
		background: var(--color-paper);
		box-shadow: 2.1cqw 2.1cqw 0 var(--color-border-strong);
	}

	.camera {
		position: absolute;
		top: 2.6cqw;
		left: 50%;
		width: 2.6cqw;
		height: 2.6cqw;
		border-radius: var(--radius-round);
		background: var(--color-border-strong);
		translate: -50% 0;
	}

	@media (forced-colors: active) {
		.frame {
			forced-color-adjust: none;
			border-color: CanvasText;
		}

		.camera {
			background: CanvasText;
		}
	}
</style>
