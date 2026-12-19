<script lang="ts">
	import { onMount } from 'svelte';
	import Wallpaper from './Wallpaper.svelte';
	import Icon from './Icon.svelte';
	import PatternPicker from './PatternPicker.svelte';
	import PalettePicker from './PalettePicker.svelte';
	import { app, t } from '#lib/state.svelte.ts';
	import {
		PATTERN_LIST,
		downloadName,
		ensurePattern,
		patternMeta,
		renderDesign,
		type Mode
	} from '#lib/design.ts';
	import { featuredIdsForSession, featuredPatterns } from '#lib/pattern-picker.ts';
	import { PALETTES, featuredPalettes } from '#lib/palettes.ts';

	const DEVICES = {
		phone: { width: 720, height: 1560 },
		tablet: { width: 1200, height: 1600 },
		desktop: { width: 1920, height: 1200 }
	} as const;
	type Device = keyof typeof DEVICES;
	let device = $state<Device>('phone');
	let zoom = $state(100);
	let copied = $state(false);
	let downloading = $state(false);
	let downloadError = $state(false);
	let pickerOpen = $state(false);
	let palettePickerOpen = $state(false);
	let clockDate = $state('');
	let clockTime = $state('');
	let tilt = $state('');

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
		const onKey = (e: KeyboardEvent) => {
			if (pickerOpen || palettePickerOpen) return;
			const el = e.target as HTMLElement;
			if (!el.closest('#studio')) return;
			// Slider (input range) tidak memakai huruf: R/L/D tetap hidup saat
			// slider fokus sesudah digeser. Hanya isian teks yang dikecualikan.
			if (el.closest('input:not([type="range"]),textarea,select,[contenteditable]')) return;
			if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
			const k = e.key.toLowerCase();
			if (k === 'r') randomSeed();
			else if (k === 'l') app.mode = app.mode === 'dark' ? 'light' : 'dark';
			else if (k === 'd') download();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	const size = $derived(DEVICES[device]);
	// Schema slider dari metadata ringan; modul pola dimuat per kebutuhan.
	const schema = $derived(patternMeta(app.design.pattern)?.params ?? {});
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
	const layerMax = $derived(layerDef?.type === 'number' ? layerDef.max : 0);

	// Panel kiri selalu 4 baris: unggulan diundi acak sekali per sesi (di
	// klien, sesudah mount, agar tidak bentrok dengan hasil prerender) dan
	// sama dengan unggulan Create; pola terpilih selalu ikut.
	let featuredBase = $state<string[] | undefined>(undefined);
	onMount(() => {
		featuredBase = featuredIdsForSession(PATTERN_LIST);
	});
	const featured = $derived(featuredPatterns(PATTERN_LIST, app.design.pattern, 4, featuredBase));
	// Panel menampilkan 12 palet; terpilih di luar 12 tetap ikut tampil.
	const shownPalettes = $derived(featuredPalettes(app.design.paletteId));
	function choosePalette(id: string) {
		app.design = { ...app.design, paletteId: id };
		palettePickerOpen = false;
	}
	function choosePattern(id: string) {
		app.design = { ...app.design, pattern: id, params: {} };
		pickerOpen = false;
	}
	function randomSeed() {
		app.design = { ...app.design, seed: String(Math.floor(10000 + Math.random() * 90000)) };
	}
	// Zoom pratinjau ikut ekspor: isi SVG diskalakan dari tengah persis
	// seperti .wall-zoom di layar, viewport SVG memotong sisanya.
	function applyZoom(svg: string, width: number, height: number, zoomPct: number): string {
		if (zoomPct <= 100) return svg;
		const open = svg.indexOf('>');
		const close = svg.lastIndexOf('</svg>');
		if (open < 0 || close < 0) return svg;
		const z = zoomPct / 100;
		return (
			svg.slice(0, open + 1) +
			`<g transform="translate(${width / 2} ${height / 2}) scale(${z}) translate(${-width / 2} ${-height / 2})">` +
			svg.slice(open + 1, close) +
			'</g></svg>'
		);
	}
	async function download() {
		if (downloading) return;
		downloading = true;
		downloadError = false;
		// Snapshot: ganti desain/mode/zoom di tengah jeda tidak mengubah
		// pasangan berkas yang sedang diunduh. Bandingkan mengunduh kedua
		// varian (label tombol menyebutnya), bukan terang diam-diam.
		const design = app.design;
		const { width, height } = size;
		const zoomPct = zoom;
		const variants: ('light' | 'dark')[] = app.mode === 'compare' ? ['light', 'dark'] : [app.mode];
		try {
			// Modul pola mungkin belum termuat (baru dipilih): tunggu chunk-nya.
			await ensurePattern(design.pattern);
			for (const [i, variant] of variants.entries()) {
				if (i > 0) await new Promise((r) => setTimeout(r, 700));
				const svg = applyZoom(renderDesign(design, variant, width, height), width, height, zoomPct);
				const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
				const a = document.createElement('a');
				a.href = url;
				a.download =
					downloadName(design, variant, width, height).replace(/\.svg$/, '') +
					(zoomPct > 100 ? `-zoom-${zoomPct}pct.svg` : '.svg');
				document.body.append(a);
				a.click();
				a.remove();
				setTimeout(() => URL.revokeObjectURL(url), 4000);
			}
		} catch {
			downloadError = true;
		} finally {
			downloading = false;
		}
	}
	async function copySeed() {
		try {
			await navigator.clipboard.writeText(app.design.seed);
			copied = true;
			setTimeout(() => (copied = false), 1600);
		} catch {
			copied = false;
		}
	}
	function onTilt(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = (e.clientX - r.left) / r.width - 0.5;
		const y = (e.clientY - r.top) / r.height - 0.5;
		tilt = `transform: rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`;
	}
	const modes: Mode[] = ['light', 'dark', 'compare'];
	const modeLabel = (m: Mode) =>
		m === 'light' ? t().studio.light : m === 'dark' ? t().studio.dark : t().studio.compare;
	// Label tombol menyebut varian yang benar-benar diunduh.
	const downloadLabel = $derived(
		app.mode === 'compare'
			? `${t().studio.download} · ${t().studio.light} + ${t().studio.dark}`
			: `${t().studio.download} · ${modeLabel(app.mode)}`
	);
</script>

<!-- tabindex -1: tujuan fokus klik kartu Galeri/Jelajahi. -->
<div class="studio" id="studio" tabindex="-1" role="region" aria-label={t().studio.title}>
	<div class="studio-top">
		<span class="dots" aria-hidden="true">
			<i style="background:var(--coral)"></i><i style="background:var(--yellow)"></i><i
				style="background:var(--teal)"
			></i>
		</span>
		<span class="title">{t().studio.title}</span>
		<div
			class="mode-switch"
			role="group"
			aria-label={t().studio.modeLabel}
			style="margin-left:auto"
		>
			{#each modes as m (m)}
				<button type="button" aria-pressed={app.mode === m} onclick={() => (app.mode = m)}>
					{#if m === 'light'}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.4"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<circle cx="12" cy="12" r="4" /><path
								d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
							/>
						</svg>
					{:else if m === 'dark'}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.4"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z" />
						</svg>
					{:else}
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.4"
							stroke-linecap="round"
							aria-hidden="true"
						>
							<rect x="3" y="5" width="18" height="14" rx="2" /><path d="M12 5v14" />
						</svg>
					{/if}
					{modeLabel(m)}
				</button>
			{/each}
		</div>
		<div
			class="device-switch"
			role="group"
			aria-label={t().studio.deviceLabel}
			style="margin-left:0"
		>
			{#each Object.keys(DEVICES) as d (d)}
				<button type="button" aria-pressed={device === d} onclick={() => (device = d as Device)}>
					{t().studio.devices[d as Device]}
				</button>
			{/each}
		</div>
	</div>

	<div class="studio-grid">
		<div class="panel">
			<h4>{t().studio.pattern}</h4>
			<div class="pat-list">
				{#each featured as p (p.id)}
					<button
						class="pat-btn"
						type="button"
						aria-pressed={app.design.pattern === p.id}
						onclick={() => choosePattern(p.id)}
					>
						<span class="mini">
							<Wallpaper
								design={{
									...app.design,
									pattern: p.id,
									params: p.thumbParams ?? {},
									effects: undefined
								}}
								variant="light"
								width={152}
								height={152}
							/>
						</span>
						{p.name}
					</button>
				{/each}
				<button
					class="pat-all"
					type="button"
					aria-haspopup="dialog"
					aria-expanded={pickerOpen}
					onclick={() => (pickerOpen = true)}
				>
					{t().studio.picker.seeAll} ({PATTERN_LIST.length})
				</button>
			</div>
			<h4 style="margin-top:20px">{t().studio.palette}</h4>
			<div class="pal-list">
				{#each shownPalettes as pal (pal.id)}
					<button
						class="pal-btn"
						type="button"
						aria-pressed={app.design.paletteId === pal.id}
						onclick={() => choosePalette(pal.id)}
					>
						<span class="bars">
							{#each pal.colors as c (c)}<i style="background:#{c}"></i>{/each}
						</span>
						{pal.name[app.lang]}
					</button>
				{/each}
			</div>
			<button
				class="pat-all pal-all"
				type="button"
				aria-haspopup="dialog"
				aria-expanded={palettePickerOpen}
				onclick={() => (palettePickerOpen = true)}
			>
				{t().studio.palettePicker.seeAll} ({PALETTES.length})
			</button>
		</div>

		<div class="stage-panel">
			<div class="stage">
				<div
					class="device {device}"
					style={tilt}
					onpointermove={onTilt}
					onpointerleave={() => (tilt = '')}
					role="presentation"
				>
					<div class="screen">
						<div class="wall">
							{#if app.mode === 'compare'}
								<div class="wall-zoom" style="transform:scale({zoom / 100})">
									<Wallpaper design={app.design} variant="light" {...size} />
								</div>
								<div class="split-dark">
									<div class="wall-zoom" style="transform:scale({zoom / 100})">
										<Wallpaper design={app.design} variant="dark" {...size} />
									</div>
								</div>
								<div class="split-line" data-label={t().studio.compare}></div>
							{:else}
								<div class="wall-zoom" style="transform:scale({zoom / 100})">
									<Wallpaper design={app.design} variant={app.mode} {...size} />
								</div>
							{/if}
						</div>
						<div class="notch" aria-hidden="true"></div>
						<div class="lock" class:on-dark={app.mode === 'dark'} aria-hidden="true">
							<div class="d">{clockDate}</div>
							<div class="t">{clockTime}</div>
						</div>
					</div>
				</div>
			</div>
			<p class="stage-cap">
				{t().studio.exportLabel} <b>{size.width} × {size.height} px</b> · {modeLabel(
					app.mode
				)}{#if zoom > 100}
					· {t().studio.zoom} <b>{zoom}%</b>{/if} · {t().studio.exportNote}
			</p>
		</div>

		<div class="panel meta-panel">
			<div class="seed-big">
				<div class="lab2">{t().studio.seedLabel}</div>
				<div class="val">{app.design.seed}</div>
				<button type="button" onclick={copySeed}>
					{copied ? t().studio.seedCopied : t().studio.copySeed}
				</button>
			</div>
			<div>
				{#if layerKey && layerDef?.type === 'number'}
					<div class="slider-row">
						<label for="layersRange">
							{layerKey === 'layers' ? t().studio.layers : layerKey}
							<b>
								{layerKey === 'layers' && layerValue >= layerMax
									? t().studio.layersAll
									: layerValue}
							</b>
						</label>
						<input
							id="layersRange"
							type="range"
							min={layerDef.min}
							max={layerDef.max}
							step={layerDef.step}
							value={layerValue}
							aria-label={t().studio.layersAria}
							oninput={(e) =>
								(app.design = {
									...app.design,
									params: { ...app.design.params, [layerKey]: Number(e.currentTarget.value) }
								})}
						/>
					</div>
				{/if}
				<div class="slider-row">
					<label for="zoomRange">{t().studio.zoom} <b>{zoom}%</b></label>
					<input
						id="zoomRange"
						type="range"
						min="100"
						max="170"
						step="5"
						bind:value={zoom}
						aria-label={t().studio.zoomAria}
					/>
				</div>
			</div>
			<div class="actions">
				<div class="btn-row2">
					<button class="btn-acak" type="button" aria-keyshortcuts="r" onclick={randomSeed}>
						<Icon name="shuffle" />
						{t().studio.random}
					</button>
				</div>
				<button
					class="btn-dl"
					type="button"
					aria-keyshortcuts="d"
					disabled={downloading}
					onclick={download}
				>
					<Icon name="download" />
					{downloadLabel}
				</button>
				{#if downloadError}
					<p class="dl-error" role="alert">{t().studio.downloadError}</p>
				{/if}
				<p class="shortcut-hint">
					<kbd>R</kbd>
					{t().studio.random} · <kbd>L</kbd>
					{t().studio.light}/{t().studio.dark} · <kbd>D</kbd>
					{t().studio.download}
				</p>
			</div>
		</div>
	</div>
</div>

<PatternPicker
	bind:open={pickerOpen}
	patterns={PATTERN_LIST}
	design={app.design}
	onselect={choosePattern}
/>

<PalettePicker
	bind:open={palettePickerOpen}
	selected={app.design.paletteId}
	onselect={choosePalette}
/>

<style>
	.pat-all {
		width: 100%;
		padding: 10px 12px;
		border: 1.5px dashed var(--line);
		border-radius: 14px;
		background: transparent;
		color: var(--text);
		font-weight: 800;
		font-size: 14px;
	}
	.pal-all {
		margin-top: 8px;
	}
	.pal-list {
		max-height: 300px; /* 7 baris utuh: 7×36 + 6×8 celah */
		overflow-y: auto;
		padding-right: 6px;
		scrollbar-width: thin;
		scrollbar-color: var(--line) transparent;
	}
	.pal-list::-webkit-scrollbar {
		width: 6px;
	}
	.pal-list::-webkit-scrollbar-thumb {
		background: var(--line);
		border-radius: 99px;
	}
	.pal-list::-webkit-scrollbar-track {
		background: transparent;
	}
	.wall-zoom {
		position: absolute;
		inset: 0;
	}
	/* Fokus programatik dari kartu Galeri/Jelajahi: tanpa outline raksasa
	   mengelilingi seluruh Studio; label region tetap dibaca screen reader. */
	.studio:focus-visible {
		outline: none;
	}
	.btn-dl:disabled {
		opacity: 0.55;
		cursor: wait;
	}
	.dl-error {
		margin: 10px 0 0;
		font-size: 13px;
		font-weight: 700;
		color: #c22e2e;
	}
	:global([data-theme='dark']) .dl-error {
		color: #ff9d9d;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .dl-error {
			color: #ff9d9d;
		}
	}
	.shortcut-hint {
		margin: 12px 0 0;
		font-size: 12.5px;
		font-weight: 700;
		color: var(--muted);
		text-align: center;
	}
	.shortcut-hint kbd {
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 11px;
		padding: 1px 6px;
		border: 1px solid var(--line);
		border-bottom-width: 2px;
		border-radius: 6px;
		background: var(--surface);
		color: var(--text);
	}
	/* Ponsel sentuh murni tidak punya keyboard: petunjuknya hanya noise. */
	@media (hover: none) and (pointer: coarse) {
		.shortcut-hint {
			display: none;
		}
	}
</style>
