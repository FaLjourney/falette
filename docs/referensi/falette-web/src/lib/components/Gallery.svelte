<script lang="ts">
	import {
		PATTERNS,
		galleryCatalog,
		type PatternId,
		type WallpaperMode
	} from '#lib/generator/index.ts';
	import { loadIntoStudio } from '#lib/state.svelte.ts';
	import WallpaperSvg from './WallpaperSvg.svelte';

	const catalog = galleryCatalog(100);
	let family = $state<PatternId | 'semua'>('semua');
	let modeFilter = $state<WallpaperMode | 'semua'>('semua');
	let shown = $state(24);

	const filtered = $derived(
		catalog.filter(
			(i) =>
				(family === 'semua' || i.pattern === family) &&
				(modeFilter === 'semua' || i.mode === modeFilter)
		)
	);
	const visible = $derived(filtered.slice(0, shown));
</script>

<section id="galeri" class="reveal">
	<div class="wrap">
		<p class="eyebrow">Pola &amp; Galeri</p>
		<h2>Galeri pola</h2>
		<div class="filters">
			<div class="group" role="group" aria-label="Keluarga pola">
				<button
					class="chip"
					aria-pressed={family === 'semua'}
					onclick={() => {
						family = 'semua';
						shown = 24;
					}}
				>
					Semua
				</button>
				{#each PATTERNS as p (p.id)}
					<button
						class="chip"
						aria-pressed={family === p.id}
						onclick={() => {
							family = p.id;
							shown = 24;
						}}
					>
						{p.name}
					</button>
				{/each}
			</div>
			<div class="group" role="group" aria-label="Mode wallpaper">
				<button
					class="chip"
					aria-pressed={modeFilter === 'semua'}
					onclick={() => {
						modeFilter = 'semua';
						shown = 24;
					}}
				>
					Semua mode
				</button>
				<button
					class="chip"
					aria-pressed={modeFilter === 'terang'}
					onclick={() => {
						modeFilter = 'terang';
						shown = 24;
					}}
				>
					Terang
				</button>
				<button
					class="chip"
					aria-pressed={modeFilter === 'gelap'}
					onclick={() => {
						modeFilter = 'gelap';
						shown = 24;
					}}
				>
					Gelap
				</button>
			</div>
		</div>
		<p class="count" aria-live="polite">
			Menampilkan <strong>{visible.length}</strong> dari <strong>{filtered.length}</strong> pola
		</p>
		<div class="grid">
			{#each visible as item (item.seed)}
				<button
					class="card"
					onclick={() =>
						loadIntoStudio({
							pattern: item.pattern,
							paletteId: item.palette.id,
							seed: item.seed,
							mode: item.mode
						})}
					aria-label={`Pakai ${item.patternName} ${item.palette.name} mode ${item.mode} di Studio`}
				>
					<span class="img">
						<WallpaperSvg
							seed={item.seed}
							pattern={item.pattern}
							paletteId={item.palette.id}
							mode={item.mode}
							width={300}
							height={400}
							label={`${item.patternName} · ${item.palette.name}`}
						/>
					</span>
					<span class="meta">
						<strong>{item.patternName} · {item.palette.name}</strong>
						<small>{item.mode === 'terang' ? 'Terang' : 'Gelap'}</small>
					</span>
				</button>
			{/each}
		</div>
		{#if visible.length < filtered.length}
			<div class="more">
				<button class="btn" onclick={() => (shown += 24)}>Muat lagi</button>
			</div>
		{/if}
	</div>
</section>

<style>
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		margin: 1.6rem 0 0.8rem;
	}
	.group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.count {
		color: var(--muted);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		gap: 1.2rem;
	}
	.card {
		display: grid;
		gap: 0.65rem;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--text);
		text-align: left;
	}
	.img {
		display: block;
		aspect-ratio: 3 / 4;
		border-radius: 16px;
		overflow: hidden;
		border: 2px solid var(--border);
		background: #fff;
		transition: transform 0.15s ease;
	}
	.card:hover .img {
		transform: translateY(-3px);
	}
	.meta {
		display: grid;
	}
	.meta small {
		color: var(--muted);
		font-weight: 700;
	}
	.more {
		display: grid;
		justify-items: center;
		margin-top: 2.2rem;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 0.9rem;
		}
	}
</style>
