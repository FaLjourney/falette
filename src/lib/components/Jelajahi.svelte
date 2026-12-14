<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import { SHOWCASE } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { app, loadVariation, t } from '#lib/state.svelte.ts';

	let wrap: HTMLElement | undefined = $state();
	let sticky: HTMLElement | undefined = $state();
	let track: HTMLElement | undefined = $state();
	let progress = $state(0);
	let native = $state(false);
	let shift = $state(0);

	const paletteName = (id: string) =>
		(PALETTES.find((p) => p.id === id) ?? PALETTES[0]).name[app.lang];

	function measure() {
		if (!wrap || !track || !sticky) return;
		const touchOrNarrow = window.innerWidth <= 900 || window.matchMedia('(hover: none)').matches;
		if (touchOrNarrow) {
			if (!native) native = true;
			return;
		}
		// Pengaman: bila sticky terbukti tidak menempel, lepas pin ke geser-native.
		const wrapRect = wrap.getBoundingClientRect();
		const stickyRect = sticky.getBoundingClientRect();
		if (wrapRect.top < -40 && stickyRect.top < -40) {
			native = true;
			return;
		}
		const total = wrap.offsetHeight - window.innerHeight;
		const done = Math.min(Math.max(-wrapRect.top, 0), Math.max(total, 1));
		progress = total > 0 ? done / total : 0;
		const maxShift = Math.max(track.scrollWidth - sticky.clientWidth + 48, 0);
		shift = progress * maxShift;
	}

	function onNativeScroll() {
		if (!track) return;
		const max = track.scrollWidth - track.clientWidth;
		progress = max > 0 ? track.scrollLeft / max : 0;
	}

	function step(dir: 1 | -1) {
		if (native && track) track.scrollBy({ left: dir * 320, behavior: 'smooth' });
		else window.scrollBy({ top: dir * window.innerHeight * 0.6, behavior: 'smooth' });
	}

	$effect(() => {
		measure();
		const onScroll = () => measure();
		const onResize = () => measure();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onResize);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onResize);
		};
	});
</script>

<div class="jelajahi" class:native bind:this={wrap}>
	<div class="sticky" bind:this={sticky}>
		<div class="wrap head">
			<div>
				<p class="eyebrow">{t().explore.eyebrow}</p>
				<h2>{native ? t().explore.titleTouch : t().explore.titleDesktop}</h2>
			</div>
			<div class="arrows">
				<button aria-label={t().explore.prev} disabled={progress <= 0.001} onclick={() => step(-1)}>
					←
				</button>
				<button aria-label={t().explore.next} disabled={progress >= 0.999} onclick={() => step(1)}>
					→
				</button>
			</div>
		</div>
		<div
			class="track"
			bind:this={track}
			onscroll={onNativeScroll}
			style={native ? '' : `transform: translateX(${-shift}px)`}
		>
			{#each SHOWCASE as v, i (v.index)}
				<button
					class="card"
					onclick={() => loadVariation(v)}
					aria-label="{t().explore.use}: {v.pattern} · {paletteName(v.paletteId)}"
				>
					<span class="art">
						<Wallpaper
							design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
							variant={v.variant}
							width={540}
							height={960}
						/>
					</span>
					<span class="meta">
						{t().explore.pick}
						{String(i + 1).padStart(2, '0')} · {v.pattern} · {paletteName(v.paletteId)}
					</span>
				</button>
			{/each}
		</div>
		<div class="wrap">
			<div
				class="progress"
				role="progressbar"
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(progress * 100)}
				aria-label={t().explore.eyebrow}
			>
				<span style="width:{progress * 100}%"></span>
			</div>
		</div>
	</div>
</div>

<style>
	.jelajahi {
		height: 260vh;
		position: relative;
	}
	.sticky {
		position: sticky;
		top: 0;
		min-height: 100vh;
		display: grid;
		align-content: center;
		gap: 1.5rem;
		padding-block: 5rem 2rem;
		overflow: hidden;
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 1rem;
	}
	.head h2 {
		max-width: 22ch;
	}
	.arrows {
		display: flex;
		gap: 0.5rem;
	}
	.arrows button {
		width: var(--touch-min);
		height: var(--touch-min);
		border-radius: var(--radius-pill);
		border: var(--border-width) solid var(--color-border-strong);
		background: var(--color-surface);
		color: inherit;
		font-size: 1.1rem;
	}
	.arrows button:disabled {
		opacity: 0.4;
	}
	.track {
		display: flex;
		gap: 1.25rem;
		padding-inline: max(1.25rem, calc((100vw - var(--container)) / 2));
		will-change: transform;
	}
	.card {
		flex: none;
		width: 240px;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		text-align: left;
		display: grid;
		gap: 0.6rem;
	}
	.art {
		display: block;
		aspect-ratio: 9 / 16;
		border: var(--border-width) solid var(--color-border-strong);
		border-radius: var(--radius-xl);
		overflow: hidden;
	}
	.meta {
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--color-text-muted);
		text-transform: capitalize;
	}
	.progress {
		height: 6px;
		border-radius: var(--radius-pill);
		background: var(--color-border);
		overflow: hidden;
	}
	.progress span {
		display: block;
		height: 100%;
		background: var(--color-primary);
		border-radius: inherit;
	}
	/* Mode geser-native: ponsel, sentuh, atau sticky yang gagal menempel. */
	.jelajahi.native {
		height: auto;
	}
	.native .sticky {
		position: static;
		min-height: 0;
	}
	.native .track {
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		padding-bottom: 0.75rem;
		-webkit-overflow-scrolling: touch;
	}
	.native .card {
		scroll-snap-align: start;
		width: 200px;
	}
</style>
