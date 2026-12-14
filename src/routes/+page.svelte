<script lang="ts">
	import { resolve } from '$app/paths';
	import Gallery from '#lib/components/Gallery.svelte';
	import Jelajahi from '#lib/components/Jelajahi.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import Studio from '#lib/components/Studio.svelte';
	import Wallpaper from '#lib/components/Wallpaper.svelte';
	import { createHash } from '#lib/design.ts';
	import { app, t } from '#lib/state.svelte.ts';

	let compare = $state(50);
	const year = new Date().getFullYear();
</script>

<svelte:head>
	<title>Falette — Generator Wallpaper Algoritmik</title>
</svelte:head>

<section class="hero" id="atas">
	<div class="wrap">
		<p class="eyebrow">{t().hero.eyebrow}</p>
		<h1>
			{t().hero.titleA}
			<span class="chip-art" aria-hidden="true">
				<Wallpaper design={app.design} variant="light" width={360} height={180} />
			</span>
			<span class="accent">{t().hero.titleB}</span>
		</h1>
		<p class="lead">{t().hero.lead}</p>
		<div class="hero-actions">
			<a class="btn btn-primary" href="https://falette.vercel.app/create/{createHash(app.design)}">
				{t().hero.cta}
			</a>
			<a class="text-link" href="{resolve('/')}#studio">{t().hero.tryStudio} ↓</a>
		</div>
		<p class="facts">{t().hero.facts}</p>
	</div>
</section>

<section id="studio">
	<div class="wrap">
		<p class="eyebrow">{t().studio.eyebrow}</p>
		<h2>{t().studio.title}</h2>
		<p class="lead">{t().studio.lead}</p>
		<Studio />
	</div>
</section>

<section id="pratinjau" class="tint-cyan">
	<div class="wrap">
		<p class="eyebrow">{t().preview.eyebrow}</p>
		<h2>{t().preview.title}</h2>
		<p class="lead">{t().preview.lead}</p>
		<div class="compare-stage">
			<div class="layer">
				<Wallpaper design={app.design} variant="dark" width={1200} height={900} />
			</div>
			<div class="layer clipped" style="clip-path: inset(0 {100 - compare}% 0 0)">
				<Wallpaper design={app.design} variant="light" width={1200} height={900} />
			</div>
			<span class="tag tag-light">{t().studio.light}</span>
			<span class="tag tag-dark">{t().studio.dark}</span>
			<div class="divider" style="left:{compare}%" aria-hidden="true"></div>
			<input type="range" min="0" max="100" bind:value={compare} aria-label={t().preview.slider} />
		</div>
	</div>
</section>

<section id="jelajahi" class="jelajahi-section">
	<Jelajahi />
</section>

<section id="galeri" class="tint-cream">
	<div class="wrap">
		<p class="eyebrow">{t().gallery.eyebrow}</p>
		<h2>{t().gallery.title}</h2>
		<p class="lead">{t().gallery.lead}</p>
		<Gallery />
	</div>
</section>

