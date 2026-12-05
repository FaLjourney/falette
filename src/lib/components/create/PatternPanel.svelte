<script lang="ts">
	import { onMount } from 'svelte';
	import type { ParamValue, PatternModule } from '#lib/engine/types.ts';
	import type { Translate } from '#lib/i18n/index.ts';
	import type { Language } from '../../../params/lang';
	import type { CompleteDesign } from './complete';
	import ParamControl from './ParamControl.svelte';
	import PatternTile from './PatternTile.svelte';
	import {
		createQuietScheduler,
		renderThumbnail,
		TILE_MEDIA,
		TILE_SIZES,
		tileAspect,
		tileParams,
		type TileAspect
	} from './thumbnails';

	interface Props {
		t: Translate;
		lang: Language;
		design: CompleteDesign | null;
		pattern: PatternModule | null;
		patterns: readonly PatternModule[];
		/** Whether the panel is on screen; tiles render only then (ENG-07). */
		active: boolean;
		/** The website theme picks the variant of the tiles (answer 18 a). */
		dark: boolean;
		onselect: (pattern: PatternModule) => void;
		onparam: (key: string, value: ParamValue, live: boolean) => void;
	}

	let { t, lang, design, pattern, patterns, active, dark, onselect, onparam }: Props = $props();

	let aspect = $state<TileAspect>('4:3');
	/** The picture of each tile by pattern ID. */
	let tiles = $state<Record<string, string>>({});

	// Only what a tile shows: a change of params leaves the tiles as they are (PAT-03).
	const tileKey = $derived(
		design === null ? null : `${design.seed} ${design.palette.join('.')} ${design.background}`
	);

	// Reads the props when it runs, two quiet frames after the last change (ENG-07).
	const scheduler = createQuietScheduler(() => {
		if (design === null) return;
		const variant = dark ? 'dark' : 'light';
		const size = TILE_SIZES[aspect];
		const next: Record<string, string> = {};
		for (const tile of patterns) {
			next[tile.id] = renderThumbnail({
				design,
				pattern: tile,
				params: tileParams(tile),
				variant,
				size
			});
		}
		tiles = next;
	});

	$effect(() => {
		// Every value the tiles depend on, so a change of any of them renders them again.
		void [tileKey, aspect, dark, patterns];
		if (active && tileKey !== null) scheduler.schedule();
		else scheduler.cancel();
	});

	onMount(() => {
		const queries = {
			desktop: matchMedia(TILE_MEDIA.desktop),
			short: matchMedia(TILE_MEDIA.short),
			tablet: matchMedia(TILE_MEDIA.tablet)
		};
		const update = () =>
			(aspect = tileAspect({
				desktop: queries.desktop.matches,
				short: queries.short.matches,
				tablet: queries.tablet.matches
			}));
		update();
		for (const query of Object.values(queries)) query.addEventListener('change', update);
		return () => {
			for (const query of Object.values(queries)) query.removeEventListener('change', update);
			scheduler.cancel();
		};
	});
</script>

<!-- The Pattern row and sheet (PRD 8.1, PAT-01 to PAT-03): four tiles, then the params of the
     selected pattern right below them. -->
{#if design !== null && pattern !== null}
	<div class="panel">
		<div class="tiles" role="radiogroup" aria-label={t('create.section.pattern')}>
			{#each patterns as tile (tile.id)}
				<PatternTile
					name={tile.name}
					selected={tile.id === pattern.id}
					{aspect}
					size={TILE_SIZES[aspect]}
					src={tiles[tile.id] ?? null}
					onselect={() => onselect(tile)}
				/>
			{/each}
		</div>
		<div class="params">
			{#each Object.entries(pattern.params) as [key, def] (`${pattern.id}.${key}`)}
				<ParamControl
					{t}
					{lang}
					pattern={pattern.id}
					{key}
					{def}
					value={design.params[key] ?? def.default}
					onchange={(value, live) => onparam(key, value, live)}
				/>
			{/each}
		</div>
	</div>
{/if}

<style>
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--space-2);
	}

	.params {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	@media (min-width: 1024px) {
		.panel {
			gap: var(--space-4);
		}
	}
</style>
