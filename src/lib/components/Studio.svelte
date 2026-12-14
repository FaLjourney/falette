<script lang="ts">
	import Wallpaper from './Wallpaper.svelte';
	import { app, t } from '#lib/state.svelte.ts';
	import { PATTERNS, createHash, downloadName, renderDesign, type Mode } from '#lib/design.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { PATTERN_LIST } from '#lib/patterns/index.ts';

	const DEVICES = {
		phone: { width: 720, height: 1560 },
		tablet: { width: 1200, height: 1600 },
		desktop: { width: 1920, height: 1200 }
	} as const;
	type Device = keyof typeof DEVICES;
	let device = $state<Device>('phone');
	let clock = $state('');

	$effect(() => {
		const tick = () => {
			clock = new Intl.DateTimeFormat(app.lang === 'id' ? 'id-ID' : 'en-US', {
				hour: '2-digit',
				minute: '2-digit',
				hour12: false
			}).format(new Date());
		};
		tick();
		const iv = setInterval(tick, 20000);
		return () => clearInterval(iv);
	});

	const size = $derived(DEVICES[device]);
	const schema = $derived(PATTERNS[app.design.pattern].params);
	// Lapisan mengikuti skema pola; Gradient tidak punya layers, tampilkan parameter aslinya.
	const layerKey = $derived(
		'layers' in schema
			? 'layers'
			: (Object.entries(schema).find(([, d]) => d.type === 'number')?.[0] ?? null)
	);
	const layerDef = $derived(layerKey ? schema[layerKey] : null);
	const layerValue = $derived(
		layerKey && layerDef?.type === 'number'
			? Number(app.design.params[layerKey] ?? layerDef.default)
			: 0
	);

	function randomSeed() {
		// Acak hanya mengganti seed (Q15).
		app.design = { ...app.design, seed: String(Math.floor(10000 + Math.random() * 90000)) };
	}

	function download() {
		const variant = app.mode === 'dark' ? 'dark' : 'light';
		const svg = renderDesign(app.design, variant, size.width, size.height);
		const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = downloadName(app.design, variant, size.width, size.height);
		a.click();
		URL.revokeObjectURL(url);
	}

	const modes: Mode[] = ['light', 'dark', 'compare'];
	const modeLabel = (m: Mode) =>
		m === 'light' ? t().studio.light : m === 'dark' ? t().studio.dark : t().studio.compare;
</script>