<section id="fitur" class="tint-pink">
	<div class="wrap">
		<p class="eyebrow">{t().features.eyebrow}</p>
		<h2>{t().features.title}</h2>
		<div class="feature-main">
			{#each t().features.main as f, i (f.title)}
				<article class="feature-card">
					<div class="feature-art" aria-hidden="true">
						<Wallpaper
							design={{
								pattern: i === 0 ? 'arcs' : 'waves',
								paletteId: i === 0 ? 'laut' : 'anggur',
								seed: '42137',
								params: {}
							}}
							variant={i === 0 ? 'light' : 'dark'}
							width={720}
							height={480}
						/>
					</div>
					<h3>{f.title}</h3>
					<p>{f.body}</p>
				</article>
			{/each}
		</div>
		<ul class="feature-rest">
			{#each t().features.rest as [title, body] (title)}
				<li><strong>{title}.</strong> {body}</li>
			{/each}
		</ul>
	</div>
</section>

<section id="cara-kerja">
	<div class="wrap">
		<p class="eyebrow">{t().how.eyebrow}</p>
		<h2>{t().how.title}</h2>
		<div class="how-grid">
			{#each t().how.items as item, i (item.title)}
				<article>
					<span class="step">{String(i + 1).padStart(2, '0')}</span>
					<h3>{item.title}</h3>
					<p>{item.body}</p>
				</article>
			{/each}
		</div>
	</div>
</section>

<section id="faq">
	<div class="wrap narrow">
		<p class="eyebrow">{t().faq.eyebrow}</p>
		<h2>{t().faq.title}</h2>
		{#each t().faq.items as [q, a] (q)}
			<details class="faq-item">
				<summary>{q}</summary>
				<p>{a}</p>
			</details>
		{/each}
	</div>
</section>

<section class="cta-section">
	<div class="cta-bg" aria-hidden="true">
		<Wallpaper
			design={{ pattern: 'hills', paletteId: 'senja', seed: '42137', params: {} }}
			variant="dark"
			width={1600}
			height={700}
		/>
	</div>
	<div class="wrap cta-inner">
		<div class="cta-panel">
			<h2 class="cta-title">{t().cta.title}</h2>
			<p>{t().cta.lead}</p>
			<a class="btn btn-primary" href="https://falette.vercel.app/create/{createHash(app.design)}">
				{t().cta.button}
			</a>
		</div>
	</div>
</section>

<footer>
	<div class="wrap footer-inner">
		<Logo size={20} />
		<span>© {year} Falette. {t().footer.made}</span>
		<a href="https://github.com/FaLjourney/falette/blob/main/LICENSE">{t().footer.license}</a>
	</div>
</footer>

<style>
	section {
		scroll-margin-top: 6rem;
	}
	.hero {
		padding-top: clamp(3.5rem, 9vw, 7rem);
	}
	.hero h1 {
		font-size: var(--text-display);
		max-width: 16ch;
	}
	.accent {
		color: var(--color-accent-text);
	}
	.chip-art {
		display: inline-block;
		width: 1.9em;
		height: 0.82em;
		border-radius: var(--radius-pill);
		overflow: hidden;
		vertical-align: -0.08em;
		border: var(--border-width) solid var(--color-border-strong);
	}
	.lead {
		font-size: var(--text-lead);
		color: var(--color-text-muted);
		max-width: 62ch;
	}
	.hero-actions {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		flex-wrap: wrap;
		margin-top: 1.5rem;
	}
	.text-link {
		font-weight: 800;
		min-height: var(--touch-min);
		display: inline-flex;
		align-items: center;
	}
	.facts {
		margin-top: 1.75rem;
		font-family: var(--font-mono);
		font-size: 0.88rem;
		color: var(--color-text-muted);
	}
	.compare-stage {
		position: relative;
		aspect-ratio: 4 / 3;
		max-height: 560px;
		width: 100%;
		border: var(--border-width-strong) solid var(--color-border-strong);
		border-radius: var(--radius-2xl);
		overflow: hidden;
		box-shadow: var(--shadow-display);
	}
	.layer {
		position: absolute;
		inset: 0;
	}
	.divider {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 3px;
		background: var(--color-surface);
		transform: translateX(-50%);
		pointer-events: none;
	}
	.compare-stage input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: ew-resize;
		margin: 0;
	}
	.tag {
		position: absolute;
		top: 1rem;
		font-family: var(--font-mono);
		font-size: var(--text-eyebrow);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		padding: 0.25rem 0.6rem;
		border-radius: var(--radius-pill);
		pointer-events: none;
	}
	.tag-light {
		left: 1rem;
		background: var(--color-tag-light-bg);
		color: var(--color-text-on-light-wallpaper);
	}
	.tag-dark {
		right: 1rem;
		background: var(--color-tag-dark-bg);
		color: var(--color-text-on-dark-wallpaper);
	}
	.jelajahi-section {
		padding: 0;
	}
	.feature-main {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 1.5rem;
		margin-top: 1.5rem;
	}
	.feature-card {
		background: var(--color-surface);
		border: var(--border-width) solid var(--color-border);
		border-radius: var(--radius-2xl);
		padding: 1.25rem;
	}
	.feature-art {
		aspect-ratio: 3 / 2;
		border-radius: var(--radius-lg);
		overflow: hidden;
		margin-bottom: 1rem;
	}
	.feature-rest {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 0.75rem 2rem;
		list-style: none;
		padding: 0;
		margin: 2rem 0 0;
	}
	.how-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 2rem;
		margin-top: 1.5rem;
	}
	.step {
		font-family: var(--font-mono);
		font-weight: 700;
		color: var(--color-accent-text);
	}
	.narrow {
		max-width: 820px;
	}
	.faq-item {
		border-bottom: 1px solid var(--color-border);
	}
	.faq-item summary {
		min-height: var(--control-height);
		display: flex;
		align-items: center;
		font-weight: 800;
		cursor: pointer;
		padding-block: 0.6rem;
	}
	.faq-item p {
		color: var(--color-text-muted);
	}
	.cta-section {
		position: relative;
		padding: 0;
		overflow: hidden;
	}
	.cta-bg {
		position: absolute;
		inset: 0;
	}
	.cta-inner {
		position: relative;
		padding-block: var(--section-pad);
		display: grid;
		place-items: center;
	}
	.cta-panel {
		background: var(--color-surface);
		border: var(--border-width-strong) solid var(--color-border-strong);
		border-radius: var(--radius-2xl);
		padding: clamp(1.75rem, 5vw, 3rem);
		text-align: center;
		box-shadow: var(--shadow-display);
		max-width: 560px;
	}
	.cta-title {
		font-family: var(--font-display);
		font-size: clamp(1.6rem, 4vw, 2.4rem);
	}
	footer {
		padding: 1.75rem 0 2.5rem;
	}
	.footer-inner {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		color: var(--color-text-muted);
		font-size: 0.92rem;
	}
	.footer-inner a {
		margin-left: auto;
		font-weight: 700;
		min-height: var(--touch-min);
		display: inline-flex;
		align-items: center;
	}
</style>
