<script lang="ts">
	import { onMount } from 'svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import type { PatternModule } from '../../engine/types';
	import { deviceSize } from '../../presets/detect';
	import type { CompleteDesign } from './complete';
	import { createFrameScheduler } from './frame-scheduler';
	import { chooseArrangement, stageProperties, type StageSize } from './layout';
	import { renderVariants, svgDataUri } from './variants';

	interface Props {
		/** Null while the pattern modules load: the stage is an empty frame of its final height. */
		design: CompleteDesign | null;
		pattern: PatternModule | null;
		t: Translate;
	}

	let { design, pattern, t }: Props = $props();

	const VARIANTS = ['light', 'dark'] as const;

	let stage: HTMLElement;
	let sources = $state.raw<Record<(typeof VARIANTS)[number], string> | null>(null);
	let measured = $state.raw<(StageSize & { gap: number }) | null>(null);

	const size = $derived(design === null ? null : deviceSize(design.device));
	const ratio = $derived(size === null ? null : size.width / size.height);
	// Always side by side, whatever `m` says, until the Compare view arrives (MODE-03).
	const arrangement = $derived(
		measured === null || ratio === null ? 'side' : chooseArrangement(measured, ratio, measured.gap)
	);

	// One render per frame, however often the design changes (ENG-07).
	const scheduler = createFrameScheduler(() => {
		if (design === null || pattern === null) return;
		const rendered = renderVariants(design, pattern);
		sources = { light: svgDataUri(rendered.light), dark: svgDataUri(rendered.dark) };
	});

	$effect(() => {
		if (design !== null && pattern !== null) scheduler.schedule();
	});

	// Set from here, not written as a style attribute: the CSP blocks those (T2).
	$effect(() => {
		if (ratio === null) return;
		for (const [name, value] of Object.entries(stageProperties(ratio))) {
			stage.style.setProperty(name, value);
		}
	});

	onMount(() => {
		const observer = new ResizeObserver(([entry]) => {
			const { width, height } = entry.contentRect;
			const gap = parseFloat(getComputedStyle(stage).getPropertyValue('--gap'));
			measured = { width, height, gap };
		});
		observer.observe(stage);
		return () => {
			observer.disconnect();
			scheduler.cancel();
		};
	});
</script>

<section aria-label={t('create.preview.label')} aria-busy={sources === null}>
	<div class="stage" bind:this={stage} data-arrangement={arrangement}>
		{#if sources !== null && size !== null && pattern !== null}
			<div class="tiles">
				{#each VARIANTS as variant (variant)}
					<figure class="tile">
						<div class="frame">
							<div class="art">
								<img
									src={sources[variant]}
									alt={t(
										variant === 'light' ? 'create.preview.altLight' : 'create.preview.altDark',
										{
											pattern: pattern.name
										}
									)}
									width={size.width}
									height={size.height}
								/>
							</div>
						</div>
						<figcaption>
							{t(variant === 'light' ? 'create.preview.light' : 'create.preview.dark')}
						</figcaption>
					</figure>
				{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	.stage {
		--gap: var(--space-7);
		/* The 2 px between a wallpaper and its line; the sunken surface token replaces it (session 4). */
		--frame-gap-color: var(--color-bg);
		container-type: size;
		box-sizing: border-box;
		/* Interim height until the page has its navbar and panel (session 4). */
		block-size: 70dvh;
		padding: var(--space-5);
		display: grid;
		place-items: center;
		background: var(--color-surface);
	}

	/*
	 * Width of one image, from docs/design-system/implementation.md; layout.ts holds the same
	 * expressions as imageWidth(). The container units resolve on the tile, whose container is the
	 * stage, because custom properties are substituted where they are used.
	 */
	.stage[data-arrangement='side'] {
		--image-width: max(
			0px,
			min(
				(100cqw - var(--gap) - var(--shadow)) / 2 - var(--frame),
				(100cqh - var(--caption-side) - var(--shadow) - var(--frame)) * var(--ratio)
			)
		);
	}

	.stage[data-arrangement='stacked'] {
		--image-width: max(
			0px,
			min(
				100cqw - var(--shadow) - var(--frame),
				(100cqh - var(--caption-stacked) - var(--shadow) - 2 * var(--frame)) / 2 * var(--ratio)
			)
		);
	}

	.tiles {
		display: flex;
		gap: var(--gap);
	}

	.stage[data-arrangement='side'] .tiles {
		flex-direction: row;
		align-items: flex-start;
	}

	.stage[data-arrangement='stacked'] .tiles {
		flex-direction: column;
		align-items: center;
	}

	.tile {
		margin: 0;
		inline-size: calc(var(--image-width) + var(--frame));
	}

	.frame {
		box-sizing: border-box;
		border: 4px solid var(--color-border-strong);
		padding: 2px;
		background: var(--frame-gap-color);
	}

	/* Becomes the container of the clock on the wallpaper (session 9). */
	.art {
		position: relative;
	}

	img {
		display: block;
		inline-size: 100%;
		block-size: auto;
	}

	figcaption {
		margin-block-start: var(--space-3);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	@media (forced-colors: active) {
		.frame {
			forced-color-adjust: none;
			border-color: CanvasText;
		}
	}
</style>
