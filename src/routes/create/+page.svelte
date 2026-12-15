<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PatternPicker from '#lib/components/PatternPicker.svelte';
	import Wallpaper from '#lib/components/Wallpaper.svelte';
	import {
		DEVICE_CATEGORIES,
		DEVICE_PRESETS,
		HARMONIES,
		backgroundInfo,
		clampSide,
		createStateHash,
		detectScreen,
		harmonyColors,
		overlayCategory,
		parseCreateHash,
		pngTooLarge,
		slotPair,
		smallerSize,
		svgCode,
		type DeviceCategory,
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
	let sheetSection = $state<Section | null>(null);
	let deviceId = $state('desk-fhd');
	let deviceCategory = $state<DeviceCategory | 'custom'>('desktop');
	let detectedId = $state<string | null>(null);
	let thisScreen = $state<{ width: number; height: number } | null>(null);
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
	let now = $state(new Date());
	let codePretty = $state(true);
	let copied = $state<'link' | 'code' | null>(null);
	let manualLink = $state('');
	let processing = $state(false);
	let exportError = $state(false);
	let failScale = $state(1);

	const preset = $derived(DEVICE_PRESETS.find((d) => d.id === deviceId));
	const size = $derived(
		deviceId === 'custom'
			? { width: clampSide(customWidth), height: clampSide(customHeight) }
			: deviceId === 'this-screen' && thisScreen
				? thisScreen
				: { width: preset?.width ?? 1920, height: preset?.height ?? 1080 }
	);
	const deviceLabel = $derived(
		deviceId === 'custom'
			? t().createPage.custom
			: deviceId === 'this-screen'
				? t().createPage.thisScreen
				: (preset?.label[app.lang] ?? '')
	);
	const category = $derived(preset?.category ?? overlayCategory(size.width, size.height));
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
	const bgMode = $derived(app.design.background ? 'manual' : 'auto');
	const bgWarn = $derived(
		bgMode === 'manual' &&
			(backgroundInfo(colors, app.design.background!, 'light').tooSimilar ||
				backgroundInfo(colors, app.design.background!, 'dark').tooSimilar)
	);
	const tooLarge = $derived(format === 'png' && pngTooLarge(size.width, size.height));
	const codeText = $derived(
		svgCode(renderDesign(app.design, exportVariant, size.width, size.height), codePretty)
	);
	const clock = $derived.by(() => {
		const locale = app.lang === 'id' ? 'id-ID' : 'en-US';
		const time = new Intl.DateTimeFormat(locale, {
			hour: 'numeric',
			minute: '2-digit',
			hour12: false
		}).format(now);
		const date = new Intl.DateTimeFormat(locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long'
		}).format(now);
		return { time, date };
	});

	const sheet = $derived.by(() => {
		const pad = 28;
		const labelH = 28;
		const gap = app.mode === 'compare' ? 48 : 0;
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

	function applyHash() {
		const parsed = parseCreateHash(window.location.hash);
		if (parsed.pattern && PATTERNS[parsed.pattern]) app.design.pattern = parsed.pattern;
		if (parsed.paletteId && PALETTES.some((p) => p.id === parsed.paletteId))
			app.design.paletteId = parsed.paletteId;
		if (parsed.seed) app.design.seed = parsed.seed;
		if (parsed.params) app.design.params = parsed.params;
		if (parsed.colors) app.design.colors = parsed.colors;
		if (parsed.background)
			app.design.background = parsed.background === 'auto' ? undefined : parsed.background;
		if (parsed.mode) app.mode = parsed.mode;
		if (parsed.deviceId) {
			deviceId = parsed.deviceId;
			const p = DEVICE_PRESETS.find((d) => d.id === deviceId);
			deviceCategory = p?.category ?? 'custom';
		}
		if (parsed.width) customWidth = parsed.width;
		if (parsed.height) customHeight = parsed.height;
		return parsed;
	}

	onMount(() => {
		const hadHash = window.location.hash.length > 1;
		const parsed = applyHash();
		if (!hadHash) {
			// Seed acak tiap kunjungan + deteksi layar (DEV-03, Lampiran B).
			app.design.seed = String(Math.floor(10000 + Math.random() * 90000));
		}
		if (!parsed.deviceId) {
			const det = detectScreen(
				window.screen.width,
				window.screen.height,
				window.devicePixelRatio || 1
			);
			deviceCategory = det.category;
			if (det.presetId) {
				deviceId = det.presetId;
				detectedId = det.presetId;
			} else {
				thisScreen = { width: det.width, height: det.height };
				deviceId = 'this-screen';
				detectedId = 'this-screen';
			}
		}
		exportVariant = app.mode === 'dark' ? 'dark' : 'light';
		ready = true;
		const tick = () => {
			now = new Date();
		};
		const timer = setInterval(tick, 1000);
		const onHash = () => applyHash();
		window.addEventListener('hashchange', onHash);
		const onKey = (e: KeyboardEvent) => {
			const el = e.target as HTMLElement;
			if (
				e.key.toLowerCase() === 'r' &&
				!/INPUT|TEXTAREA|SELECT/.test(el.tagName) &&
				!el.isContentEditable
			)
				randomSeed();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			clearInterval(timer);
			window.removeEventListener('hashchange', onHash);
			window.removeEventListener('keydown', onKey);
		};
	});

	$effect(() => {
		const hash = createStateHash({
			pattern: app.design.pattern,
			paletteId: app.design.paletteId,
			seed: app.design.seed,
			params: app.design.params,
			colors: app.design.colors,
			background: app.design.background,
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
		selectedSlot = 0;
	}
	function randomPalette() {
		app.design = {
			...app.design,
			colors: harmonyColors(harmony, Math.random() * 360, colors.length)
		};
	}
	function setSlotColor(hex: string) {
		const clean = hex.replace('#', '').toLowerCase();
		if (!/^[0-9a-f]{6}$/.test(clean)) return;
		const next = [...colors];
		next[selectedSlot] = clean;
		app.design = { ...app.design, colors: next };
	}
	function addSlot() {
		if (colors.length >= 5) return;
		app.design = { ...app.design, colors: [...colors, colors[colors.length - 1]] };
		selectedSlot = colors.length;
	}
	function removeSlot() {
		if (colors.length <= 1) return;
		const next = colors.filter((_, i) => i !== selectedSlot);
		app.design = { ...app.design, colors: next };
		selectedSlot = Math.min(selectedSlot, next.length - 1);
	}
	function setBackground(hex: string) {
		const clean = hex.replace('#', '').toLowerCase();
		if (/^[0-9a-f]{6}$/.test(clean)) app.design = { ...app.design, background: clean };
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
	async function downloadPng(width: number, height: number) {
		processing = true;
		exportError = false;
		try {
			const svg = renderDesign(app.design, exportVariant, width, height);
			const img = new Image();
			const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
			await new Promise<void>((resolvePromise, reject) => {
				img.onload = () => resolvePromise();
				img.onerror = () => reject(new Error('svg load'));
				img.src = url;
			});
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('no ctx');
			ctx.drawImage(img, 0, 0, width, height);
			URL.revokeObjectURL(url);
			const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
			if (!blob) throw new Error('toBlob null');
			saveBlob(blob, downloadName(app.design, exportVariant, width, height, 'png'));
		} catch {
			exportError = true;
			failScale *= Math.sqrt(0.5);
		} finally {
			processing = false;
		}
	}
	function downloadSvg() {
		const svg = renderDesign(app.design, exportVariant, size.width, size.height);
		saveBlob(
			new Blob([svg], { type: 'image/svg+xml' }),
			downloadName(app.design, exportVariant, size.width, size.height, 'svg')
		);
	}
	async function download() {
		if (processing || tooLarge) return;
		if (format === 'svg') downloadSvg();
		else await downloadPng(size.width, size.height);
	}
	async function copyText(text: string, kind: 'link' | 'code') {
		try {
			await navigator.clipboard.writeText(text);
			copied = kind;
			manualLink = '';
			setTimeout(() => (copied = null), 2000);
		} catch {
			if (kind === 'link') manualLink = text;
		}
	}
	const sections = $derived([
		{
			id: 'device' as Section,
			label: t().createPage.device,
			summary:
				deviceId === 'custom' || deviceId === 'this-screen'
					? `${size.width}×${size.height}`
					: `${deviceLabel} · ${size.width}×${size.height}`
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

{#snippet clockOverlay(variant: Variant)}
	<div class="clock clock-{category}" class:on-dark={variant === 'dark'} aria-hidden="true">
		{#if category === 'phone' || category === 'tablet'}
			<div class="clock-status"><span>{clock.time}</span><span class="clock-dots">●●●○</span></div>
			<div class="clock-date">{clock.date}</div>
			<div class="clock-time">{clock.time}</div>
			<div class="clock-home"></div>
		{:else}
			<div class="clock-date">{clock.date}</div>
			<div class="clock-time">{clock.time}</div>
		{/if}
	</div>
{/snippet}

{#snippet sectionBody(id: Section)}
	{#if id === 'device'}
		<div class="segmented wrap-seg" role="group" aria-label={t().createPage.device}>
			{#each DEVICE_CATEGORIES as c (c)}
				<button
					type="button"
					aria-pressed={deviceCategory === c}
					onclick={() => {
						deviceCategory = c;
						if (c === 'custom') deviceId = 'custom';
					}}
				>
					{c === 'custom' ? t().createPage.custom : t().createPage.categories[c]}
				</button>
			{/each}
		</div>
		{#if deviceCategory === 'custom'}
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
				<button
					type="button"
					class="swap-btn"
					aria-label={t().createPage.swapOrientation}
					title={t().createPage.swapOrientation}
					onclick={() => ([customWidth, customHeight] = [customHeight, customWidth])}
				>
					⇄
				</button>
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
		{:else}
			<div class="device-grid">
				{#if detectedId === 'this-screen' && thisScreen}
					<button
						type="button"
						class="device-card"
						aria-pressed={deviceId === 'this-screen'}
						onclick={() => (deviceId = 'this-screen')}
					>
						<b>{t().createPage.thisScreen} · {t().createPage.detected}</b>
						<span title={t().createPage.detectedHint}>{thisScreen.width}×{thisScreen.height}</span>
					</button>
				{/if}
				{#each DEVICE_PRESETS.filter((d) => d.category === deviceCategory) as d (d.id)}
					<button
						type="button"
						class="device-card"
						aria-pressed={deviceId === d.id}
						onclick={() => (deviceId = d.id)}
					>
						<b>{d.label[app.lang]}{detectedId === d.id ? ` · ${t().createPage.detected}` : ''}</b>
						<span title={detectedId === d.id ? t().createPage.detectedHint : undefined}>
							{d.width}×{d.height}
						</span>
					</button>
				{/each}
			</div>
		{/if}
	{:else if id === 'pattern'}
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
							height={300}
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
					<label for="param-{key}">{paramLabel(key)}<b>{paramDisplay(key, value)}</b></label>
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
					(app.design = { ...app.design, seed: e.currentTarget.value.trim() || app.design.seed })}
			/>
		</div>
	{:else if id === 'color'}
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
				{@const pair = slotPair(c)}
				<button
					type="button"
					class="slot"
					style="background:linear-gradient(to bottom right, {pair.light} 50%, {pair.dark} 50%)"
					aria-pressed={selectedSlot === i}
					aria-label="{t().createPage.slot} {i + 1}: #{c}"
					onclick={() => (selectedSlot = i)}
				></button>
			{/each}
			{#if colors.length < 5}
				<button
					type="button"
					class="slot-add"
					aria-label={t().createPage.addSlot}
					onclick={addSlot}
				>
					<Icon name="plus" />
				</button>
			{/if}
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
			{#if colors.length > 1}
				<button type="button" class="remove-slot" onclick={removeSlot}>
					{t().createPage.removeSlot}
				</button>
			{/if}
		</div>
		<div class="param-row">
			<span class="param-label">{t().createPage.background}</span>
			<div class="segmented" role="group" aria-label={t().createPage.background}>
				<button
					type="button"
					aria-pressed={bgMode === 'auto'}
					onclick={() => (app.design = { ...app.design, background: undefined })}
				>
					{t().createPage.bgAuto}
				</button>
				<button
					type="button"
					aria-pressed={bgMode === 'manual'}
					onclick={() =>
						(app.design = {
							...app.design,
							background: app.design.background ?? colors[0]
						})}
				>
					{t().createPage.bgManual}
				</button>
			</div>
		</div>
		{#if bgMode === 'manual'}
			<div class="slot-editor">
				<input
					type="color"
					value="#{app.design.background}"
					aria-label={t().createPage.background}
					oninput={(e) => setBackground(e.currentTarget.value)}
				/>
				<label>
					{t().createPage.hex}
					<input
						type="text"
						value={app.design.background}
						maxlength="6"
						spellcheck="false"
						onchange={(e) => setBackground(e.currentTarget.value)}
					/>
				</label>
			</div>
			{#if bgWarn}<p class="bg-warning" role="alert">{t().createPage.bgWarning}</p>{/if}
		{/if}
	{:else}
		<div class="param-row">
			<span class="param-label">{t().createPage.format}</span>
			<div class="segmented" role="group" aria-label={t().createPage.format}>
				{#each ['png', 'svg'] as f (f)}
					<button
						type="button"
						aria-pressed={format === f}
						onclick={() => {
							format = f as 'png' | 'svg';
							exportError = false;
						}}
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
		{#if tooLarge || exportError}
			{@const small = exportError
				? {
						width: Math.floor(size.width * failScale),
						height: Math.floor(size.height * failScale)
					}
				: smallerSize(size.width, size.height)}
			<div class="export-alert" role="alert">
				<b>
					{exportError
						? t().createPage.exportFailed
						: t()
								.createPage.pngTooLarge.replace('{w}', String(size.width))
								.replace('{h}', String(size.height))}
				</b>
				<p>{exportError ? t().createPage.exportFailedBody : t().createPage.pngTooLargeBody}</p>
				<div class="alert-actions">
					{#if Math.min(small.width, small.height) >= 320}
						<button type="button" onclick={() => downloadPng(small.width, small.height)}>
							{t().createPage.downloadSmaller} ({small.width}×{small.height})
						</button>
					{/if}
					<button type="button" onclick={downloadSvg}>{t().createPage.downloadSvg}</button>
				</div>
			</div>
		{/if}
		<div class="param-row">
			<span class="param-label">{t().createPage.svgCode}</span>
			<div class="segmented" role="group" aria-label={t().createPage.svgCode}>
				<button type="button" aria-pressed={codePretty} onclick={() => (codePretty = true)}>
					{t().createPage.pretty}
				</button>
				<button type="button" aria-pressed={!codePretty} onclick={() => (codePretty = false)}>
					{t().createPage.compact}
				</button>
			</div>
			<textarea class="code-box" readonly rows="5" value={codeText}></textarea>
			<button type="button" class="wide-btn" onclick={() => copyText(codeText, 'code')}>
				{copied === 'code' ? t().createPage.copied : t().createPage.copyCode}
			</button>
		</div>
		<div class="param-row">
			<span class="param-label">{t().createPage.share}</span>
			<button
				type="button"
				class="wide-btn"
				onclick={() => copyText(`${location.origin}${location.pathname}${location.hash}`, 'link')}
			>
				{copied === 'link' ? t().createPage.copied : t().createPage.copyLink}
			</button>
			{#if manualLink}
				<label class="manual-link">
					{t().createPage.copyLinkManual}
					<input
						type="text"
						readonly
						value={manualLink}
						onfocus={(e) => e.currentTarget.select()}
					/>
				</label>
			{/if}
		</div>
	{/if}
{/snippet}

<svelte:head>
	<title>{t().createPage.title}</title>
	<meta name="description" content={t().createPage.description} />
</svelte:head>

<div class="create" class:sheet-open={sheetSection !== null}>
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
							exportVariant = m === 'dark' ? 'dark' : 'light';
						}}
					>
						{#if m === 'light'}<Icon name="sun" />{:else if m === 'dark'}<Icon name="moon" />{/if}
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
				{#each app.mode === 'compare' ? (['light', 'dark'] as Variant[]) : [app.mode as Variant] as variant (variant)}
					<figure class="create-sheet">
						<div class="sheet-frame" style="width:{sheet.w}px;height:{sheet.h}px">
							<Wallpaper design={app.design} {variant} width={size.width} height={size.height} />
							{@render clockOverlay(variant)}
						</div>
						<figcaption class:hidden={zoom > 1}>
							{variant === 'dark' ? t().studio.dark : t().studio.light}
						</figcaption>
					</figure>
				{/each}
			</div>
			{#if zoom > 1}
				{#each app.mode === 'compare' ? (['light', 'dark'] as Variant[]) : [app.mode as Variant] as variant (variant)}
					<span class="zoom-label" class:right={variant === 'dark'}>
						{variant === 'dark' ? t().studio.dark : t().studio.light}
					</span>
				{/each}
				<p class="pan-hint">{t().createPage.panHint}</p>
			{/if}
		</div>

		<div class="summary-bar">
			{#each sections as section (section.id)}
				<button
					type="button"
					class="summary-card"
					aria-haspopup="dialog"
					aria-expanded={sheetSection === section.id}
					onclick={() => (sheetSection = section.id)}
				>
					<span class="summary-visual">
						{#if section.id === 'color'}
							<span class="summary-strip">
								{#each colors as c (c)}<i style="background:#{c}"></i>{/each}
							</span>
						{:else if section.id === 'pattern'}
							<Wallpaper
								design={app.design}
								variant="light"
								width={168}
								height={102}
								cover
								align="bottom"
							/>
						{:else if section.id === 'device'}
							<span class="summary-device" style="aspect-ratio:{size.width}/{size.height}"></span>
						{:else}
							<b>{format.toUpperCase()}</b>
						{/if}
					</span>
					<b>{section.label}</b>
					<span>{section.summary}</span>
				</button>
			{/each}
		</div>
		<div class="create-footer mobile-footer">
			<button type="button" class="btn-random" onclick={randomSeed}>
				<Icon name="shuffle" />{t().createPage.random}
			</button>
			<button
				type="button"
				class="btn-download"
				disabled={processing || tooLarge}
				aria-disabled={processing || tooLarge}
				onclick={download}
			>
				<Icon name="download" />
				{processing
					? t().createPage.processing
					: `${t().createPage.download} ${format.toUpperCase()}`}
			</button>
		</div>
	</section>

	<aside class="create-panel">
		<div class="create-sections">
			{#each sections as section (section.id)}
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
			{/each}
			<div class="section-body">{@render sectionBody(openSection)}</div>
		</div>
		<div class="create-footer">
			<button type="button" class="btn-random" onclick={randomSeed}>
				<Icon name="shuffle" />{t().createPage.random}
			</button>
			<button
				type="button"
				class="btn-download"
				disabled={processing || tooLarge}
				aria-disabled={processing || tooLarge}
				onclick={download}
			>
				<Icon name="download" />
				{processing
					? t().createPage.processing
					: `${t().createPage.download} ${format.toUpperCase()}`}
			</button>
		</div>
	</aside>
</div>

{#if sheetSection}
	{@const active = sections.find((s) => s.id === sheetSection)!}
	<div class="sheet-backdrop" role="presentation" onclick={() => (sheetSection = null)}></div>
	<div class="bottom-sheet" role="dialog" aria-modal="true" aria-label={active.label}>
		<div class="sheet-handle"></div>
		<div class="sheet-head">
			<b>{active.label}</b>
			<button type="button" onclick={() => (sheetSection = null)}>{t().createPage.done}</button>
		</div>
		<div class="sheet-body">{@render sectionBody(active.id)}</div>
	</div>
{/if}

<PatternPicker
	bind:open={pickerOpen}
	patterns={PATTERN_LIST}
	design={app.design}
	onselect={choosePattern}
/>

<style>
	/* Create gaya lama Swiss-Memphis utuh: token --old-* ter-scope Create di
	   app.css, radius hanya 0/999, bayangan keras 4/6/10px. Tanpa token Home. */
	.create {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		gap: 0;
		height: calc(100dvh - 72px);
		box-sizing: border-box;
		background: var(--old-bg);
		color: var(--old-body);
		font-family: Inter, Helvetica, Arial, sans-serif;
	}
	.create button,
	.create input,
	.create textarea {
		font-family: inherit;
		border-radius: 0;
	}
	.create-stage {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		background: var(--old-bg);
	}
	/* Toolbar di luar panel: zoom kiri, mode Terang/Gelap/Bandingkan kanan. */
	.create-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		padding: 14px 20px;
		background: var(--old-surface);
		border-bottom: 1px solid var(--old-border);
	}
	.zoom-group {
		display: flex;
		align-items: stretch;
		background: var(--old-surface);
		border: 2px solid var(--old-strong);
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.zoom-group button {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font-weight: 800;
		display: grid;
		place-items: center;
		cursor: pointer;
	}
	.zoom-group button:hover {
		background: var(--old-sunken);
	}
	.zoom-group .zoom-value {
		min-width: 64px;
		border-inline: 1px solid var(--old-border);
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.create .mode-switch {
		margin-left: auto;
		display: flex;
		gap: 0;
		padding: 0;
		background: var(--old-surface);
		border: 2px solid var(--old-strong);
		border-radius: 0;
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.create .mode-switch button {
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--old-text);
		padding: 0 14px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		white-space: nowrap;
	}
	.create .mode-switch button + button {
		border-left: 1px solid var(--old-border);
	}
	.create .mode-switch button:hover {
		background: var(--old-sunken);
	}
	.create .mode-switch button[aria-pressed='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
	}
	.create .mode-switch button :global(.icon) {
		width: 14px;
		height: 14px;
	}
	/* Kanvas: sunken, padding 28, jarak antar-lembar 48. */
	.create-canvas {
		position: relative;
		flex: 1;
		min-height: 0;
		background: var(--old-sunken);
		overflow: hidden;
		display: grid;
		place-items: center;
		padding: 28px;
		box-sizing: border-box;
		touch-action: pan-y;
	}
	.create-sheets {
		display: flex;
		gap: 48px;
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
		top: 14px;
		transform: translateX(-50%);
		margin: 0;
		padding: 8px 14px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.create-sheet {
		margin: 0;
	}
	.sheet-frame {
		position: relative;
		border: 3px solid var(--old-strong);
		box-shadow: 10px 10px 0 var(--old-shadow);
		overflow: hidden;
		background: #fff;
		container-type: inline-size;
	}
	.create-sheet figcaption {
		margin-top: 14px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
	}
	.create-sheet figcaption.hidden {
		visibility: hidden;
	}
	.zoom-label {
		position: absolute;
		left: 16px;
		bottom: 14px;
		z-index: 2;
		padding: 6px 10px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		pointer-events: none;
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.zoom-label.right {
		left: auto;
		right: 16px;
	}
	.clock {
		position: absolute;
		inset: 0;
		color: #000;
		pointer-events: none;
		font-family: Inter, Helvetica, Arial, sans-serif;
	}
	.clock.on-dark {
		color: #fff;
	}
	.clock-status {
		display: flex;
		justify-content: space-between;
		padding: 4% 7%;
		font-size: clamp(10px, 2.2cqw, 15px);
		font-weight: 800;
	}
	.clock-phone .clock-date,
	.clock-tablet .clock-date {
		text-align: center;
		margin-top: 8%;
		padding-inline: 4%;
		font-weight: 700;
		font-size: clamp(9px, 3cqw, 20px);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.clock-phone .clock-time,
	.clock-tablet .clock-time {
		text-align: center;
		font-size: clamp(40px, 14cqw, 92px);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
	.clock-home {
		position: absolute;
		left: 50%;
		bottom: 2.5%;
		transform: translateX(-50%);
		width: 36%;
		height: 5px;
		border-radius: 999px;
		background: currentColor;
		opacity: 0.85;
	}
	.clock-laptop .clock-date,
	.clock-desktop .clock-date {
		position: absolute;
		left: 6%;
		bottom: 16%;
		max-width: 88%;
		font-weight: 700;
		font-size: clamp(10px, 2.4cqw, 22px);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.clock-laptop .clock-time,
	.clock-desktop .clock-time {
		position: absolute;
		left: 6%;
		bottom: 5%;
		font-size: clamp(36px, 9cqw, 96px);
		font-weight: 800;
		line-height: 1;
	}
	/* Panel 360: akordeon kepala 56, ringkasan selalu terlihat. */
	.create-panel {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--old-surface);
		border-left: 3px solid var(--old-strong);
		color: var(--old-body);
	}
	.create-sections {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}
	.section-head {
		position: sticky;
		top: 0;
		z-index: 2;
		flex: none;
		width: 100%;
		height: 56px;
		min-height: 56px;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 16px;
		border: 0;
		border-bottom: 1px solid var(--old-border);
		background: var(--old-surface);
		color: var(--old-text);
		cursor: pointer;
		text-align: left;
		box-sizing: border-box;
	}
	.section-head:hover {
		background: var(--old-sunken);
	}
	.section-head[aria-expanded='true'] {
		background: var(--old-sunken);
		box-shadow: inset 6px 0 0 var(--old-selected);
	}
	.section-label {
		flex: none;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.section-summary {
		margin-left: auto;
		min-width: 0;
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 12px;
		color: var(--old-muted);
		font-weight: 700;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.section-chevron {
		flex: none;
		display: grid;
		place-items: center;
		transition: transform 0.2s ease;
	}
	.section-chevron.open {
		transform: rotate(180deg);
	}
	.section-body {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 20px 16px 24px;
		scrollbar-width: thin;
		scrollbar-color: var(--old-strong) var(--old-sunken);
	}
	/* FRAME kartu pola/palet/preset/ringkasan: siku, border hitam,
	   terpilih kuning #feca57 (grape di gelap), bayangan keras. */
	.device-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin-top: 14px;
	}
	.device-card,
	.pattern-card,
	.palette-card,
	.summary-card {
		border: 2px solid var(--old-strong);
		border-radius: 0;
		background: var(--old-surface);
		color: var(--old-text);
		box-shadow: 4px 4px 0 var(--old-shadow);
		cursor: pointer;
		transition:
			transform 0.12s ease,
			box-shadow 0.12s ease,
			background-color 0.12s ease;
	}
	.device-card:hover,
	.pattern-card:hover,
	.palette-card:hover,
	.summary-card:hover {
		transform: translate(-2px, -2px);
		box-shadow: 6px 6px 0 var(--old-shadow);
	}
	.device-card[aria-pressed='true'],
	.pattern-card[aria-pressed='true'],
	.palette-card[aria-pressed='true'],
	.summary-card[aria-expanded='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
		transform: translate(-2px, -2px);
		box-shadow: 6px 6px 0 var(--old-shadow);
	}
	.device-card {
		padding: 10px;
		text-align: left;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-height: 56px;
		font-size: 13px;
	}
	.device-card span {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 12px;
		color: var(--old-muted);
		font-weight: 700;
	}
	.device-card[aria-pressed='true'] span {
		color: inherit;
		opacity: 0.75;
	}
	.custom-size {
		display: flex;
		align-items: end;
		gap: 10px;
		margin-top: 14px;
		flex-wrap: wrap;
	}
	.custom-size label,
	.seed-row label,
	.slot-editor label,
	.manual-link {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
	}
	.custom-size input,
	.seed-row input,
	.slot-editor input[type='text'],
	.manual-link input {
		width: 110px;
		min-height: 44px;
		border: 2px solid var(--old-control);
		border-radius: 0;
		padding: 8px 10px;
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 14px;
		font-weight: 700;
		background: var(--old-surface);
		color: var(--old-text);
		box-sizing: border-box;
	}
	.swap-btn {
		min-width: 44px;
		min-height: 44px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		box-shadow: 4px 4px 0 var(--old-shadow);
		font-size: 18px;
		cursor: pointer;
	}
	.swap-btn:hover {
		background: var(--old-blue);
		color: #000;
	}
	.pattern-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 10px;
	}
	.pattern-card {
		padding: 5px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-weight: 800;
		font-size: 12px;
		text-align: left;
	}
	.pattern-thumb {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border: 1px solid var(--old-border);
		border-radius: 0;
		background: var(--old-sunken);
	}
	.see-all,
	.wide-btn {
		width: 100%;
		margin-top: 14px;
		min-height: 44px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		box-shadow: 4px 4px 0 var(--old-shadow);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.see-all {
		border-style: dashed;
	}
	.see-all:hover {
		background: var(--old-mint);
		color: #000;
	}
	.wide-btn:hover {
		background: var(--old-blue);
		color: #000;
	}
	.param-row {
		margin-top: 18px;
	}
	.param-row label,
	.param-label {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
		margin-bottom: 8px;
	}
	.param-row label b {
		padding: 2px 8px;
		border: 1px solid var(--old-border);
		background: var(--old-sunken);
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 12px;
		letter-spacing: normal;
	}
	/* Slider gaya lama: track hitam, thumb lingkaran hitam. */
	.param-row input[type='range'] {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 44px;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}
	.param-row input[type='range']::-webkit-slider-runnable-track {
		height: 4px;
		background: var(--old-strong);
		border-radius: 0;
	}
	.param-row input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 22px;
		height: 22px;
		margin-top: -9px;
		border: 3px solid var(--old-surface);
		border-radius: 999px;
		background: var(--old-strong);
		box-shadow: 0 0 0 2px var(--old-strong);
	}
	.param-row input[type='range']::-moz-range-track {
		height: 4px;
		background: var(--old-strong);
		border-radius: 0;
	}
	.param-row input[type='range']::-moz-range-progress {
		height: 4px;
		background: var(--old-strong);
	}
	.param-row input[type='range']::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border: 3px solid var(--old-surface);
		border-radius: 999px;
		background: var(--old-strong);
		box-shadow: 0 0 0 2px var(--old-strong);
	}
	.segmented {
		display: flex;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.segmented.wrap-seg {
		flex-wrap: wrap;
	}
	.segmented button {
		flex: 1;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		padding: 6px 4px;
	}
	.segmented button + button {
		border-left: 1px solid var(--old-border);
	}
	.segmented button:hover {
		background: var(--old-sunken);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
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
		gap: 10px;
	}
	.palette-card {
		padding: 5px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 11px;
		font-weight: 800;
		min-height: 64px;
		text-align: left;
	}
	.palette-card > span:last-child {
		max-width: 100%;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.palette-strip {
		display: flex;
		height: 26px;
		border: 1px solid var(--old-border);
		border-radius: 0;
		overflow: hidden;
	}
	.palette-strip i {
		flex: 1;
	}
	.palette-strip i + i {
		border-left: 1px solid var(--old-border);
	}
	.harmony-row {
		display: flex;
		gap: 10px;
		margin-top: 16px;
	}
	.harmony-select {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	.harmony-btn,
	.random-palette {
		width: 100%;
		min-height: 44px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		box-shadow: 4px 4px 0 var(--old-shadow);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 8px 10px;
	}
	.random-palette {
		flex: 1;
		background: var(--old-blue);
		color: #000;
	}
	.harmony-btn:hover {
		background: var(--old-sunken);
	}
	.random-palette:hover {
		background: var(--old-mint);
	}
	.harmony-list {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(100% + 8px);
		z-index: 20;
		background: var(--old-surface);
		border: 2px solid var(--old-strong);
		box-shadow: 6px 6px 0 var(--old-shadow);
		display: flex;
		flex-direction: column;
	}
	.harmony-list button {
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-align: left;
		padding: 8px 12px;
		cursor: pointer;
	}
	.harmony-list button:hover {
		background: var(--old-sunken);
	}
	.harmony-list button[aria-selected='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
	}
	.slots {
		display: flex;
		margin-top: 18px;
		border: 2px solid var(--old-strong);
		box-shadow: 4px 4px 0 var(--old-shadow);
		overflow: hidden;
		background: var(--old-surface);
	}
	.slot {
		flex: 1;
		height: 48px;
		min-height: 48px;
		border: 0;
		border-right: 1px solid var(--old-strong);
		cursor: pointer;
		padding: 0;
	}
	.slot:last-child {
		border-right: 0;
	}
	.slot-add {
		width: 48px;
		border: 0;
		background: var(--old-sunken);
		color: var(--old-text);
		cursor: pointer;
		display: grid;
		place-items: center;
	}
	.slot-add:hover {
		background: var(--old-mint);
		color: #000;
	}
	.slot[aria-pressed='true'] {
		box-shadow:
			inset 0 0 0 3px var(--old-surface),
			inset 0 0 0 6px var(--old-strong);
	}
	.slot-editor {
		display: flex;
		align-items: end;
		gap: 12px;
		margin-top: 16px;
		flex-wrap: wrap;
	}
	.slot-editor input[type='color'] {
		width: 56px;
		height: 44px;
		border: 2px solid var(--old-strong);
		border-radius: 0;
		padding: 2px;
		background: var(--old-surface);
		cursor: pointer;
	}
	.remove-slot {
		min-height: 44px;
		border: 2px solid var(--old-strong);
		background: var(--old-coral);
		color: #000;
		box-shadow: 4px 4px 0 var(--old-shadow);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		padding: 8px 12px;
	}
	.bg-warning {
		border: 2px solid var(--old-strong);
		background: var(--old-pink);
		color: #000;
		box-shadow: 4px 4px 0 var(--old-shadow);
		padding: 10px 12px;
		font-size: 13px;
		font-weight: 700;
	}
	.export-note {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 12px;
		font-weight: 700;
		color: var(--old-muted);
		margin: 16px 0 0;
	}
	.export-alert {
		border: 3px solid var(--old-strong);
		box-shadow: 6px 6px 0 var(--old-shadow);
		padding: 14px;
		margin-top: 16px;
		background: var(--old-pink);
		color: #000;
	}
	.export-alert p {
		margin: 6px 0 12px;
		font-size: 13.5px;
	}
	.alert-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.alert-actions button {
		flex: 1;
		min-height: 44px;
		border: 2px solid #000;
		background: #feca57;
		color: #000;
		box-shadow: 4px 4px 0 #000;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		padding: 8px;
	}
	.alert-actions button:last-child {
		background: #48dbfb;
	}
	.code-box {
		width: 100%;
		box-sizing: border-box;
		border: 2px solid var(--old-control);
		border-radius: 0;
		background: var(--old-sunken);
		color: var(--old-text);
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 11px;
		padding: 10px;
		margin-top: 10px;
		resize: vertical;
	}
	.manual-link {
		margin-top: 12px;
	}
	.manual-link input {
		width: 100%;
	}
	/* Acak/Unduh: border 4px, tinggi 52, bayangan 4px. */
	.create-footer {
		display: flex;
		gap: 14px;
		padding: 16px;
		border-top: 2px solid var(--old-strong);
		background: var(--old-surface);
	}
	.btn-random,
	.btn-download {
		flex: 1;
		height: 52px;
		min-height: 52px;
		border: 4px solid var(--old-strong);
		border-radius: 0;
		font-size: 12px;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		box-shadow: 4px 4px 0 var(--old-shadow);
		transition:
			transform 0.12s ease,
			box-shadow 0.12s ease;
	}
	.btn-random {
		background: var(--old-surface);
		color: var(--old-text);
	}
	.btn-random:hover {
		background: var(--old-selected);
		color: var(--old-on-selected);
	}
	.btn-download {
		background: var(--old-coral);
		color: #000;
	}
	.btn-random:hover,
	.btn-download:hover:not(:disabled) {
		transform: translate(-2px, -2px);
		box-shadow: 6px 6px 0 var(--old-shadow);
	}
	.btn-random:active,
	.btn-download:active:not(:disabled) {
		transform: translate(4px, 4px);
		box-shadow: none;
	}
	.btn-download:disabled {
		opacity: 0.45;
		cursor: not-allowed;
		box-shadow: none;
	}
	.summary-bar,
	.mobile-footer {
		display: none;
	}
	.sheet-backdrop {
		display: none;
	}
	@media (max-width: 1023px) {
		.create {
			grid-template-columns: 1fr;
			height: auto;
		}
		.create.sheet-open .create-canvas {
			height: 34dvh;
		}
		.create-canvas {
			height: 52dvh;
			flex: none;
		}
		.create-sheets {
			gap: 24px;
		}
		.create-panel {
			display: none;
		}
		.summary-bar {
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			gap: 10px;
			padding: 14px;
			background: var(--old-surface);
			border-top: 2px solid var(--old-strong);
		}
		.summary-card {
			padding: 8px 6px;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 4px;
			font-size: 11px;
			min-height: 92px;
			text-align: center;
		}
		.summary-card > b {
			font-size: 11px;
			font-weight: 700;
			letter-spacing: 0.08em;
			text-transform: uppercase;
		}
		.summary-card > span:last-child {
			color: var(--old-muted);
			font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
			font-size: 11px;
			font-weight: 700;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			max-width: 100%;
		}
		.summary-card[aria-expanded='true'] > span:last-child {
			color: inherit;
			opacity: 0.75;
		}
		.summary-visual {
			width: 56px;
			height: 34px;
			display: grid;
			place-items: center;
			overflow: hidden;
			border: 1px solid var(--old-border);
			border-radius: 0;
			background: var(--old-sunken);
			font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		}
		.summary-strip {
			display: flex;
			width: 52px;
			height: 20px;
			border-radius: 0;
			overflow: hidden;
		}
		.summary-strip i {
			flex: 1;
		}
		.summary-device {
			display: block;
			height: 30px;
			border: 2px solid currentColor;
			border-radius: 0;
		}
		.mobile-footer {
			display: flex;
			position: sticky;
			bottom: 0;
			z-index: 30;
			padding-bottom: max(16px, env(safe-area-inset-bottom, 0px));
		}
		.sheet-backdrop {
			display: block;
			position: fixed;
			inset: 0;
			background: rgba(0, 0, 0, 0.55);
			z-index: 40;
		}
		/* Bottom sheet ponsel gaya lama: siku, garis atas tebal, bayangan keras. */
		.bottom-sheet {
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			max-height: 62dvh;
			z-index: 41;
			background: var(--old-surface);
			color: var(--old-body);
			font-family: Inter, Helvetica, Arial, sans-serif;
			border-top: 4px solid var(--old-strong);
			box-shadow: 0 -6px 0 var(--old-shadow);
			display: flex;
			flex-direction: column;
		}
		.bottom-sheet button,
		.bottom-sheet input,
		.bottom-sheet textarea {
			font-family: inherit;
			border-radius: 0;
		}
		.sheet-handle {
			width: 48px;
			height: 5px;
			border-radius: 999px;
			background: var(--old-strong);
			margin: 10px auto 4px;
			flex: none;
		}
		.sheet-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			padding: 8px 16px;
			border-bottom: 1px solid var(--old-border);
			text-transform: uppercase;
			letter-spacing: 0.08em;
			font-size: 12px;
			color: var(--old-text);
		}
		.sheet-head button {
			min-height: 44px;
			border: 2px solid var(--old-strong);
			background: var(--old-selected);
			color: var(--old-on-selected);
			box-shadow: 4px 4px 0 var(--old-shadow);
			font-size: 12px;
			font-weight: 700;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			cursor: pointer;
			padding: 0 14px;
		}
		.sheet-body {
			overflow-y: auto;
			padding: 16px 16px 24px;
			scrollbar-width: thin;
			scrollbar-color: var(--old-strong) var(--old-sunken);
		}
	}
	@media (max-width: 640px) {
		.create-canvas {
			height: 38dvh;
			padding: 20px;
		}
		.create.sheet-open .create-canvas {
			height: 30dvh;
		}
		.create-toolbar {
			padding: 12px;
		}
	}
	@media (max-width: 480px) {
		.create-toolbar {
			flex-wrap: nowrap;
			gap: 8px;
		}
		.zoom-group button {
			min-width: 36px;
		}
		.zoom-group .zoom-value {
			min-width: 50px;
			font-size: 12px;
		}
		.create .mode-switch {
			flex: 1;
			min-width: 0;
		}
		.create .mode-switch button {
			flex: 1;
			padding: 0 4px;
			font-size: 11px;
			letter-spacing: 0.02em;
		}
		.create .mode-switch button:nth-child(3) {
			flex: 1.6;
		}
		.create .mode-switch button :global(.icon) {
			display: none;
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
		.summary-bar {
			grid-template-columns: repeat(4, 1fr);
			padding: 12px;
		}
		.create-footer {
			gap: 12px;
			padding-inline: 12px;
		}
	}
</style>
