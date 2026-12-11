<script lang="ts">
	import { onMount } from 'svelte';
	import WallpaperSvg from './WallpaperSvg.svelte';

	let pos = $state(50);
	let interacting = $state(false);
	let offset = $state(0);

	onMount(() => {
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let raf = 0;
		let start = performance.now();
		const tick = (t: number) => {
			if (!reduced && !interacting) pos = 50 + Math.sin((t - start) / 2600) * 32;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		const onScroll = () => (offset = window.scrollY);
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
		};
	});
</script>

<section id="preview" class="reveal">
	<div class="wrap grid">
		<div>
			<p class="eyebrow">Preview</p>
			<h2>Terang dan gelap, dari seed yang sama</h2>
			<p class="muted">
				Satu desain, dua suasana. Geser slidernya untuk membandingkan — atau biarkan ia bergerak
				sendiri.
			</p>
		</div>
		<div
			class="frame"
			style="transform: translateY({Math.max(-30, Math.min(30, (offset - 1400) * -0.03))}px)"
		>
			<WallpaperSvg
				seed="preview-falette"
				pattern="hills"
				paletteId="senja"
				mode="terang"
				width={700}
				height={520}
				label="Preview wallpaper terang"
			/>
			<div class="top" style="clip-path: inset(0 0 0 {pos}%)">
				<WallpaperSvg
					seed="preview-falette"
					pattern="hills"
					paletteId="senja"
					mode="gelap"
					width={700}
					height={520}
					label="Preview wallpaper gelap"
				/>
			</div>
			<span class="tag left">TERANG</span>
			<span class="tag right">GELAP</span>
			<label class="range">
				<span class="sr">Geser perbandingan Preview Terang dan Gelap</span>
				<input
					type="range"
					min="0"
					max="100"
					bind:value={pos}
					aria-label="Geser perbandingan Preview Terang dan Gelap"
					onpointerdown={() => (interacting = true)}
					onpointerup={() => (interacting = false)}
					onfocus={() => (interacting = true)}
					onblur={() => (interacting = false)}
				/>
			</label>
		</div>
	</div>
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: 1fr 1.3fr;
		gap: 2.5rem;
		align-items: center;
	}
	.muted {
		color: var(--muted);
	}
	.frame {
		position: relative;
		aspect-ratio: 7 / 5;
		border-radius: 24px;
		overflow: hidden;
		border: 3px solid var(--ink);
		box-shadow: 10px 10px 0 rgba(27, 20, 48, 0.9);
		background: #fff;
	}
	.top {
		position: absolute;
		inset: 0;
	}
	.tag {
		position: absolute;
		bottom: 3.4rem;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.9);
		color: var(--ink);
	}
	.left {
		left: 1rem;
	}
	.right {
		right: 1rem;
		background: rgba(18, 14, 34, 0.85);
		color: #fff;
	}
	.range {
		position: absolute;
		left: 1rem;
		right: 1rem;
		bottom: 0.4rem;
	}
	.range input {
		width: 100%;
		min-height: 44px;
		accent-color: var(--purple);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	@media (max-width: 820px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
