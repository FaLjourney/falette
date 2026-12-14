<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import { SHOWCASE } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { app, loadVariation, t } from '#lib/state.svelte.ts';

	let sec: HTMLElement | undefined = $state();
	let pin: HTMLElement | undefined = $state();
	let viewport: HTMLElement | undefined = $state();
	let track: HTMLElement | undefined = $state();
	let progress = $state(0);
	let native = $state(false);
	// Native yang dipaksa (sticky gagal / reduced motion) tidak dilepas lagi;
	// native karena layar sempit dilepas bila layar melebar lagi (rotasi/resize).
	let nativeForced = false;
	let shift = $state(0);

	const paletteName = (id: string) =>
		(PALETTES.find((p) => p.id === id) ?? PALETTES[0]).name[app.lang];
	const patternName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

	function travel() {
		if (!track || !viewport) return 0;
		return Math.max(track.scrollWidth - viewport.clientWidth, 0);
	}
	function measure() {
		if (!sec || !pin || !viewport || !track) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			native = true;
			nativeForced = true;
			onNativeScroll();
			return;
		}
		const narrow = window.innerWidth <= 900;
		if (narrow) {
			native = true;
			onNativeScroll();
			return;
		}
		if (native && nativeForced) {
			onNativeScroll();
			return;
		}
		if (native) {
			// Layar melebar lagi setelah sempit: kembali ke pin desktop.
			native = false;
			viewport.scrollLeft = 0;
		}
		const secRect = sec.getBoundingClientRect();
		const pinRect = pin.getBoundingClientRect();
		if (secRect.top < -40 && pinRect.top < -40) {
			native = true;
			nativeForced = true;
			return;
		}
		const total = sec.offsetHeight - window.innerHeight;
		const done = Math.min(Math.max(-secRect.top, 0), Math.max(total, 1));
		progress = total > 0 ? done / total : 0;
		shift = progress * travel();
	}
	function onNativeScroll() {
		if (!viewport) return;
		const max = viewport.scrollWidth - viewport.clientWidth;
		progress = max > 0 ? viewport.scrollLeft / max : 0;
	}
	function step(dir: 1 | -1) {
		if (native && viewport) viewport.scrollBy({ left: dir * 320, behavior: 'smooth' });
		else window.scrollBy({ top: dir * window.innerHeight * 0.6, behavior: 'smooth' });
	}

	$effect(() => {
		measure();
		window.addEventListener('scroll', measure, { passive: true });
		window.addEventListener('resize', measure);
		return () => {
			window.removeEventListener('scroll', measure);
			window.removeEventListener('resize', measure);
		};
	});
</script>

<section
	class="hscroll-sec"
	class:hscroll-native={native}
	id="jelajahi"
	aria-label={t().explore.region}
	bind:this={sec}
	style={native ? '' : 'height:260vh'}
>
	<div class="hscroll-pin" bind:this={pin}>
		<div class="hscroll-head">
			<h2>
				<span class="hs-d">{t().explore.titleDesktopA}<br />{t().explore.titleDesktopB}</span>
				<span class="hs-m">{t().explore.titleTouchA}<br />{t().explore.titleTouchB}</span>
			</h2>
			<p class="hs-d">{t().explore.leadDesktop}</p>
			<p class="hs-m">{t().explore.leadTouch}</p>
		</div>
		<div
			class="hscroll-viewport"
			bind:this={viewport}
			role="region"
			aria-label={t().explore.region}
			onscroll={onNativeScroll}
		>
			<div
				class="hscroll-track"
				bind:this={track}
				style={native ? '' : `transform:translateX(${-shift}px)`}
			>
				{#each SHOWCASE as v, i (v.index)}
					<button
						class="hcard"
						type="button"
						onclick={() => loadVariation(v)}
						aria-label="{t().explore.use} {patternName(v.pattern)} · {paletteName(v.paletteId)}"
					>
						<span class="hthumb">
							<Wallpaper
								design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
								variant={v.variant}
								width={544}
								height={626}
								defer
							/>
						</span>
						<span class="hbody">
							<span class="hnum">{t().explore.pick} {String(i + 1).padStart(2, '0')}</span>
							<span class="htitle">{patternName(v.pattern)}</span>
							<span class="hsub">
								{paletteName(v.paletteId)} · {v.variant === 'dark'
									? t().studio.dark
									: t().studio.light}
							</span>
							<span class="hgo">
								{t().explore.use} <i class="fi fi-rr-arrow-right" aria-hidden="true"></i>
							</span>
						</span>
					</button>
				{/each}
			</div>
		</div>
		<div class="hscroll-meta">
			<span>{Math.round(progress * 100)}%</span>
			<div
				class="hscroll-bar"
				role="progressbar"
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(progress * 100)}
				aria-label={t().explore.region}
			>
				<i style="width:{progress * 100}%"></i>
			</div>
			<span>{t().explore.meta}</span>
			<div class="hscroll-nav">
				<button
					class="hscroll-btn"
					type="button"
					aria-label={t().explore.prev}
					disabled={progress <= 0.001}
					onclick={() => step(-1)}
				>
					<i class="fi fi-rr-arrow-left" aria-hidden="true"></i>
				</button>
				<button
					class="hscroll-btn"
					type="button"
					aria-label={t().explore.next}
					disabled={progress >= 0.999}
					onclick={() => step(1)}
				>
					<i class="fi fi-rr-arrow-right" aria-hidden="true"></i>
				</button>
			</div>
		</div>
	</div>
</section>
