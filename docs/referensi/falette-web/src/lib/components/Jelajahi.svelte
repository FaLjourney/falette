<script lang="ts">
	import { onMount } from 'svelte';
	import { galleryCatalog } from '#lib/generator/index.ts';
	import WallpaperSvg from './WallpaperSvg.svelte';

	// 12 kartu bervariasi lintas keluarga pola.
	const cards = galleryCatalog(48)
		.filter((_, i) => i % 4 === 0)
		.slice(0, 12);
	let progress = $state(0);
	let sectionEl: HTMLElement;

	onMount(() => {
		if (window.matchMedia('(max-width: 760px)').matches) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let raf = 0;
		const onScroll = () => {
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => {
				const r = sectionEl.getBoundingClientRect();
				const total = sectionEl.offsetHeight - window.innerHeight;
				progress = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
			});
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		return () => {
			window.removeEventListener('scroll', onScroll);
			cancelAnimationFrame(raf);
		};
	});
</script>

<section id="jelajahi" class="jelajahi" bind:this={sectionEl}>
	<div class="sticky">
		<div class="wrap head">
			<p class="eyebrow">Jelajahi</p>
			<h2>Pola pilihan</h2>
			<p class="copy-desktop">Terus gulir ke bawah, strip polanya bergerak menyamping.</p>
			<p class="copy-mobile">Geser ke samping, jelajahi pola pilihan</p>
		</div>
		<div class="strip" style="transform: translateX(calc({-progress} * (100% - 100vw + 4rem)))">
			{#each cards as card (card.seed)}
				<figure>
					<div class="img">
						<WallpaperSvg
							seed={card.seed}
							pattern={card.pattern}
							paletteId={card.palette.id}
							mode={card.mode}
							width={360}
							height={480}
							label={`${card.patternName} · ${card.palette.name}`}
						/>
					</div>
					<figcaption>{card.patternName} · {card.palette.name}</figcaption>
				</figure>
			{/each}
		</div>
	</div>
</section>

<style>
	.jelajahi {
		height: 210vh;
		padding: 0;
	}
	.sticky {
		position: sticky;
		top: 0;
		min-height: 100vh;
		display: grid;
		align-content: center;
		gap: 2rem;
		overflow: hidden;
		padding: 6rem 0 3rem;
	}
	.head p {
		color: var(--muted);
		margin: 0;
	}
	.copy-mobile {
		display: none;
	}
	.strip {
		display: flex;
		gap: 1.2rem;
		padding-inline: max(1.25rem, calc((100vw - 1180px) / 2));
		width: max-content;
		will-change: transform;
	}
	figure {
		margin: 0;
		width: 240px;
		flex: none;
	}
	.img {
		aspect-ratio: 3 / 4;
		border-radius: 18px;
		overflow: hidden;
		border: 3px solid var(--ink);
		box-shadow: 7px 7px 0 rgba(27, 20, 48, 0.9);
		background: #fff;
	}
	figcaption {
		margin-top: 0.7rem;
		font-weight: 800;
	}
	@media (max-width: 760px) {
		.jelajahi {
			height: auto;
		}
		.sticky {
			position: static;
			min-height: 0;
			padding: 4rem 0;
		}
		.copy-desktop {
			display: none;
		}
		.copy-mobile {
			display: block;
		}
		.strip {
			transform: none !important;
			width: auto;
			overflow-x: auto;
			padding-bottom: 1rem;
			scroll-snap-type: x mandatory;
		}
		figure {
			scroll-snap-align: start;
			width: 200px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.jelajahi {
			height: auto;
		}
		.sticky {
			position: static;
			min-height: 0;
		}
		.strip {
			transform: none !important;
			width: auto;
			overflow-x: auto;
		}
	}
</style>
