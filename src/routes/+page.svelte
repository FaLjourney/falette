<script lang="ts">
	import Gallery from '#lib/components/Gallery.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Jelajahi from '#lib/components/Jelajahi.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import Studio from '#lib/components/Studio.svelte';
	import Wallpaper from '#lib/components/Wallpaper.svelte';
	import { PATTERN_LIST, createHash } from '#lib/design.ts';
	import { app, localizedPath, t } from '#lib/state.svelte.ts';

	let compare = $state(62);
	let auto = $state(false);
	let faqOpen = $state(0);
	let cmpPattern = $state('');
	const cmpIndex = $derived(
		Math.max(
			0,
			PATTERN_LIST.findIndex((p) => p.id === (cmpPattern || app.design.pattern))
		)
	);
	const cmpDesign = $derived({ ...app.design, pattern: PATTERN_LIST[cmpIndex].id, params: {} });
	function stepPattern(dir: number) {
		const n = PATTERN_LIST.length;
		cmpPattern = PATTERN_LIST[(cmpIndex + dir + n) % n].id;
	}
	let clockDate = $state('');
	let clockTime = $state('');
	const year = new Date().getFullYear();

	// JSON-LD mengikuti bahasa halaman (URL sumber kebenaran), bukan dwibahasa generik.
	const jsonLd = $derived(
		'<script type="application/ld+json">' +
			JSON.stringify({
				'@context': 'https://schema.org',
				'@type': 'WebApplication',
				name: 'Valchora',
				url: app.lang === 'en' ? 'https://valchora.vercel.app/en/' : 'https://valchora.vercel.app/',
				description: t().meta.description,
				applicationCategory: 'DesignApplication',
				operatingSystem: 'Web',
				inLanguage: app.lang,
				image: `https://valchora.vercel.app/${app.lang === 'en' ? 'og-en.png' : 'og.png'}`,
				isAccessibleForFree: true,
				offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
			}) +
			'</' +
			'script>'
	);

	// Animasi kartu CTA hanya jalan saat terlihat; di luar viewport dijeda.
	let ctaStack = $state<HTMLElement | null>(null);
	let ctaVisible = $state(true);
	$effect(() => {
		if (!ctaStack) return;
		const io = new IntersectionObserver(
			(entries) => {
				ctaVisible = entries[0].isIntersecting;
			},
			{ threshold: 0.05 }
		);
		io.observe(ctaStack);
		return () => io.disconnect();
	});

	$effect(() => {
		const tick = () => {
			const now = new Date();
			const loc = app.lang === 'id' ? 'id-ID' : 'en-US';
			clockDate = new Intl.DateTimeFormat(loc, {
				weekday: 'long',
				day: 'numeric',
				month: 'long'
			}).format(now);
			clockTime = new Intl.DateTimeFormat(loc, {
				hour: 'numeric',
				minute: '2-digit',
				hour12: app.lang === 'en'
			}).format(now);
		};
		tick();
		const iv = setInterval(tick, 20000);
		return () => clearInterval(iv);
	});

	$effect(() => {
		if (!auto) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let dir = 1;
		const iv = setInterval(() => {
			compare += dir * 0.6;
			if (compare >= 88) dir = -1;
			if (compare <= 12) dir = 1;
		}, 30);
		return () => clearInterval(iv);
	});

	$effect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const els = [...document.querySelectorAll<HTMLElement>('.plx')];
		const factors = [0.5, 0.9, 0.35, 0.75, 0.7, -0.5];
		const onScroll = () => {
			els.forEach((el, i) => {
				el.style.transform = `translateY(${window.scrollY * (factors[i] ?? 0.5) * 0.12}px)`;
			});
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});

	function comparePointer(e: PointerEvent) {
		const el = e.currentTarget as HTMLElement;
		const set = (x: number) => {
			const r = el.getBoundingClientRect();
			compare = Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100));
		};
		set(e.clientX);
		const move = (ev: PointerEvent) => set(ev.clientX);
		const up = () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
	}
	function compareKey(e: KeyboardEvent) {
		if (e.key === 'ArrowLeft') compare = Math.max(0, compare - 4);
		else if (e.key === 'ArrowRight') compare = Math.min(100, compare + 4);
		else if (e.key === 'Home') compare = 0;
		else if (e.key === 'End') compare = 100;
		else return;
		e.preventDefault();
	}

	const featureIcons = [
		{
			bg: '#EFE9FF',
			fg: '#3D1FA3',
			path: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z'
		},
		{ bg: '#FFE4F3', fg: '#8F2A6B', path: 'M12 3a9 9 0 1 0 9 9Z' },
		{
			bg: '#D8F4FA',
			fg: '#0E5A6B',
			path: 'M3 7h4l10 10h4m0 0-3-3m3 3-3 3M21 7h-4l-2.5 2.5M3 17h4l2.5-2.5M21 7l-3-3m3 3-3 3'
		},
		{ bg: '#FFF1C4', fg: '#7A5A00', path: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
		{
			bg: '#D9F7EF',
			fg: '#0B5C4B',
			path: 'M2.5 6h19v12h-19zM6.5 10h.01M10.5 10h.01M14.5 10h.01M18 10h.01M9 14h6'
		},
		{
			bg: '#FFE1E1',
			fg: '#8F1D1D',
			path: 'M8 8.5h8M8 12h5M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H12l-5 4v-4H6.5A2.5 2.5 0 0 1 4 14.5Z'
		}
	];
</script>

<svelte:head>
	<title>{t().meta.title}</title>
	<meta name="description" content={t().meta.description} />
	<!-- Alamat resmi valchora.vercel.app. -->
	<link
		rel="canonical"
		href={app.lang === 'en' ? 'https://valchora.vercel.app/en/' : 'https://valchora.vercel.app/'}
	/>
	<link rel="alternate" hreflang="id" href="https://valchora.vercel.app/" />
	<link rel="alternate" hreflang="en" href="https://valchora.vercel.app/en/" />
	<link rel="alternate" hreflang="x-default" href="https://valchora.vercel.app/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Valchora" />
	<meta property="og:title" content={t().meta.title} />
	<meta property="og:description" content={t().meta.description} />
	<meta
		property="og:url"
		content={app.lang === 'en' ? 'https://valchora.vercel.app/en/' : 'https://valchora.vercel.app/'}
	/>
	<meta
		property="og:image"
		content="https://valchora.vercel.app/{app.lang === 'en' ? 'og-en.png' : 'og.png'}"
	/>
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content={app.lang === 'en'
			? 'Valchora wordmark over a Pixel Sort pattern in the Mangga palette'
			: 'Kata Valchora di atas pola Pixel Sort palet Mangga'}
	/>
	<meta property="og:locale" content={app.lang === 'id' ? 'id_ID' : 'en_US'} />
	<meta property="og:locale:alternate" content={app.lang === 'id' ? 'en_US' : 'id_ID'} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={t().meta.title} />
	<meta name="twitter:description" content={t().meta.description} />
	<meta
		name="twitter:image"
		content="https://valchora.vercel.app/{app.lang === 'en' ? 'og-en.png' : 'og.png'}"
	/>
	<meta
		name="twitter:image:alt"
		content={app.lang === 'en'
			? 'Valchora wordmark over a Pixel Sort pattern in the Mangga palette'
			: 'Kata Valchora di atas pola Pixel Sort palet Mangga'}
	/>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD statis dari string sendiri -->
	{@html jsonLd}
</svelte:head>

<div class="hero" id="atas">
	<div class="plx" style="width:180px;height:180px;top:10px;left:-60px" aria-hidden="true">
		<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#3ECFEA" opacity=".55" /></svg>
	</div>
	<div class="plx" style="width:120px;height:120px;top:60px;right:4%" aria-hidden="true">
		<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#FFC94A" opacity=".8" /></svg>
	</div>
	<div class="plx" style="width:90px;height:90px;top:340px;left:6%" aria-hidden="true">
		<svg viewBox="0 0 100 100">
			<rect x="8" y="8" width="84" height="84" rx="22" fill="#FF9CE0" opacity=".7" />
		</svg>
	</div>
	<div class="plx" style="width:110px;height:100px;bottom:220px;right:3%" aria-hidden="true">
		<svg viewBox="0 0 100 90"><path d="M50 4 L96 86 L4 86 Z" fill="#FF6B6B" opacity=".75" /></svg>
	</div>

	<div class="wrap hero-inner">
		<h1>
			{t().hero.titleA}
			<span class="chip-word" aria-hidden="true">
				<Wallpaper design={app.design} variant="light" width={360} height={180} />
			</span>
			{t().hero.titleB} <span class="word-grad">{t().hero.titleC}</span>
		</h1>
		<p class="hero-sub">
			{t().hero.leadA} <strong>{t().hero.leadSeed}</strong>
			{t().hero.leadB} <strong>{t().hero.leadC}</strong>.
		</p>
		<div class="hero-ctas">
			<a class="btn btn-dark" href="#studio">
				{t().hero.tryStudio}
				<Icon name="arrow-down" />
			</a>
			<a class="btn btn-ghost" href="#galeri">{t().hero.exploreGallery}</a>
		</div>
		<div class="stats">
			{#each t().hero.stats as [num, label] (label)}
				<div class="stat"><b>{num}</b><span>{label}</span></div>
			{/each}
		</div>
	</div>

	<div class="wrap"><Studio /></div>
</div>

<section id="preview">
	<div class="preview-sec">
		<div class="plx" style="width:130px;height:130px;top:26px;right:5%" aria-hidden="true">
			<svg viewBox="0 0 100 100">
				<circle cx="50" cy="50" r="46" fill="#FFC94A" opacity=".85" />
			</svg>
		</div>
		<div class="plx" style="width:74px;height:74px;bottom:60px;left:3%" aria-hidden="true">
			<svg viewBox="0 0 100 100">
				<rect x="8" y="8" width="84" height="84" rx="24" fill="#3ECFEA" opacity=".7" />
			</svg>
		</div>
		<div class="wrap">
			<div class="sec-head">
				<h2>{t().preview.title}</h2>
				<p>{t().preview.lead}</p>
			</div>
			<div
				class="compare"
				role="slider"
				aria-label={t().preview.slider}
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(compare)}
				tabindex="0"
				style="--pos:{compare}%"
				onpointerdown={comparePointer}
				onkeydown={compareKey}
			>
				<div class="layer light">
					<Wallpaper design={cmpDesign} variant="light" width={1400} height={700} cover />
				</div>
				<div class="layer dark">
					<Wallpaper design={cmpDesign} variant="dark" width={1400} height={700} cover />
				</div>
				<div class="lockmini" aria-hidden="true">
					<div class="d">{clockDate}</div>
					<div class="t">{clockTime}</div>
				</div>
				<div class="handle" aria-hidden="true"></div>
			</div>
			<div class="compare-labels">
				<span>{t().studio.light}</span>
				<span>{t().studio.dark}</span>
			</div>
			<div class="cmp-nav">
				<div class="cmp-group">
					<button
						type="button"
						aria-label={t().preview.prevPattern}
						onclick={() => stepPattern(-1)}
					>
						<Icon name="chevron-left" />
					</button>
					<span aria-live="polite">{PATTERN_LIST[cmpIndex].name}</span>
					<button type="button" aria-label={t().preview.nextPattern} onclick={() => stepPattern(1)}>
						<Icon name="chevron-right" />
					</button>
				</div>
				<button
					class="cmp-auto"
					type="button"
					aria-pressed={auto}
					aria-label={auto ? t().preview.autoPause : t().preview.autoPlay}
					onclick={() => (auto = !auto)}
				>
					<Icon name={auto ? 'pause' : 'play'} />
				</button>
			</div>
		</div>
	</div>
</section>

<Jelajahi />

<section id="galeri" class="gallery-sec">
	<div class="wrap">
		<div class="sec-head sec-head--tight">
			<h2>{t().gallery.title}</h2>
			<p>{t().gallery.lead}</p>
		</div>
		<Gallery />
	</div>
</section>

<section id="features">
	<div class="wrap">
		<div class="sec-head">
			<h2>{t().features.title}</h2>
		</div>
		<div class="feat">
			{#each t().features.cards as card, i (card.title)}
				<div class="fcard">
					<div class="num">/ {String(i + 1).padStart(2, '0')}</div>
					<span class="ic" style="background:{featureIcons[i].bg};color:{featureIcons[i].fg}">
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<path d={featureIcons[i].path} />
						</svg>
					</span>
					<h3>{card.title}</h3>
					<p>{card.body}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section id="cara-kerja" class="steps-sec">
	<div class="wrap">
		<div class="sec-head center">
			<h2>{t().how.title}</h2>
			<p>{t().how.lead}</p>
		</div>
		<div class="steps">
			{#each t().how.items as item, i (item.title)}
				<div class="step">
					<div class="vis" aria-hidden="true">
						{#if i === 0}
							<svg viewBox="0 0 320 180">
								<rect x="30" y="18" width="260" height="118" rx="14" fill="#FFFFFF" /><rect
									x="46"
									y="34"
									width="52"
									height="10"
									rx="5"
									fill="#14101F"
									opacity=".85"
								/><rect
									x="46"
									y="56"
									width="70"
									height="52"
									rx="9"
									fill="#EFE9FF"
									stroke="#5B2BE0"
									stroke-width="3"
								/><rect x="128" y="56" width="70" height="52" rx="9" fill="#FFF1C4" /><rect
									x="210"
									y="56"
									width="64"
									height="52"
									rx="9"
									fill="#D8F4FA"
								/><path d="M60 96 l14-22 10 12 8-8 12 18Z" fill="#5B2BE0" opacity=".55" /><circle
									cx="240"
									cy="82"
									r="13"
									fill="#FFC94A"
								/><path d="M188 108 l26 26-9 2 4 10-6 3-4-10-8 7Z" fill="#14101F" />
							</svg>
						{:else if i === 1}
							<svg viewBox="0 0 320 180">
								<rect x="52" y="16" width="216" height="148" rx="14" fill="#FFFFFF" /><rect
									x="70"
									y="32"
									width="70"
									height="10"
									rx="5"
									fill="#14101F"
									opacity=".85"
								/><rect x="70" y="56" width="180" height="7" rx="3.5" fill="#E7E2F5" /><rect
									x="70"
									y="56"
									width="112"
									height="7"
									rx="3.5"
									fill="#5B2BE0"
								/><circle
									cx="182"
									cy="59.5"
									r="10"
									fill="#FFFFFF"
									stroke="#5B2BE0"
									stroke-width="3.5"
								/><rect x="70" y="82" width="180" height="7" rx="3.5" fill="#E7E2F5" /><rect
									x="70"
									y="82"
									width="66"
									height="7"
									rx="3.5"
									fill="#FF6B6B"
								/><circle
									cx="136"
									cy="85.5"
									r="10"
									fill="#FFFFFF"
									stroke="#FF6B6B"
									stroke-width="3.5"
								/><circle cx="82" cy="126" r="13" fill="#3ECFEA" /><circle
									cx="116"
									cy="126"
									r="13"
									fill="#FFC94A"
								/><circle cx="150" cy="126" r="13" fill="#FF9CE0" />
							</svg>
						{:else}
							<svg viewBox="0 0 320 180">
								<rect x="118" y="14" width="84" height="152" rx="16" fill="#14101F" /><rect
									x="126"
									y="24"
									width="68"
									height="132"
									rx="10"
									fill="#FFF6DC"
								/><circle cx="160" cy="76" r="24" fill="#5B2BE0" /><path
									d="M160 62v20m0 0 7-7m-7 7-7-7"
									stroke="#FFF6DC"
									stroke-width="4"
									fill="none"
									stroke-linecap="round"
									stroke-linejoin="round"
								/><circle cx="216" cy="138" r="17" fill="#19C2A6" /><path
									d="M207 138.5l6.5 6.5L224 131"
									stroke="#FFFFFF"
									stroke-width="4"
									fill="none"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						{/if}
					</div>
					<div class="txt">
						<div class="n">{String(i + 1).padStart(2, '0')}</div>
						<h3>{item.title}</h3>
						<p>{item.body}</p>
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<section id="faq">
	<div class="wrap faq-wrap">
		<div class="sec-head">
			<h2>{t().faq.title}</h2>
			<p>{t().faq.lead}</p>
		</div>
		<div class="faq-list">
			{#each t().faq.items as [q, a], i (q)}
				<div class="faq-item" class:open={faqOpen === i}>
					<button
						class="faq-q"
						type="button"
						aria-expanded={faqOpen === i}
						onclick={() => (faqOpen = faqOpen === i ? -1 : i)}
					>
						{q}
						<span class="chev">
							<Icon name="chevron-right" />
						</span>
					</button>
					{#if faqOpen === i}
						<div class="faq-a" style="display:block"><p>{a}</p></div>
					{/if}
				</div>
			{/each}
			<p class="faq-note">{t().faq.note}</p>
		</div>
	</div>
</section>

<div class="cta">
	<div class="wrap cta-inner">
		<div class="cta-stack" class:paused={!ctaVisible} bind:this={ctaStack} aria-hidden="true">
			{#each ['arcs', 'waves', 'hills'] as p (p)}
				<div class="mini">
					<Wallpaper
						design={{ ...app.design, pattern: p, params: {} }}
						variant="light"
						width={216}
						height={288}
						defer
					/>
				</div>
			{/each}
		</div>
		<div>
			<h2>{t().cta.title}</h2>
			<p>{t().cta.lead}</p>
		</div>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href sudah resolve()/localizedPath -->
		<a class="btn" href="{localizedPath('/create/', app.lang)}{createHash(app.design)}">
			{t().cta.button}
			<Icon name="arrow-right" />
		</a>
	</div>
</div>

<footer>
	<div class="wrap foot">
		<span class="brand"><Logo size={18} /><b>Valchora</b></span>
		<span>© {year} Valchora. {t().footer.made}</span>
		<a href="https://github.com/FaLjourney/valchora/blob/main/LICENSE">{t().footer.license} ↗</a>
	</div>
</footer>

<style>
	/* Jeda kocokan kartu CTA saat di luar viewport (kelas dari IntersectionObserver).
	   Reduced-motion juga dimatikan global di app.css; aturan ini menegaskan lokal. */
	:global(.cta-stack.paused .mini) {
		animation-play-state: paused;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.cta-stack .mini) {
			animation: none;
		}
	}
</style>
