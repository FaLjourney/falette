<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Translate } from '#lib/i18n/index.ts';
	import type { Language } from '../../../params/lang';
	import { navbar } from '../navbar.svelte';
	import HeroArt from './HeroArt.svelte';
	import { homeColors, VARIANTS } from './art';

	interface Props {
		lang: Language;
		t: Translate;
	}

	let { lang, t }: Props = $props();

	// Rings of the Arcs corner, outermost first: radii 100%, 78%, 56%, and 34% of the outer one, in the
	// colors of the hero wallpaper for each theme.
	const RADII = [118, 92, 66, 40];
	const corners = VARIANTS.map((variant) => ({ variant, colors: homeColors(variant).colors }));

	let actions: HTMLElement;

	// The navbar shows its Create button only while this row is not fully in view between the bar and
	// the bottom of the screen, so the first screen has exactly one Create (NAV-14). Without
	// JavaScript the navbar button stays visible.
	$effect(() => {
		const barHeight = parseFloat(getComputedStyle(actions).getPropertyValue('--navbar-height'));
		const observer = new IntersectionObserver(
			([entry]) => {
				navbar.createHidden = entry.isIntersecting && entry.intersectionRatio >= 1;
			},
			{ rootMargin: `-${barHeight}px 0px 0px 0px`, threshold: [0, 1] }
		);
		observer.observe(actions);
		return () => {
			observer.disconnect();
			navbar.createHidden = false;
		};
	});
</script>

<section class="hero">
	<div class="corners">
		{#each corners as { variant, colors } (variant)}
			<svg class="corner {variant}" viewBox="0 0 236 236" aria-hidden="true">
				{#each RADII as r, i (r)}
					<circle cx="118" cy="118" {r} fill={colors[i]} />
				{/each}
			</svg>
		{/each}
	</div>
	<div class="row">
		<div class="copy">
			<h1>{t('home.heading')}</h1>
			<p class="subtitle">{t('home.hero.subtitle')}</p>
			<div class="actions" bind:this={actions}>
				<a class="pop primary type-label" href={resolve(`${lang}/create/`)}>
					<span class="cap">{t('home.hero.create')}</span>
				</a>
				<a class="pop secondary type-label" href="#preview">
					<span class="cap">{t('home.hero.preview')}</span>
				</a>
			</div>
		</div>
		<div class="picture">
			<HeroArt label={t('home.hero.art')} />
		</div>
	</div>
</section>

<style>
	/* Navbar and hero fill exactly one screen (HOME-03, HOME-15). */
	.hero {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: calc(100svh - var(--navbar-height));
		overflow: clip;
		/* The hero is one screen tall and centres its content, so a shorter headline in the other
		   language moves its insides but not the sections below. The browser keeps the scroll position
		   on a section below instead of shifting it to follow the hero's insides. */
		overflow-anchor: none;
		background: var(--color-paper);
		color: var(--color-text);
	}

	/* Arcs in the top left corner: centred 64 px outside it, so only the arcs show (from 1024 px). */
	.corners {
		display: contents;
	}

	.corner {
		--arc: min(33svh, max(224px, calc(224px + (100vw - 1264px) * 0.42)));

		position: absolute;
		z-index: 0;
		top: calc(var(--arc) * -1 - 64px);
		left: calc(var(--arc) * -1 - 64px);
		display: block;
		width: calc(var(--arc) * 2);
		height: calc(var(--arc) * 2);
		pointer-events: none;
	}

	.corner.dark,
	:global([data-theme='dark']) .corner.light {
		display: none;
	}

	:global([data-theme='dark']) .corner.dark {
		display: block;
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--space-6);
		width: 100%;
		max-width: 1200px;
		margin: 0 auto;
		padding: var(--space-6);
	}

	.copy {
		position: relative;
		z-index: 2;
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-5);
		min-width: 0;
	}

	h1 {
		margin: 0;
		font-size: clamp(3rem, 6.4vw, 5.5rem);
		line-height: 0.98;
		font-weight: 900;
		letter-spacing: -0.03em;
	}

	.subtitle {
		margin: 0;
		font-size: 1.25rem;
		line-height: 1.4;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-5);
	}

	.pop {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 148px;
		height: 56px;
		padding: 0 var(--space-5);
		border: 4px solid var(--color-border-strong);
		box-shadow: var(--shadow-pop);
		font-size: 0.875rem;
		text-decoration: none;
		translate: 0px;
		transition:
			background-color 150ms ease-out,
			box-shadow 150ms ease-out,
			translate 150ms ease-out;
	}

	.primary {
		background: var(--color-coral);
		color: var(--color-on-field);
	}

	.secondary {
		background: var(--color-bg);
		color: var(--color-text);
	}

	.cap {
		text-box: trim-both cap alphabetic;
	}

	.pop:focus-visible {
		outline-offset: 8px;
	}

	.pop:active {
		box-shadow: none;
	}

	@media (hover: hover) {
		.pop:hover {
			background: var(--color-honey);
			color: var(--color-on-field);
			box-shadow: var(--shadow-pop-l);
		}

		.pop:hover:active {
			box-shadow: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.pop:active {
			translate: 6px 6px;
		}
	}

	.picture {
		position: relative;
		z-index: 1;
		flex: 0 1 480px;
		margin-right: var(--space-5);
	}

	/*
	 * Under 1024 px: one column, and the buttons go under the picture without doubling the markup. The
	 * text wrapper is display: contents and the picture and buttons are reordered, so the DOM, focus,
	 * and reading order stay heading, subtitle, buttons, picture (HOME-03).
	 */
	@media (max-width: 1023px) {
		.corners {
			display: none;
		}

		.row {
			flex-direction: column;
			align-items: stretch;
			gap: var(--space-5);
		}

		.copy {
			display: contents;
		}

		.picture {
			flex: 0 0 auto;
			align-self: center;
			order: 1;
			width: min(100%, 420px);
			margin: var(--space-3) 0 0;
		}

		.actions {
			position: relative;
			z-index: 2;
			order: 2;
			align-self: center;
			margin-top: var(--space-3);
		}
	}

	@media (max-width: 640px) {
		.row {
			gap: var(--space-5);
			padding: var(--space-5) var(--space-6);
		}

		.picture {
			width: min(100%, 240px);
		}

		/* Both buttons share the row equally and stay on one line, down to 320 px. */
		.actions {
			flex-wrap: nowrap;
			gap: var(--space-3);
			width: 100%;
			max-width: 340px;
			padding-right: var(--space-2);
		}

		.pop {
			flex: 1 1 0;
			min-width: 0;
			padding: 0 var(--space-3);
		}
	}

	/* Short screens: the picture shrinks and the spaces tighten, so the heading, the picture, and both
	   hero buttons fit on the first screen from 360 × 640 (HOME-03). */
	@media (max-width: 640px) and (max-height: 740px) {
		.row {
			gap: var(--space-4);
			padding: var(--space-4) var(--space-6);
		}

		.picture {
			width: min(100%, 170px);
			margin-top: 0;
		}

		.actions {
			margin-top: 0;
		}
	}

	@media (min-width: 641px) and (max-width: 1023px) and (max-height: 700px) {
		.picture {
			width: min(100%, 220px);
		}
	}

	@media (max-width: 379px) {
		h1 {
			font-size: 2.75rem;
		}
	}

	@media (forced-colors: active) {
		.corner {
			forced-color-adjust: none;
		}
	}
</style>
