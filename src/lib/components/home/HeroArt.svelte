<script lang="ts">
	import { svgDataUri } from '../create/variants';
	import DeviceFrame from './DeviceFrame.svelte';
	import { heroWallpaper, VARIANTS } from './art';

	interface Props {
		label: string;
	}

	let { label }: Props = $props();

	// Both variants are in the prerendered HTML and CSS shows the one of the website theme, so the
	// first frame does not wait for JavaScript and does not flash (NFR Performa, HOME-04).
	const wallpapers = VARIANTS.map((variant) => ({
		variant,
		src: svgDataUri(heroWallpaper(variant))
	}));
</script>

<!--
	Seven ornaments and the device on one 3D stage, resting in its tilt (FaL's answer 4). Sizes and
	positions are in cqw of the 480:600 picture area, so the whole arrangement shrinks with it.
-->
<div class="art">
	<div class="perspective">
		<div class="stage" role="img" aria-label={label}>
			<svg class="orn o1" viewBox="0 0 368 368" aria-hidden="true">
				<circle class="fill honey" cx="184" cy="184" r="180" />
			</svg>
			<svg class="orn o2" viewBox="0 0 200 180" aria-hidden="true">
				<path class="fill coral" d="M100 6 196 174H4Z" />
			</svg>
			<DeviceFrame class="device">
				{#each wallpapers as { variant, src } (variant)}
					<img class="wallpaper {variant}" {src} alt="" />
				{/each}
			</DeviceFrame>
			<svg class="orn o4" viewBox="0 0 260 60" aria-hidden="true">
				<path class="line blue" d="M4 52 46 8 88 52 130 8 172 52 214 8 256 52" />
			</svg>
			<svg class="orn o5" viewBox="0 0 220 56" aria-hidden="true">
				<path class="line pink" d="M6 28C28 -4 50 -4 72 28S116 60 138 28 182 -4 214 28" />
			</svg>
			<svg class="orn o6" viewBox="0 0 104 104" aria-hidden="true">
				<circle class="fill grape" cx="52" cy="52" r="48" />
			</svg>
			<svg class="orn o7" viewBox="0 0 88 80" aria-hidden="true">
				<path class="fill mint" d="M44 4 84 76H4Z" />
			</svg>
		</div>
	</div>
</div>

<style>
	.art {
		position: relative;
		aspect-ratio: 480 / 600;
		container-type: inline-size;
	}

	.perspective {
		position: absolute;
		inset: 0;
		perspective: 292cqw;
	}

	.stage {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		transform-origin: 50% 55%;
		transform: rotateX(10deg) rotateY(-16deg);
	}

	/* Each shape: a fixed depth (translate) and its own turn (rotate), as in the design. */
	.orn {
		position: absolute;
		height: auto;
		overflow: visible;
	}

	.o1 {
		left: 20cqw;
		top: 31.25cqw;
		width: 76.67cqw;
	}

	.o2 {
		left: -5cqw;
		top: 68.75cqw;
		width: 41.67cqw;
		translate: 0 0 16cqw;
		rotate: -8deg;
	}

	.o4 {
		left: 49.2cqw;
		top: 3.3cqw;
		width: 54.2cqw;
		translate: 0 0 22.7cqw;
		rotate: 6deg;
	}

	.o5 {
		left: 2.1cqw;
		top: 112.5cqw;
		width: 45.8cqw;
		translate: 0 0 5.3cqw;
		rotate: -4deg;
	}

	.o6 {
		left: 80.8cqw;
		top: 24.6cqw;
		width: 21.7cqw;
		translate: 0 0 28cqw;
	}

	.o7 {
		left: 81.7cqw;
		top: 94.2cqw;
		width: 18.3cqw;
		translate: 0 0 20cqw;
		rotate: 12deg;
	}

	.fill {
		stroke: var(--color-border-strong);
		stroke-width: 4px;
		stroke-linejoin: miter;
		vector-effect: non-scaling-stroke;
	}

	.line {
		fill: none;
		stroke-width: 14px;
		stroke-linejoin: miter;
		stroke-linecap: square;
	}

	.honey {
		fill: var(--color-honey);
	}

	.coral {
		fill: var(--color-coral);
	}

	.grape {
		fill: var(--color-grape);
	}

	.mint {
		fill: var(--color-mint);
	}

	.blue {
		stroke: var(--color-blue);
	}

	.pink {
		stroke: var(--color-pink);
	}

	/* The frame takes the width of the wallpaper, whose SVG carries the screen ratio. */
	.stage :global(.device) {
		position: absolute;
		left: 55.2cqw;
		top: 61.5cqw;
		height: 97.9cqw;
		translate: -50% -50% 10.7cqw;
		rotate: 3deg;
	}

	.wallpaper {
		display: block;
		height: 100%;
		width: auto;
	}

	.dark,
	:global([data-theme='dark']) .light {
		display: none;
	}

	:global([data-theme='dark']) .dark {
		display: block;
	}

	@media (forced-colors: active) {
		.art {
			forced-color-adjust: none;
		}
	}
</style>
