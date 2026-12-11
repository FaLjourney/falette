<script lang="ts">
	import { onMount } from 'svelte';
	import {
		PALETTES,
		PATTERNS,
		generateSvg,
		paletteById,
		randomSeed
	} from '#lib/generator/index.ts';
	import { studio, type DeviceKind, type StudioMode } from '#lib/state.svelte.ts';
	import WallpaperSvg from './WallpaperSvg.svelte';

	const devices: { id: DeviceKind; label: string; w: number; h: number }[] = [
		{ id: 'ponsel', label: 'Ponsel', w: 450, h: 800 },
		{ id: 'tablet', label: 'Tablet', w: 600, h: 800 },
		{ id: 'desktop', label: 'Desktop', w: 960, h: 600 }
	];
	const modes: { id: StudioMode; label: string }[] = [
		{ id: 'terang', label: 'Terang' },
		{ id: 'gelap', label: 'Gelap' },
		{ id: 'bandingkan', label: 'Bandingkan' }
	];

	const device = $derived(devices.find((d) => d.id === studio.device) ?? devices[0]);
	let compare = $state(50);
	let notice = $state('');
	let tilt = $state({ x: 0, y: 0 });
	let now = $state(new Date());
	let history = $state<string[]>([]);

	const dateLabel = $derived(
		now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
	);
	const timeLabel = $derived(`${now.getHours()}.${String(now.getMinutes()).padStart(2, '0')}`);

	onMount(() => {
		const t = setInterval(() => (now = new Date()), 15000);
		return () => clearInterval(t);
	});

	function snapshot() {
		history = [...history.slice(-19), JSON.stringify({ ...studio })];
	}
	function acak() {
		snapshot();
		studio.seed = randomSeed();
		studio.paletteId = PALETTES[Math.floor(Math.random() * PALETTES.length)].id;
	}
	function undo() {
		const prev = history[history.length - 1];
		if (!prev) return;
		history = history.slice(0, -1);
		Object.assign(studio, JSON.parse(prev));
	}
	async function salin(text: string, pesan: string) {
		try {
			await navigator.clipboard.writeText(text);
			notice = pesan;
		} catch {
			notice = 'Penyalinan tidak tersedia di browser ini.';
		}
	}
	function svgString() {
		return generateSvg({
			seed: studio.seed,
			pattern: studio.pattern,
			palette: paletteById(studio.paletteId),
			mode: studio.mode === 'gelap' ? 'gelap' : 'terang',
			layers: studio.layers,
			width: device.w,
			height: device.h
		});
	}
	function unduhSvg() {
		const blob = new Blob([svgString()], { type: 'image/svg+xml' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `falette-${studio.pattern}-${studio.seed}.svg`;
		a.click();
		URL.revokeObjectURL(url);
		notice = 'SVG diunduh.';
	}
	function onTilt(e: MouseEvent) {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		tilt = {
			x: ((e.clientX - r.left) / r.width - 0.5) * 8,
			y: ((e.clientY - r.top) / r.height - 0.5) * -8
		};
	}
</script>

<section id="studio" class="reveal">
	<div class="wrap">
		<p class="eyebrow">Falette Studio</p>
		<h2>Coba langsung di sini</h2>
		<div class="layout">
			<div class="rail" role="group" aria-label="Pilih pola">
				{#each PATTERNS as p (p.id)}
					<button
						class="pattern-btn"
						aria-pressed={studio.pattern === p.id}
						onclick={() => {
							snapshot();
							studio.pattern = p.id;
						}}
					>
						<span class="thumb">
							<WallpaperSvg
								seed={studio.seed}
								pattern={p.id}
								paletteId={studio.paletteId}
								mode="terang"
								layers={studio.layers}
								width={120}
								height={160}
								label={`Pola ${p.name}`}
							/>
						</span>
						{p.name}
					</button>
				{/each}
			</div>

			<div class="stage">
				<div class="seg" role="group" aria-label="Perangkat">
					{#each devices as d (d.id)}
						<button aria-pressed={studio.device === d.id} onclick={() => (studio.device = d.id)}>
							{d.label}
						</button>
					{/each}
				</div>
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="device"
					class:wide={studio.device === 'desktop'}
					class:tablet={studio.device === 'tablet'}
					style="transform: perspective(900px) rotateY({tilt.x}deg) rotateX({tilt.y}deg) scale({studio.zoom /
						100})"
					onmousemove={onTilt}
					onmouseleave={() => (tilt = { x: 0, y: 0 })}
				>
					{#if studio.mode === 'bandingkan'}
						<div class="compare">
							<WallpaperSvg
								seed={studio.seed}
								pattern={studio.pattern}
								paletteId={studio.paletteId}
								mode="terang"
								layers={studio.layers}
								width={device.w}
								height={device.h}
								label="Wallpaper mode terang"
							/>
							<div class="compare-top" style="clip-path: inset(0 0 0 {compare}%)">
								<WallpaperSvg
									seed={studio.seed}
									pattern={studio.pattern}
									paletteId={studio.paletteId}
									mode="gelap"
									layers={studio.layers}
									width={device.w}
									height={device.h}
									label="Wallpaper mode gelap"
								/>
							</div>
							<div class="clock on-dark"><span>{dateLabel}</span><strong>{timeLabel}</strong></div>
						</div>
						<label class="compare-range">
							<span>Geser perbandingan Terang / Gelap</span>
							<input
								type="range"
								min="0"
								max="100"
								bind:value={compare}
								aria-label="Geser perbandingan Terang dan Gelap"
							/>
						</label>
					{:else}
						<WallpaperSvg
							seed={studio.seed}
							pattern={studio.pattern}
							paletteId={studio.paletteId}
							mode={studio.mode}
							layers={studio.layers}
							width={device.w}
							height={device.h}
						/>
						<div class="clock" class:on-dark={studio.mode === 'gelap'}>
							<span>{dateLabel}</span><strong>{timeLabel}</strong>
						</div>
					{/if}
				</div>
				<div class="seg" role="group" aria-label="Mode wallpaper">
					{#each modes as m (m.id)}
						<button aria-pressed={studio.mode === m.id} onclick={() => (studio.mode = m.id)}>
							{m.label}
						</button>
					{/each}
				</div>
			</div>

			<aside class="panel" aria-label="Pengaturan Studio">
				<label class="field">
					<span>Seed</span>
					<span class="seed-row">
						<input bind:value={studio.seed} aria-label="Seed wallpaper" spellcheck="false" />
						<button class="chip" onclick={() => salin(studio.seed, 'Seed disalin.')}>
							Salin seed
						</button>
					</span>
				</label>
				<label class="field">
					<span>Layers · {studio.layers}</span>
					<input
						type="range"
						min="2"
						max="12"
						bind:value={studio.layers}
						aria-label="Jumlah layers"
					/>
				</label>
				<label class="field">
					<span>Zoom · {studio.zoom}%</span>
					<input
						type="range"
						min="70"
						max="115"
						bind:value={studio.zoom}
						aria-label="Zoom pratinjau"
					/>
				</label>
				<div class="palette-row" role="group" aria-label="Palet warna">
					{#each PALETTES.slice(0, 6) as p (p.id)}
						<button
							class="swatch"
							aria-pressed={studio.paletteId === p.id}
							aria-label={`Palet ${p.name}`}
							title={p.name}
							onclick={() => {
								snapshot();
								studio.paletteId = p.id;
							}}
						>
							{#each p.colors.slice(0, 4) as c (c)}<i style="background:{c}"></i>{/each}
						</button>
					{/each}
				</div>
				<div class="actions">
					<button class="btn" onclick={acak}>Acak</button>
					<button class="btn btn-ghost" onclick={undo} disabled={history.length === 0}>Undo</button>
					<button class="btn btn-ghost" onclick={() => salin(svgString(), 'Kode SVG disalin.')}>
						Salin kode SVG
					</button>
					<button class="btn btn-primary" onclick={unduhSvg}>Unduh SVG</button>
				</div>
				<p class="notice" aria-live="polite">{notice}</p>
				<p class="hint">
					Studio di Home untuk mencoba. Ukuran custom dan ekspor PNG ada di
					<a href="https://falette.vercel.app/create/">halaman Create</a>.
				</p>
			</aside>
		</div>
	</div>
</section>

<style>
	.layout {
		display: grid;
		grid-template-columns: 130px 1fr 300px;
		gap: 1.4rem;
		align-items: start;
		margin-top: 2rem;
	}
	.rail {
		display: grid;
		gap: 0.7rem;
	}
	.pattern-btn {
		display: grid;
		gap: 0.35rem;
		padding: 0.5rem;
		border-radius: 16px;
		border: 2px solid var(--border);
		background: var(--surface);
		color: var(--text);
		font-weight: 800;
	}
	.pattern-btn[aria-pressed='true'] {
		border-color: var(--purple);
		box-shadow: 0 0 0 2px var(--purple);
	}
	.thumb {
		display: block;
		aspect-ratio: 3 / 4;
		border-radius: 10px;
		overflow: hidden;
	}
	.stage {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.4rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 28px;
		box-shadow: var(--shadow);
		overflow: hidden;
	}
	.seg {
		display: inline-flex;
		gap: 0.25rem;
		padding: 0.3rem;
		border-radius: 999px;
		border: 2px solid var(--border);
		background: var(--bg);
		flex-wrap: wrap;
		justify-content: center;
	}
	.seg button {
		min-height: 44px;
		padding: 0.5rem 1rem;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--text);
		font-weight: 800;
	}
	.seg button[aria-pressed='true'] {
		background: var(--purple);
		color: #fff;
	}
	.device {
		position: relative;
		width: min(300px, 78vw);
		aspect-ratio: 9 / 16;
		border-radius: 34px;
		overflow: hidden;
		border: 6px solid var(--ink);
		box-shadow: 10px 10px 0 rgba(27, 20, 48, 0.9);
		transition: transform 0.18s ease;
		background: #fff;
	}
	.device.tablet {
		width: min(360px, 82vw);
		aspect-ratio: 3 / 4;
	}
	.device.wide {
		width: min(520px, 86vw);
		aspect-ratio: 16 / 10;
		border-radius: 18px;
	}
	.compare {
		position: absolute;
		inset: 0;
	}
	.compare-top {
		position: absolute;
		inset: 0;
	}
	.compare-range {
		position: absolute;
		left: 1rem;
		right: 1rem;
		bottom: 0.6rem;
		z-index: 3;
		display: grid;
		font-size: 0.75rem;
		font-weight: 800;
		color: #fff;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.6);
	}
	.compare-range input {
		width: 100%;
		min-height: 44px;
	}
	.clock {
		position: absolute;
		top: 9%;
		left: 0;
		right: 0;
		z-index: 2;
		display: grid;
		justify-items: center;
		color: var(--ink);
		pointer-events: none;
	}
	.clock.on-dark {
		color: #fff;
		text-shadow: 0 2px 14px rgba(0, 0, 0, 0.55);
	}
	.clock span {
		font-weight: 700;
		text-transform: capitalize;
	}
	.clock strong {
		font-family: var(--font-display);
		font-size: 2.6rem;
		line-height: 1;
	}
	.panel {
		display: grid;
		gap: 1.1rem;
		padding: 1.3rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 24px;
		box-shadow: var(--shadow);
	}
	.field {
		display: grid;
		gap: 0.45rem;
		font-weight: 800;
	}
	.field input[type='range'] {
		width: 100%;
		min-height: 44px;
		accent-color: var(--purple);
	}
	.seed-row {
		display: flex;
		gap: 0.5rem;
	}
	.seed-row input {
		flex: 1;
		min-width: 0;
		min-height: 48px;
		padding: 0.6rem 0.8rem;
		border-radius: 12px;
		border: 2px solid var(--border);
		background: var(--bg);
		color: var(--text);
		font-family: var(--font-mono);
	}
	.palette-row {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.55rem;
	}
	.swatch {
		display: flex;
		height: 48px;
		padding: 4px;
		gap: 3px;
		border-radius: 12px;
		border: 2px solid var(--border);
		background: var(--surface);
	}
	.swatch i {
		flex: 1;
		border-radius: 6px;
	}
	.swatch[aria-pressed='true'] {
		border-color: var(--purple);
		box-shadow: 0 0 0 2px var(--purple);
	}
	.actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.notice {
		min-height: 1.4em;
		margin: 0;
		color: var(--muted);
		font-weight: 700;
	}
	.hint {
		margin: 0;
		color: var(--muted);
		font-size: 0.92rem;
	}
	@media (max-width: 980px) {
		.layout {
			grid-template-columns: 1fr;
		}
		.rail {
			grid-template-columns: repeat(4, 1fr);
		}
	}
</style>
