<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PatternPicker from '#lib/components/PatternPicker.svelte';
	import Wallpaper from '#lib/components/Wallpaper.svelte';
	import {
		DEVICE_PRESETS,
		HARMONIES,
		clampSide,
		createStateHash,
		harmonyColors,
		parseCreateHash,
		type Harmony
	} from '#lib/create.ts';
	import {
		PATTERN_LIST,
		PATTERNS,
		designColors,
		downloadName,
		renderDesign,
		type Mode
	} from '#lib/design.ts';
	import { featuredPatterns } from '#lib/pattern-picker.ts';
	import { PALETTES } from '#lib/palettes.ts';
	import { app, t } from '#lib/state.svelte.ts';
	import type { Variant } from '#lib/engine/types.ts';

	type Section = 'device' | 'pattern' | 'color' | 'export';

	let openSection = $state<Section>('pattern');
	let deviceId = $state('phone');
	let customWidth = $state(1170);
	let customHeight = $state(2532);
	let format = $state<'png' | 'svg'>('png');
	let exportVariant = $state<Variant>('light');
	let harmony = $state<Harmony>('analogous');
	let harmonyOpen = $state(false);
	let selectedSlot = $state(0);
	let pickerOpen = $state(false);
	let zoom = $state(1);
	let pan = $state({ x: 0, y: 0 });
	let ready = $state(false);
	let canvasW = $state(0);
	let canvasH = $state(0);

	const preset = $derived(DEVICE_PRESETS.find((d) => d.id === deviceId));
	const size = $derived(
		deviceId === 'custom'
			? { width: clampSide(customWidth), height: clampSide(customHeight) }
			: { width: preset?.width ?? 720, height: preset?.height ?? 1560 }
	);
	const deviceLabel = $derived(
		deviceId === 'custom' ? t().createPage.custom : (preset?.label[app.lang] ?? '')
	);
	const patternName = $derived(
		PATTERN_LIST.find((p) => p.id === app.design.pattern)?.name ?? app.design.pattern
	);
	const paletteName = $derived(
		app.design.colors?.length
			? t().createPage.customPalette
			: ((PALETTES.find((p) => p.id === app.design.paletteId) ?? PALETTES[0]).name[app.lang] ?? '')
	);
	const colors = $derived(designColors(app.design));
	const schema = $derived(PATTERNS[app.design.pattern].params);
	const featured = $derived(featuredPatterns(PATTERN_LIST, app.design.pattern));
	const modes: Mode[] = ['light', 'dark', 'compare'];
	const modeLabel = (m: Mode) =>
		m === 'light' ? t().studio.light : m === 'dark' ? t().studio.dark : t().studio.compare;

	// Ukuran tampil wallpaper: muat di kanvas dengan ruang label di bawahnya.
	const sheet = $derived.by(() => {
		const pad = canvasW < 560 ? 24 : 48;
		const labelH = 28;
		const gap = app.mode === 'compare' ? (canvasW < 560 ? 16 : 32) : 0;
		const availW = Math.max(120, canvasW - pad * 2 - gap);
		const availH = Math.max(120, canvasH - pad * 2 - labelH);
		const eachW = app.mode === 'compare' ? availW / 2 : availW;
		const ratio = size.width / size.height;
		let w = eachW;
		let h = w / ratio;
		if (h > availH) {
			h = availH;
			w = h * ratio;
		}
		return { w: Math.round(w), h: Math.round(h) };
	});

	onMount(() => {
		const parsed = parseCreateHash(window.location.hash);
		if (parsed.pattern && PATTERNS[parsed.pattern]) app.design.pattern = parsed.pattern;
		if (parsed.paletteId && PALETTES.some((p) => p.id === parsed.paletteId))
			app.design.paletteId = parsed.paletteId;
		if (parsed.seed) app.design.seed = parsed.seed;
		if (parsed.params) app.design.params = parsed.params;
		if (parsed.colors) app.design.colors = parsed.colors;
		if (parsed.mode) app.mode = parsed.mode;
		if (parsed.deviceId) deviceId = parsed.deviceId;
		if (parsed.width) customWidth = parsed.width;
		if (parsed.height) customHeight = parsed.height;
		exportVariant = app.mode === 'dark' ? 'dark' : 'light';
		ready = true;
	});

	// Keadaan selalu tercermin di hash supaya tautan bisa dibagikan.
	$effect(() => {
		const hash = createStateHash({
			pattern: app.design.pattern,
			paletteId: app.design.paletteId,
			seed: app.design.seed,
			params: app.design.params,
			colors: app.design.colors,
			mode: app.mode,
			deviceId,
			width: size.width,
			height: size.height
		});
		if (ready) untrack(() => history.replaceState(null, '', hash));
	});

	function choosePattern(id: string) {
		app.design = { ...app.design, pattern: id, params: {} };
		pickerOpen = false;
	}
	function randomSeed() {
		app.design = { ...app.design, seed: String(Math.floor(10000 + Math.random() * 90000)) };
	}
	function setParam(key: string, value: number | string) {
		app.design = { ...app.design, params: { ...app.design.params, [key]: value } };
	}
	function paramLabel(key: string): string {
		return (t().createPage.params as Record<string, string>)[key] ?? key;
	}
	function paramDisplay(key: string, value: number): string {
		if (key === 'angle') return `${value}°`;
		if (value <= 1 && schema[key]?.type === 'number' && schema[key].max <= 1)
			return `${Math.round(value * 100)}%`;
		return String(value);
	}
	function choosePalette(id: string) {
		app.design = { ...app.design, paletteId: id, colors: undefined };
	}
	function randomPalette() {
		app.design = { ...app.design, colors: harmonyColors(harmony, Math.random() * 360) };
	}
	function setSlotColor(hex: string) {
		const clean = hex.replace('#', '').toLowerCase();
		if (!/^[0-9a-f]{6}$/.test(clean)) return;
		const next = [...colors];
		next[selectedSlot] = clean;
		app.design = { ...app.design, colors: next };
	}
	function setZoom(next: number) {
		zoom = Math.min(3, Math.max(0.5, Math.round(next * 100) / 100));
		if (zoom <= 1) pan = { x: 0, y: 0 };
	}
	let dragging: { x: number; y: number; panX: number; panY: number } | null = null;
	function onPanStart(e: PointerEvent) {
		if (zoom <= 1) return;
		dragging = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function onPanMove(e: PointerEvent) {
		if (!dragging) return;
		pan = {
			x: dragging.panX + (e.clientX - dragging.x),
			y: dragging.panY + (e.clientY - dragging.y)
		};
	}

	function saveBlob(blob: Blob, name: string) {
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	async function download() {
		const variant = exportVariant;
		const svg = renderDesign(app.design, variant, size.width, size.height);
		const name = downloadName(app.design, variant, size.width, size.height, format);
		if (format === 'svg') {
			saveBlob(new Blob([svg], { type: 'image/svg+xml' }), name);
			return;
		}
		const img = new Image();
		const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
		await new Promise<void>((resolvePromise, reject) => {
			img.onload = () => resolvePromise();
			img.onerror = () => reject(new Error('SVG gagal dimuat untuk PNG'));
			img.src = url;
		});
		const canvas = document.createElement('canvas');
		canvas.width = size.width;
		canvas.height = size.height;
		canvas.getContext('2d')?.drawImage(img, 0, 0, size.width, size.height);
		URL.revokeObjectURL(url);
		canvas.toBlob((blob) => {
			if (blob) saveBlob(blob, name);
		}, 'image/png');
	}

	const sections = $derived([
		{
			id: 'device' as Section,
			label: t().createPage.device,
			summary: `${deviceLabel} · ${size.width}×${size.height}`
		},
		{ id: 'pattern' as Section, label: t().createPage.pattern, summary: patternName },
		{ id: 'color' as Section, label: t().createPage.color, summary: paletteName },
		{
			id: 'export' as Section,
			label: t().createPage.export,
			summary: `${format.toUpperCase()}, ${exportVariant === 'dark' ? t().studio.dark : t().studio.light}`
		}
	]);
</script>

<svelte:head>
	<title>{t().createPage.title}</title>
	<meta name="description" content={t().createPage.description} />
</svelte:head>

<div class="create">
	<section class="create-stage" aria-label="Create">
		<div class="create-toolbar">
			<div class="zoom-group" role="group" aria-label={t().studio.zoom}>
				<button
					type="button"
					aria-label={t().createPage.zoomOut}
					onclick={() => setZoom(zoom - 0.25)}
				>
					<Icon name="minus" />
				</button>
				<button
					type="button"
					class="zoom-value"
					aria-label={t().createPage.zoomReset}
					onclick={() => setZoom(1)}
				>
					{Math.round(zoom * 100)}%
				</button>
				<button
					type="button"
					aria-label={t().createPage.zoomIn}
					onclick={() => setZoom(zoom + 0.25)}
				>
					<Icon name="plus" />
				</button>
			</div>
			<div class="mode-switch create-modes" role="group" aria-label={t().studio.modeLabel}>
				{#each modes as m (m)}
					<button
						type="button"
						aria-pressed={app.mode === m}
						onclick={() => {
							app.mode = m;
							if (m !== 'compare') exportVariant = m;
						}}
					>
						{#if m === 'light'}
							<Icon name="sun" />
						{:else if m === 'dark'}
							<Icon name="moon" />
						{/if}
						{modeLabel(m)}
					</button>
				{/each}
			</div>
		</div>

		<div
			class="create-canvas"
			class:zoomed={zoom > 1}
			bind:clientWidth={canvasW}
			bind:clientHeight={canvasH}
			onpointerdown={onPanStart}
			onpointermove={onPanMove}
			onpointerup={() => (dragging = null)}
			role="presentation"
		>
			<div class="create-sheets" style="transform: translate({pan.x}px, {pan.y}px) scale({zoom})">
				{#if app.mode === 'compare'}
					{#each ['light', 'dark'] as variant (variant)}
						<figure class="create-sheet">
							<div class="sheet-frame" style="width:{sheet.w}px;height:{sheet.h}px">
								<Wallpaper
									design={app.design}
									variant={variant as Variant}
									width={size.width}
									height={size.height}
								/>
							</div>
							<figcaption>
								{variant === 'dark' ? t().studio.dark : t().studio.light}
							</figcaption>
						</figure>
					{/each}
				{:else}
					<figure class="create-sheet">
						<div class="sheet-frame" style="width:{sheet.w}px;height:{sheet.h}px">
							<Wallpaper
								design={app.design}
								variant={app.mode}
								width={size.width}
								height={size.height}
							/>
						</div>
						<figcaption>{modeLabel(app.mode)}</figcaption>
					</figure>
				{/if}
			</div>
			{#if zoom > 1}
				<p class="pan-hint">{t().createPage.panHint}</p>
			{/if}
		</div>
	</section>

	<aside class="create-panel">
		<div class="create-sections">
			{#each sections as section (section.id)}
				<div class="create-section" class:open={openSection === section.id}>
					<button
						class="section-head"
						type="button"
						aria-expanded={openSection === section.id}
						onclick={() => (openSection = section.id)}
					>
						<span class="section-label">{section.label}</span>
						<span class="section-summary">{section.summary}</span>
						<span class="section-chevron" class:open={openSection === section.id}>
							<Icon name="chevron-down" />
						</span>
					</button>

					{#if openSection === section.id}
						<div class="section-body">
							{#if section.id === 'device'}
								<div class="device-grid">
									{#each DEVICE_PRESETS as d (d.id)}
										<button
											type="button"
											class="device-card"
											aria-pressed={deviceId === d.id}
											onclick={() => (deviceId = d.id)}
										>
											<b>{d.label[app.lang]}</b>
											<span>{d.width}×{d.height}</span>
										</button>
									{/each}
									<button
										type="button"
										class="device-card"
										aria-pressed={deviceId === 'custom'}
										onclick={() => (deviceId = 'custom')}
									>
										<b>{t().createPage.custom}</b>
										<span>{clampSide(customWidth)}×{clampSide(customHeight)}</span>
									</button>
								</div>
								{#if deviceId === 'custom'}
									<div class="custom-size">
										<label>
											{t().createPage.width}
											<input
												type="number"
												min="320"
												max="7680"
												bind:value={customWidth}
												onchange={() => (customWidth = clampSide(customWidth))}
											/>
										</label>
										<label>
											{t().createPage.height}
											<input
												type="number"
												min="320"
												max="7680"
												bind:value={customHeight}
												onchange={() => (customHeight = clampSide(customHeight))}
											/>
										</label>
										<span>{t().createPage.px}</span>
									</div>
								{/if}
							{:else if section.id === 'pattern'}
								<div class="pattern-grid">
									{#each featured as p (p.id)}
										<button
											type="button"
											class="pattern-card"
											aria-pressed={app.design.pattern === p.id}
											onclick={() => choosePattern(p.id)}
										>
											<span class="pattern-thumb">
												<Wallpaper
													design={{ ...app.design, pattern: p.id, params: {} }}
													variant="light"
													width={240}
													height={240}
													cover
												/>
											</span>
											<span>{p.name}</span>
										</button>
									{/each}
								</div>
								<button
									class="see-all"
									type="button"
									aria-haspopup="dialog"
									aria-expanded={pickerOpen}
									onclick={() => (pickerOpen = true)}
								>
									{t().studio.picker.seeAll} ({PATTERN_LIST.length})
								</button>
								{#each Object.entries(schema) as [key, def] (key)}
									{#if def.type === 'number'}
										{@const value = Number(app.design.params[key] ?? def.default)}
										<div class="param-row">
											<label for="param-{key}">
												{paramLabel(key)}
												<b>{paramDisplay(key, value)}</b>
											</label>
											<input
												id="param-{key}"
												type="range"
												min={def.min}
												max={def.max}
												step={def.step}
												{value}
												aria-label={paramLabel(key)}
												oninput={(e) => setParam(key, Number(e.currentTarget.value))}
											/>
										</div>
									{:else}
										<div class="param-row">
											<span class="param-label">{paramLabel(key)}</span>
											<div class="segmented" role="group" aria-label={paramLabel(key)}>
												{#each def.options as option (option)}
													<button
														type="button"
														aria-pressed={(app.design.params[key] ?? def.default) === option}
														onclick={() => setParam(key, option)}
													>
														{(t().createPage.choices as Record<string, string>)[option] ?? option}
													</button>
												{/each}
											</div>
										</div>
									{/if}
								{/each}
								<div class="seed-row">
									<label for="seedInput">{t().studio.seedLabel}</label>
									<input
										id="seedInput"
										type="text"
										inputmode="numeric"
										value={app.design.seed}
										onchange={(e) =>
											(app.design = {
												...app.design,
												seed: e.currentTarget.value.trim() || app.design.seed
											})}
									/>
								</div>
							{:else if section.id === 'color'}
								<div class="palette-grid">
									{#each PALETTES as pal (pal.id)}
										<button
											type="button"
											class="palette-card"
											aria-pressed={!app.design.colors && app.design.paletteId === pal.id}
											aria-label={pal.name[app.lang]}
											onclick={() => choosePalette(pal.id)}
										>
											<span class="palette-strip">
												{#each pal.colors as c (c)}<i style="background:#{c}"></i>{/each}
											</span>
											<span>{pal.name[app.lang]}</span>
										</button>
									{/each}
								</div>
								<div class="harmony-row">
									<div class="harmony-select">
										<button
											type="button"
											class="harmony-btn"
											aria-haspopup="listbox"
											aria-expanded={harmonyOpen}
											aria-label={t().createPage.harmony}
											onclick={() => (harmonyOpen = !harmonyOpen)}
										>
											{t().createPage.harmonies[harmony]}
											<Icon name="chevron-down" />
										</button>
										{#if harmonyOpen}
											<div class="harmony-list" role="listbox" aria-label={t().createPage.harmony}>
												{#each HARMONIES as h (h)}
													<button
														type="button"
														role="option"
														aria-selected={harmony === h}
														onclick={() => {
															harmony = h;
															harmonyOpen = false;
														}}
													>
														{t().createPage.harmonies[h]}
													</button>
												{/each}
											</div>
										{/if}
									</div>
									<button type="button" class="random-palette" onclick={randomPalette}>
										<Icon name="shuffle" />
										{t().createPage.randomPalette}
									</button>
								</div>
								<div class="slots" role="group" aria-label={t().createPage.slots}>
									{#each colors as c, i (i)}
										<button
											type="button"
											class="slot"
											style="background:#{c}"
											aria-pressed={selectedSlot === i}
											aria-label="{t().createPage.slot} {i + 1}: #{c}"
											onclick={() => (selectedSlot = i)}
										></button>
									{/each}
								</div>
								<div class="slot-editor">
									<input
										type="color"
										value="#{colors[selectedSlot]}"
										aria-label="{t().createPage.slot} {selectedSlot + 1}"
										oninput={(e) => setSlotColor(e.currentTarget.value)}
									/>
									<label>
										{t().createPage.hex}
										<input
											type="text"
											value={colors[selectedSlot]}
											maxlength="6"
											spellcheck="false"
											onchange={(e) => setSlotColor(e.currentTarget.value)}
										/>
									</label>
								</div>
							{:else}
								<div class="param-row">
									<span class="param-label">{t().createPage.format}</span>
									<div class="segmented" role="group" aria-label={t().createPage.format}>
										{#each ['png', 'svg'] as f (f)}
											<button
												type="button"
												aria-pressed={format === f}
												onclick={() => (format = f as 'png' | 'svg')}
											>
												{f.toUpperCase()}
											</button>
										{/each}
									</div>
								</div>
								<div class="param-row">
									<span class="param-label">{t().createPage.variant}</span>
									<div class="segmented" role="group" aria-label={t().createPage.variant}>
										{#each ['light', 'dark'] as v (v)}
											<button
												type="button"
												aria-pressed={exportVariant === v}
												onclick={() => (exportVariant = v as Variant)}
											>
												{v === 'dark' ? t().studio.dark : t().studio.light}
											</button>
										{/each}
									</div>
								</div>
								<p class="export-note">
									{deviceLabel} · {size.width}×{size.height}
									{t().createPage.px} · {format.toUpperCase()}
								</p>
							{/if}
						</div>
					{/if}
				</div>
			{/each}
		</div>
		<div class="create-footer">
			<button type="button" class="btn-random" onclick={randomSeed}>
				<Icon name="shuffle" />
				{t().createPage.random}
			</button>
			<button type="button" class="btn-download" onclick={download}>
				<Icon name="download" />
				{t().createPage.download}
				{format.toUpperCase()}
			</button>
		</div>
	</aside>
</div>

<PatternPicker
	bind:open={pickerOpen}
	patterns={PATTERN_LIST}
	design={app.design}
	onselect={choosePattern}
/>

<style>
	.create {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 380px;
		gap: 24px;
		padding: 16px var(--gutter) 20px;
		height: calc(100dvh - 84px);
		box-sizing: border-box;
	}
	.create-stage {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		min-height: 0;
	}
	.create-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
	}
	.zoom-group {
		display: flex;
		align-items: center;
		gap: 4px;
		background: var(--surface);
		border: 2px solid #14101f;
		padding: 3px;
	}
	.zoom-group button {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--text);
		font-weight: 800;
		display: grid;
		place-items: center;
		cursor: pointer;
	}
	.zoom-group .zoom-value {
		min-width: 64px;
		font-variant-numeric: tabular-nums;
	}
	.create-modes {
		margin-left: auto;
	}
	.create-canvas {
		position: relative;
		flex: 1;
		min-height: 0;
		background: #f0f0f0;
		border: 2px solid #14101f;
		overflow: hidden;
		display: grid;
		place-items: center;
		touch-action: pan-y;
	}
	:global([data-theme='dark']) .create-canvas {
		background: #1c1a2b;
		border-color: #fff6dc;
	}
	.create-sheets {
		display: flex;
		gap: 32px;
		align-items: flex-start;
		justify-content: center;
		width: 100%;
		margin-inline: auto;
	}
	.create-canvas.zoomed {
		cursor: grab;
		touch-action: none;
	}
	.create-canvas.zoomed:active {
		cursor: grabbing;
	}
	.pan-hint {
		position: absolute;
		left: 50%;
		bottom: 14px;
		transform: translateX(-50%);
		margin: 0;
		padding: 8px 14px;
		border: 2px solid #14101f;
		background: #fff6dc;
		color: #14101f;
		font-size: 12.5px;
		font-weight: 800;
		white-space: nowrap;
		pointer-events: none;
		box-shadow: 4px 4px 0 #14101f;
	}
	.create-sheet {
		margin: 0;
	}
	.sheet-frame {
		border: 3px solid #14101f;
		box-shadow: 8px 8px 0 #14101f;
		overflow: hidden;
		background: #fff;
	}
	:global([data-theme='dark']) .sheet-frame {
		border-color: #fff6dc;
		box-shadow: 8px 8px 0 #fff6dc;
	}
	.create-sheet figcaption {
		margin-top: 12px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #14101f;
	}
	:global([data-theme='dark']) .create-sheet figcaption {
		color: #fff6dc;
	}
	.create-panel {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: #fff;
		border: 2px solid #14101f;
		color: #14101f;
	}
	:global([data-theme='dark']) .create-panel {
		background: #17142a;
		border-color: #fff6dc;
		color: #fff6dc;
	}
	.create-sections {
		overflow-y: auto;
		flex: 1;
		min-height: 0;
	}
	.create-section + .create-section {
		border-top: 1.5px solid #14101f;
	}
	:global([data-theme='dark']) .create-section + .create-section {
		border-top-color: #fff6dc;
	}
	.section-head {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 56px;
		padding: 10px 16px;
		border: 0;
		background: transparent;
		color: inherit;
		cursor: pointer;
		text-align: left;
	}
	.section-label {
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	.section-summary {
		margin-left: auto;
		font-size: 13px;
		color: #6d6884;
		font-weight: 700;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.section-chevron {
		display: grid;
		place-items: center;
		transition: transform 0.2s ease;
	}
	.section-chevron.open {
		transform: rotate(180deg);
	}
	.section-body {
		padding: 4px 16px 20px;
	}
	.device-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.device-card {
		border: 2px solid #14101f;
		background: transparent;
		color: inherit;
		padding: 10px;
		text-align: left;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-height: 56px;
	}
	.device-card span {
		font-size: 12.5px;
		color: #6d6884;
		font-weight: 700;
	}
	.device-card[aria-pressed='true'],
	.pattern-card[aria-pressed='true'],
	.palette-card[aria-pressed='true'] {
		background: #f2cc8f;
		box-shadow: 4px 4px 0 #14101f;
		color: #14101f;
	}
	.custom-size {
		display: flex;
		align-items: end;
		gap: 10px;
		margin-top: 14px;
	}
	.custom-size label,
	.seed-row label,
	.slot-editor label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.custom-size input,
	.seed-row input,
	.slot-editor input[type='text'] {
		width: 110px;
		min-height: 44px;
		border: 2px solid #14101f;
		padding: 8px 10px;
		font: inherit;
		font-weight: 700;
		background: transparent;
		color: inherit;
		box-sizing: border-box;
	}
	.pattern-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
	}
	.pattern-card {
		border: 2px solid #14101f;
		background: transparent;
		color: inherit;
		padding: 6px;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-weight: 800;
		font-size: 13px;
	}
	.pattern-thumb {
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		border: 1.5px solid #14101f;
	}
	.see-all {
		width: 100%;
		margin-top: 10px;
		min-height: 44px;
		border: 2px dashed #14101f;
		background: transparent;
		color: inherit;
		font-weight: 800;
		cursor: pointer;
	}
	.param-row {
		margin-top: 16px;
	}
	.param-row label,
	.param-label {
		display: flex;
		justify-content: space-between;
		font-size: 13.5px;
		font-weight: 700;
		margin-bottom: 8px;
	}
	.param-row input[type='range'] {
		width: 100%;
		accent-color: #14101f;
		min-height: 32px;
	}
	.segmented {
		display: flex;
		border: 2px solid #14101f;
	}
	.segmented button {
		flex: 1;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: inherit;
		font-weight: 800;
		cursor: pointer;
	}
	.segmented button[aria-pressed='true'] {
		background: #14101f;
		color: #fff;
	}
	.seed-row {
		display: flex;
		align-items: end;
		gap: 10px;
		margin-top: 18px;
	}
	.palette-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
	}
	.palette-card {
		border: 2px solid #14101f;
		background: transparent;
		color: inherit;
		padding: 5px;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 11.5px;
		font-weight: 800;
		min-height: 64px;
	}
	.palette-strip {
		display: flex;
		height: 26px;
		border: 1.5px solid #14101f;
		overflow: hidden;
	}
	.palette-strip i {
		flex: 1;
	}
	.harmony-row {
		display: flex;
		gap: 8px;
		margin-top: 14px;
	}
	.harmony-select {
		position: relative;
		flex: 1;
	}
	.harmony-btn,
	.random-palette {
		width: 100%;
		min-height: 44px;
		border: 2px solid #14101f;
		background: transparent;
		color: inherit;
		font-weight: 800;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 8px 10px;
	}
	.random-palette {
		flex: 1;
	}
	.harmony-list {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(100% + 6px);
		z-index: 20;
		background: #fff;
		border: 2px solid #14101f;
		box-shadow: 6px 6px 0 #14101f;
		display: flex;
		flex-direction: column;
	}
	.harmony-list button {
		min-height: 44px;
		border: 0;
		background: transparent;
		color: #14101f;
		font-weight: 700;
		text-align: left;
		padding: 8px 12px;
		cursor: pointer;
	}
	.harmony-list button[aria-selected='true'] {
		background: #f2cc8f;
	}
	.slots {
		display: flex;
		margin-top: 16px;
		border: 2px solid #14101f;
		overflow: hidden;
	}
	.slot {
		flex: 1;
		height: 48px;
		border: 0;
		border-right: 1.5px solid #14101f;
		cursor: pointer;
		padding: 0;
	}
	.slot:last-child {
		border-right: 0;
	}
	.slot[aria-pressed='true'] {
		box-shadow:
			inset 0 0 0 3px #fff,
			inset 0 0 0 6px #14101f;
	}
	.slot-editor {
		display: flex;
		align-items: end;
		gap: 12px;
		margin-top: 14px;
	}
	.slot-editor input[type='color'] {
		width: 56px;
		height: 44px;
		border: 2px solid #14101f;
		padding: 2px;
		background: transparent;
		cursor: pointer;
	}
	.export-note {
		font-size: 13px;
		font-weight: 700;
		color: #6d6884;
		margin: 16px 0 0;
	}
	.create-footer {
		display: flex;
		gap: 12px;
		padding: 14px 16px;
		border-top: 2px solid #14101f;
	}
	:global([data-theme='dark']) .create-footer {
		border-top-color: #fff6dc;
	}
	.btn-random,
	.btn-download {
		flex: 1;
		min-height: 52px;
		border: 2px solid #14101f;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	.btn-random {
		background: #fff;
		color: #14101f;
		box-shadow: 5px 5px 0 #14101f;
	}
	.btn-download {
		background: #f2787a;
		color: #14101f;
		box-shadow: 5px 5px 0 #14101f;
	}
	:global([data-theme='dark']) .device-card,
	:global([data-theme='dark']) .pattern-card,
	:global([data-theme='dark']) .palette-card,
	:global([data-theme='dark']) .see-all,
	:global([data-theme='dark']) .segmented,
	:global([data-theme='dark']) .harmony-btn,
	:global([data-theme='dark']) .random-palette,
	:global([data-theme='dark']) .slots,
	:global([data-theme='dark']) .custom-size input,
	:global([data-theme='dark']) .seed-row input,
	:global([data-theme='dark']) .slot-editor input {
		border-color: #fff6dc;
	}
	:global([data-theme='dark']) .segmented button[aria-pressed='true'] {
		background: #fff6dc;
		color: #14101f;
	}
	@media (max-width: 900px) {
		.create {
			grid-template-columns: 1fr;
			height: auto;
			padding-bottom: 28px;
		}
		.create-canvas {
			height: 54dvh;
			flex: none;
		}
		.create-panel {
			min-height: 0;
		}
		.create-sections {
			overflow: visible;
		}
		.create-footer {
			position: sticky;
			bottom: 0;
			background: inherit;
		}
	}
	@media (max-width: 480px) {
		.create {
			padding-inline: 12px;
			gap: 16px;
		}
		.create-toolbar {
			align-items: stretch;
		}
		.create-modes {
			margin-left: 0;
			flex: 1;
		}
		.palette-grid {
			grid-template-columns: repeat(3, 1fr);
		}
		.pattern-grid {
			grid-template-columns: repeat(2, 1fr);
		}
		.create-sheets {
			gap: 16px;
		}
		.custom-size {
			flex-wrap: wrap;
		}
	}
</style>
