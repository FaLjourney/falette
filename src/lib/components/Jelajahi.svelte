<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import Icon from './Icon.svelte';
	import { SHOWCASE, type Variation } from '#lib/catalog.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { PATTERN_LIST } from '#lib/design.ts';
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
	const patternName = (id: string) => PATTERN_LIST.find((p) => p.id === id)?.name ?? id;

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
		const narrow = window.innerWidth <= 1020;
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
	const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function step(dir: 1 | -1) {
		const behavior: ScrollBehavior = reducedMotion() ? 'instant' : 'smooth';
		if (native && viewport) viewport.scrollBy({ left: dir * 320, behavior });
		else window.scrollBy({ top: dir * window.innerHeight * 0.6, behavior });
	}
	function onViewportKey(e: KeyboardEvent) {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
		e.preventDefault();
		step(e.key === 'ArrowRight' ? 1 : -1);
	}
	// Mode pin: Tab ke kartu yang sedang ter-clip di luar viewport harus
	// menggeser halaman sampai kartu itu terlihat utuh (outline tidak
	// terpotong), bukan membiarkan fokus hilang di luar layar.
	function revealCard(e: FocusEvent) {
		if (native || !sec || !viewport) return;
		const maxShift = travel();
		if (maxShift <= 0) return;
		const card = e.currentTarget as HTMLElement;
		const gutter = parseFloat(getComputedStyle(viewport).getPropertyValue('--gutter')) || 24;
		const visualLeft = card.offsetLeft - shift;
		if (visualLeft >= gutter && visualLeft + card.offsetWidth <= viewport.clientWidth - gutter)
			return;
		const target =
			visualLeft < gutter
				? card.offsetLeft - gutter
				: card.offsetLeft + card.offsetWidth + gutter - viewport.clientWidth;
		const clamped = Math.min(Math.max(target, 0), maxShift);
		const total = sec.offsetHeight - window.innerHeight;
		const secTop = sec.getBoundingClientRect().top + window.scrollY;
		window.scrollTo({ top: secTop + (clamped / maxShift) * total, behavior: 'instant' });
	}
	// Sama seperti Galeri: loadVariation menggulir smooth tanpa cek
	// reduced-motion dan tidak memindah fokus; perbaiki di pemanggil.
	function useCard(v: Variation) {
		loadVariation(v);
		const studio = document.getElementById('studio');
		if (!studio) return;
		if (reducedMotion()) studio.scrollIntoView({ behavior: 'instant', block: 'start' });
		studio.focus({ preventScroll: true });
	}

	// Drag mouse menggeser deretan (native: scrollLeft; pin: scroll halaman
	// sebanding jarak kartu). Sentuh tetap swipe native, tapi gerakannya
	// dicatat agar klik sesudah drag tidak mengaktifkan kartu.
	let drag: { x: number; left: number; top: number; moved: boolean } | undefined;
	let suppressClick = false;
	function onPointerDown(e: PointerEvent) {
		if (!viewport || (e.pointerType === 'mouse' && e.button !== 0)) return;
		drag = { x: e.clientX, left: viewport.scrollLeft, top: window.scrollY, moved: false };
		if (e.pointerType === 'mouse') viewport.setPointerCapture(e.pointerId);
	}
	function onPointerMove(e: PointerEvent) {
		if (!drag || !viewport) return;
		const dx = e.clientX - drag.x;
		if (Math.abs(dx) > 6) {
			drag.moved = true;
			viewport.classList.add('dragging');
		}
		if (!drag.moved || e.pointerType !== 'mouse') return;
		if (native) viewport.scrollLeft = drag.left - dx;
		else if (sec && travel() > 0)
			window.scrollTo({
				top: drag.top - (dx * (sec.offsetHeight - window.innerHeight)) / travel()
			});
	}
	function onPointerEnd() {
		if (drag?.moved) {
			suppressClick = true;
			setTimeout(() => (suppressClick = false), 350);
		}
		drag = undefined;
		viewport?.classList.remove('dragging');
	}
	function onClickCapture(e: MouseEvent) {
		if (!suppressClick) return;
		suppressClick = false;
		e.preventDefault();
		e.stopPropagation();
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
		<!-- Region gulir harus bisa difokus keyboard (panah kiri/kanan
		     menggeser deretan); kartu di dalamnya tetap tabbable sendiri. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div
			class="hscroll-viewport"
			bind:this={viewport}
			role="region"
			tabindex="0"
			aria-label={t().explore.region}
			onkeydown={onViewportKey}
			onscroll={onNativeScroll}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerEnd}
			onpointercancel={onPointerEnd}
			onclickcapture={onClickCapture}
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
						onclick={() => useCard(v)}
						onfocus={revealCard}
						aria-label="{t().explore.use} {patternName(v.pattern)} · {paletteName(v.paletteId)}"
					>
						<span class="hthumb">
							<Wallpaper
								design={{ pattern: v.pattern, paletteId: v.paletteId, seed: v.seed, params: {} }}
								variant={v.variant}
								width={544}
								height={626}
								defer
								cover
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
								{t().explore.use}
								<Icon name="arrow-right" />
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
					<Icon name="arrow-left" />
				</button>
				<button
					class="hscroll-btn"
					type="button"
					aria-label={t().explore.next}
					disabled={progress >= 0.999}
					onclick={() => step(1)}
				>
					<Icon name="arrow-right" />
				</button>
			</div>
		</div>
	</div>
</section>

<style>
	/* Outline ungu global tenggelam di latar ink; kuning sama dengan
	   outline region viewport. Padding track (8/16/gutter) memberi ruang
	   outline 3px + offset 3px asal kartu terungkap penuh saat fokus. */
	.hcard:focus-visible {
		outline: 3px solid var(--yellow);
		outline-offset: 3px;
	}
	/* Mode native: gulir-fokus browser berhenti sejauh gutter dari tepi,
	   outline kartu tidak terpotong kanan/kiri. */
	.hscroll-native .hscroll-viewport {
		scroll-padding-inline: var(--gutter);
	}
</style>
