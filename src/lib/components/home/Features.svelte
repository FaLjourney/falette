<script lang="ts">
	import type { Translate } from '#lib/i18n/index.ts';
	import { homeColors, stripColors, VARIANTS } from './art';

	interface Props {
		t: Translate;
	}

	let { t }: Props = $props();

	// The small pictures come from the product and follow the website theme like the other sample
	// wallpapers (HOME-09): one copy per theme, and CSS shows the one in use.
	const pictures = VARIANTS.map((variant) => ({
		variant,
		home: homeColors(variant),
		strip: stripColors(variant)
	}));
</script>

<section id="features" aria-labelledby="features-title">
	<h2 id="features-title">{t('home.features.title')}</h2>
	<div class="grid">
		<div class="item">
			<div class="head">
				<span class="pic" aria-hidden="true">
					<!-- A browser window holding a wallpaper. -->
					{#each pictures as { variant, home } (variant)}
						<svg class={variant} viewBox="0 0 52 36" preserveAspectRatio="none">
							<rect width="52" height="36" fill={home.background} />
							<path d="M0 21Q6.5 17 13 21T26 21T39 21T52 21V36H0Z" fill={home.colors[0]} />
							<path d="M0 27Q6.5 31 13 27T26 27T39 27T52 27V36H0Z" fill={home.colors[1]} />
							<path d="M0 32Q6.5 29 13 32T26 32T39 32T52 32V36H0Z" fill={home.colors[2]} />
							<rect class="bar" width="52" height="9" />
							<rect class="dot" x="3" y="3" width="3" height="3" />
							<rect class="dot" x="9" y="3" width="3" height="3" />
						</svg>
					{/each}
				</span>
				<h3>{t('home.features.private.title')}</h3>
			</div>
			<p>{t('home.features.private.text')}</p>
		</div>
		<div class="item">
			<div class="head">
				<span class="pic wide" aria-hidden="true">
					<!-- The four colors of one curated palette. -->
					{#each pictures as { variant, strip } (variant)}
						<svg class={variant} viewBox="0 0 4 1" preserveAspectRatio="none">
							{#each strip as color, i (i)}
								<rect x={i} width="1" height="1" fill={color} />
							{/each}
						</svg>
					{/each}
				</span>
				<h3>{t('home.features.palettes.title')}</h3>
			</div>
			<p>{t('home.features.palettes.text')}</p>
		</div>
		<div class="item">
			<div class="head">
				<span class="pic" aria-hidden="true">
					<!-- A curved shape with two square anchor points: the result is a vector. -->
					{#each pictures as { variant, home } (variant)}
						<svg class={variant} viewBox="0 0 52 36" preserveAspectRatio="none">
							<rect width="52" height="36" fill={home.background} />
							<path d="M0 22C10 12 18 30 28 20S44 14 52 20V36H0Z" fill={home.colors[2]} />
							<path class="stroke" d="M0 22C10 12 18 30 28 20S44 14 52 20" />
							<rect class="stroke anchor" x="11" y="18" width="6" height="6" />
							<rect class="stroke anchor" x="37.75" y="11" width="6" height="6" />
						</svg>
					{/each}
				</span>
				<h3>{t('home.features.export.title')}</h3>
			</div>
			<p>{t('home.features.export.text')}</p>
		</div>
	</div>
</section>

<style>
	section {
		max-width: 1200px;
		margin: 0 auto;
		padding: var(--space-9) var(--space-6);
		scroll-margin-top: var(--navbar-height);
	}

	h2 {
		margin: 0 0 var(--space-6);
		font-size: clamp(2.25rem, 4.4vw, 3.5rem);
		line-height: 1;
		font-weight: 900;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	/* Three columns on desktop, two on tablets, one on phones (HOME-10). */
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--space-6) var(--space-5);
	}

	@media (max-width: 1023px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 640px) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* Not clickable: no hover and no shadow (design system, Daftar Features). */
	.item {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		padding-top: var(--space-5);
		border-top: 4px solid var(--color-border-strong);
	}

	.head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.pic {
		display: flex;
		flex: none;
		width: 72px;
		height: 52px;
		overflow: hidden;
		border: 4px solid var(--color-border-strong);
		background: var(--color-paper);
		color: var(--color-text);
	}

	.pic.wide {
		width: 88px;
	}

	.pic svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.pic .dark,
	:global([data-theme='dark']) .pic .light {
		display: none;
	}

	:global([data-theme='dark']) .pic .dark {
		display: block;
	}

	.bar {
		fill: var(--color-border-strong);
	}

	.dot,
	.anchor {
		fill: var(--color-bg);
	}

	.stroke {
		fill: none;
		stroke: currentColor;
		stroke-width: 2px;
		vector-effect: non-scaling-stroke;
	}

	.anchor.stroke {
		fill: var(--color-bg);
	}

	h3 {
		margin: 0;
		font-size: 1.375rem;
		line-height: 1.2;
		font-weight: 700;
		text-wrap: balance;
	}

	/* More specific than the body color of Home paragraphs (main p). */
	.item p {
		margin: 0;
		color: var(--color-text-muted);
		text-wrap: pretty;
	}

	@media (forced-colors: active) {
		.pic {
			forced-color-adjust: none;
			border-color: CanvasText;
		}
	}
</style>