<div class="studio">
	<div class="stage" class:wide={device === 'desktop'}>
		{#if app.mode === 'compare'}
			<div class="compare">
				<div class="pane"><Wallpaper design={app.design} variant="light" {...size} /></div>
				<div class="pane"><Wallpaper design={app.design} variant="dark" {...size} /></div>
				<span class="tag tag-light">{t().studio.light}</span>
				<span class="tag tag-dark">{t().studio.dark}</span>
			</div>
		{:else}
			<div class="device" class:dark={app.mode === 'dark'}>
				<Wallpaper design={app.design} variant={app.mode} {...size} />
				<div class="clock" aria-hidden="true">{clock}</div>
			</div>
		{/if}
	</div>

	<div class="panel">
		<div class="group">
			<span class="label" id="pattern-label">{t().studio.pattern}</span>
			<div class="chips" role="group" aria-labelledby="pattern-label">
				{#each PATTERN_LIST as p (p.id)}
					<button
						class="chip"
						aria-pressed={app.design.pattern === p.id}
						onclick={() => (app.design = { ...app.design, pattern: p.id, params: {} })}
					>
						{p.name}
					</button>
				{/each}
			</div>
		</div>

		<div class="group">
			<span class="label" id="palette-label">{t().studio.palette}</span>
			<div class="palettes" role="group" aria-labelledby="palette-label">
				{#each PALETTES as pal (pal.id)}
					<button
						class="palette"
						class:active={app.design.paletteId === pal.id}
						aria-pressed={app.design.paletteId === pal.id}
						aria-label={pal.name[app.lang]}
						title={pal.name[app.lang]}
						onclick={() => (app.design = { ...app.design, paletteId: pal.id })}
					>
						{#each pal.colors as c (c)}<span style="background:#{c}"></span>{/each}
					</button>
				{/each}
			</div>
		</div>

		<div class="group">
			<span class="label" id="mode-label">{t().studio.mode}</span>
			<div class="segment" role="group" aria-labelledby="mode-label">
				{#each modes as m (m)}
					<button aria-pressed={app.mode === m} onclick={() => (app.mode = m)}>
						{modeLabel(m)}
					</button>
				{/each}
			</div>
		</div>

		<div class="actions">
			<button class="btn" onclick={randomSeed}>⚄ {t().studio.random}</button>
			<span class="seed">{t().studio.seed} <code>{app.design.seed}</code></span>
		</div>
		<div class="actions">
			<button class="btn btn-primary" onclick={download}>{t().studio.download}</button>
			<a class="btn btn-ghost" href="https://falette.vercel.app/create/{createHash(app.design)}">
				{t().studio.openCreate} →
			</a>
		</div>

		<details class="advanced">
			<summary>{t().studio.advanced}</summary>
			<div class="group">
				<span class="label" id="device-label">{t().studio.device}</span>
				<div class="chips" role="group" aria-labelledby="device-label">
					{#each Object.keys(DEVICES) as d (d)}
						<button class="chip" aria-pressed={device === d} onclick={() => (device = d as Device)}>
							{t().studio.devices[d as Device]}
						</button>
					{/each}
				</div>
			</div>
			{#if layerKey && layerDef?.type === 'number'}
				<label class="slider-label">
					{layerKey === 'layers' ? t().studio.layers : layerKey}
					<strong>{layerValue}</strong>
					<input
						type="range"
						min={layerDef.min}
						max={layerDef.max}
						step={layerDef.step}
						value={layerValue}
						oninput={(e) =>
							(app.design = {
								...app.design,
								params: { ...app.design.params, [layerKey]: Number(e.currentTarget.value) }
							})}
					/>
				</label>
			{/if}
		</details>
		<p class="note">{t().studio.note}</p>
	</div>
</div>

<style>
	.studio {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 420px);
		gap: clamp(1.5rem, 4vw, 3rem);
		align-items: center;
	}
	.stage {
		display: grid;
		place-items: center;
		min-height: 480px;
	}
	.device {
		position: relative;
		width: min(300px, 80vw);
		aspect-ratio: 720 / 1560;
		max-height: 620px;
		border: var(--border-width-strong) solid var(--color-border-strong);
		border-radius: var(--radius-device);
		overflow: hidden;
		box-shadow: var(--shadow-display);
	}
	.stage.wide .device {
		width: min(560px, 92vw);
		aspect-ratio: 1920 / 1200;
		border-radius: var(--radius-lg);
	}
	.clock {
		position: absolute;
		top: 9%;
		left: 0;
		right: 0;
		text-align: center;
		font-family: var(--font-display);
		font-size: 2rem;
		font-weight: 700;
		color: var(--color-text-on-light-wallpaper);
		text-shadow: var(--shadow-label-on-wallpaper);
	}
	.device.dark .clock {
		color: var(--color-text-on-dark-wallpaper);
	}
	.compare {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		width: min(560px, 92vw);
	}
	.compare .pane {
		aspect-ratio: 720 / 1560;
		max-height: 560px;
		border: var(--border-width-strong) solid var(--color-border-strong);
		border-radius: var(--radius-device);
		overflow: hidden;
	}
	.tag {
		position: absolute;
		bottom: 0.8rem;
		font-family: var(--font-mono);
		font-size: var(--text-eyebrow);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		padding: 0.25rem 0.6rem;
		border-radius: var(--radius-pill);
	}
	.tag-light {
		left: 0.8rem;
		background: var(--color-tag-light-bg);
		color: var(--color-text-on-light-wallpaper);
	}
	.tag-dark {
		right: 0.8rem;
		background: var(--color-tag-dark-bg);
		color: var(--color-text-on-dark-wallpaper);
	}
	.panel {
		display: grid;
		gap: 1.25rem;
		background: var(--color-surface);
		border: var(--border-width) solid var(--color-border);
		border-radius: var(--radius-2xl);
		padding: 1.5rem;
		box-shadow: var(--shadow-ui);
	}
	.group {
		display: grid;
		gap: 0.55rem;
	}
	.label {
		font-family: var(--font-mono);
		font-size: var(--text-eyebrow);
		letter-spacing: var(--tracking-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}
	.palettes {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
	}
	.palette {
		display: flex;
		height: var(--touch-min);
		padding: 0;
		border-radius: var(--radius-md);
		overflow: hidden;
		border: var(--border-width) solid var(--color-border);
		background: none;
	}
	.palette span {
		flex: 1;
	}
	.palette.active {
		box-shadow: var(--shadow-selected);
		border-color: var(--color-primary);
	}
	.segment {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: var(--color-bg);
		border: var(--border-width) solid var(--color-border);
		border-radius: var(--radius-pill);
		padding: 0.25rem;
		gap: 0.25rem;
	}
	.segment button {
		min-height: var(--touch-min);
		border: none;
		border-radius: var(--radius-pill);
		background: none;
		color: inherit;
		font-weight: 800;
	}
	.segment button[aria-pressed='true'] {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	.seed {
		font-family: var(--font-mono);
		font-size: 0.9rem;
		color: var(--color-text-muted);
	}
	.advanced {
		border-top: 1px solid var(--color-border);
		padding-top: 0.75rem;
		display: grid;
		gap: 1rem;
	}
	.advanced summary {
		min-height: var(--touch-min);
		display: flex;
		align-items: center;
		font-weight: 800;
		cursor: pointer;
	}
	.slider-label {
		display: grid;
		gap: 0.4rem;
		font-weight: 700;
		text-transform: capitalize;
	}
	.slider-label input {
		width: 100%;
		height: var(--touch-min);
		accent-color: var(--color-primary);
	}
	.note {
		margin: 0;
		color: var(--color-text-muted);
		font-size: 0.92rem;
	}
	@media (max-width: 900px) {
		.studio {
			grid-template-columns: 1fr;
		}
		.stage {
			min-height: 0;
		}
	}
</style>
