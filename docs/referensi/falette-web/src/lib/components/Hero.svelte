<script lang="ts">
	import { onMount } from 'svelte';
	import WallpaperSvg from './WallpaperSvg.svelte';

	let offset = $state(0);

	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let raf = 0;
		const onScroll = () => {
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => (offset = window.scrollY));
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			cancelAnimationFrame(raf);
		};
	});
</script>

<section class="hero" id="atas">
	<div class="deco d1" aria-hidden="true" style="transform: translateY({offset * 0.12}px)"></div>
	<div class="deco d2" aria-hidden="true" style="transform: translateY({offset * -0.08}px)"></div>
	<div class="wrap">
		<p class="eyebrow">Generator wallpaper algoritmik · Gratis · Tanpa akun</p>
		<h1>
			Wallpaper
			<span class="live-chip" aria-hidden="true">
				<WallpaperSvg
					seed="hero"
					pattern="arcs"
					paletteId="prd"
					mode="terang"
					width={160}
					height={110}
				/>
			</span>
			minimalis, dibuat dari seed.
		</h1>
		<p class="lead">
			Pilih pola, acak palet, simpan seed-nya — wallpaper yang sama selalu bisa dibuat lagi,
			sepenuhnya di browser.
		</p>
		<div class="actions">
			<a class="btn btn-primary" href="#studio">Coba studionya ↓</a>
			<a class="btn btn-ghost" href="https://falette.vercel.app/create/">Mulai Create →</a>
		</div>
	</div>
</section>

<style>
	.hero {
		position: relative;
		padding-top: 9.5rem;
		text-align: center;
		overflow: hidden;
	}
	h1 {
		font-size: clamp(2.1rem, 6.5vw, 4.4rem);
		font-weight: 900;
		max-width: 15ch;
		margin-inline: auto;
	}
	.live-chip {
		display: inline-block;
		width: 1.9em;
		height: 0.82em;
		vertical-align: -0.08em;
		border-radius: 999px;
		overflow: hidden;
		border: 3px solid var(--ink);
	}
	.lead {
		max-width: 56ch;
		margin: 1.2rem auto 1.8rem;
		color: var(--muted);
		font-size: 1.12rem;
	}
	.actions {
		display: flex;
		gap: 0.8rem;
		justify-content: center;
		flex-wrap: wrap;
	}
	.deco {
		position: absolute;
		border-radius: 50%;
		pointer-events: none;
	}
	.d1 {
		width: 240px;
		height: 240px;
		background: var(--yellow);
		opacity: 0.55;
		top: 90px;
		left: -80px;
	}
	.d2 {
		width: 180px;
		height: 180px;
		background: var(--cyan);
		opacity: 0.5;
		top: 220px;
		right: -60px;
	}
	@media (max-width: 640px) {
		.deco {
			display: none;
		}
		.hero {
			padding-top: 8rem;
		}
	}
</style>
