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
		/** Gets the light image as a `data:` URI after each render, for the Pattern summary card. */
		onrender?: (light: string) => void;
	}

	let { design, pattern, t, onrender }: Props = $props();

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
		onrender?.(sources.light);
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

<section class="preview" aria-label={t('create.preview.label')} aria-busy={sources === null}>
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
						<figcaption class="type-label">
							{t(variant === 'light' ? 'create.preview.light' : 'create.preview.dark')}
						</figcaption>
					</figure>
				{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	/* Takes the height the page leaves it; the page has no scroll of its own (PRD 8.1). */
	.preview {
		flex: 1 1 0;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
	}

	.stage {
		--gap: var(--space-7);
		/* The 2 px between a wallpaper and its line takes the colour behind the frame. */
		--frame-gap-color: var(--color-surface-sunken);
		container-type: size;
		box-sizing: border-box;
		flex: 1 1 0;
		min-block-size: 0;
		/* 28 px on the artboard (plan, answer 7). */
		padding: calc(var(--space-5) + var(--space-1));
		display: grid;
		place-items: center;
		/* With large text on a short phone the stage can end up with no height; nothing spills. */
		overflow: clip;
		border: 1px solid var(--color-border-strong);
		background: var(--color-surface-sunken);
	}

	/* Below 1024 px the preview sits on the page itself, between the navbar and the cards. */
	@media (max-width: 1023px) {
		/* Takes the minimum of its stage, so the page grows instead. */
		.preview {
			min-block-size: auto;
		}

		/* Never less than the room for side-by-side images 72 px high (--space-8), which is the
		   arrangement a stage this low gets. With the link notice and an open sheet on a short phone
		   the page grows and scrolls instead, as it does with large text. The properties come from
		   stageProperties(); until they are set the minimum is invalid and the stage starts at 0. */
		.stage {
			--frame-gap-color: var(--color-bg);
			min-block-size: calc(
				2 * var(--space-2) + var(--space-8) + var(--caption-side) + var(--shadow) + var(--frame)
			);
			padding: var(--space-2) calc(var(--space-4) + var(--space-1));
			border: 0;
			background: transparent;
		}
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

	/* The rows are 32 px apart; the stacked caption room in layout.ts already holds that space. */
	.stage[data-arrangement='stacked'] .tiles {
		flex-direction: column;
		align-items: center;
		gap: var(--space-6);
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
		box-shadow: var(--shadow-pop);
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
	}

	@media (forced-colors: active) {
		.frame {
			forced-color-adjust: none;
			border-color: CanvasText;
		}
	}
</style>
