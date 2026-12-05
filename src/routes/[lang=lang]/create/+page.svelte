<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { onMount, tick, untrack } from 'svelte';
	import Alternates from '#lib/components/Alternates.svelte';
	import ActionBar from '#lib/components/create/ActionBar.svelte';
	import BottomSheet from '#lib/components/create/BottomSheet.svelte';
	import ColorPanel from '#lib/components/create/ColorPanel.svelte';
	import ControlPanel from '#lib/components/create/ControlPanel.svelte';
	import { browserEnvironment, createDesignState } from '#lib/components/create/design.svelte.ts';
	import { createDownload } from '#lib/components/create/download.svelte.ts';
	import ExportMessage from '#lib/components/create/ExportMessage.svelte';
	import LinkNotice from '#lib/components/create/LinkNotice.svelte';
	import Preview from '#lib/components/create/Preview.svelte';
	import SummaryBar from '#lib/components/create/SummaryBar.svelte';
	import { deviceSummary, paletteSummary, type Section } from '#lib/components/create/summary.ts';
	import { createTyping, type Typing } from '#lib/components/create/typing.svelte.ts';
	import { renderVariant } from '#lib/components/create/variants.ts';
	import { exportFileName } from '#lib/export/filename.ts';
	import type { Harmony } from '#lib/palettes/harmony.ts';
	import { deviceSize } from '#lib/presets/detect.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const designState = createDesignState(browserEnvironment());
	const download = createDownload();
	let main: HTMLElement;

	/** The open row of the desktop panel: Pattern when the page opens (AccordionRow). */
	let openRow = $state<Section | null>('pattern');
	/** The part shown in the sheet below 1024 px, or `null` while it is closed. */
	let sheet = $state<Section | null>(null);
	let sheetTakesFocus = $state(false);
	/** Whether the desktop layout is the one on screen; the messages go only in that one. */
	let wide = $state(false);
	let light = $state<string | null>(null);
	/** The harmony of Shuffle palette, kept for the visit and not in the link (plan, answer 12). */
	let harmony = $state<Harmony>('analog');
	/** Whether the on-screen keyboard is open (PRD 8.1); made in the browser only. */
	let typing = $state<Typing | null>(null);
	const typingOpen = $derived(!wide && typing?.open === true);

	const design = $derived(designState.design);
	const size = $derived(design === null ? null : deviceSize(design.device));
	// Plain numbers, so a new seed (a new size object of the same size) does not check again.
	const width = $derived(size?.width ?? null);
	const height = $derived(size?.height ?? null);

	// Until sessions 8 and 10 the view is always side by side, and the export the light variant
	// (PRD 8.7, EXP-04).
	const summaries = $derived<Record<Section, string>>({
		device: design === null ? '' : deviceSummary(design.device, data.t),
		pattern: designState.pattern?.name ?? '',
		color: design === null ? '' : paletteSummary(design.palette, data.t),
		mode: data.t('create.summary.view.pair'),
		export: data.t('create.summary.export', {
			format: 'PNG',
			variant: data.t('create.summary.variant.light')
		})
	});

	const message = $derived(
		download.tooLarge !== null
			? { kind: 'tooLarge' as const, size: download.tooLarge }
			: download.failed
				? { kind: 'failed' as const }
				: null
	);

	// Checked on every change of size; only sizes above 4096 × 4096 probe the canvas (EXP-06).
	$effect(() => {
		if (width !== null && height !== null) download.check({ width, height });
	});

	// A message opens the Export part by itself when it appears, so it is seen (plan, answer 3).
	// Focus stays put. Only the message is tracked: the rows and the sheet can be closed or switched
	// while it shows, and must not open again on their own.
	$effect(() => {
		if (message === null) return;
		untrack(() => {
			openRow = 'export';
			if (!wide && sheet !== 'export') {
				sheetTakesFocus = false;
				sheet = 'export';
			}
		});
	});

	// While typing below 1024 px the page is as tall as the visible part above the keyboard, so the
	// preview shrinks and the sheet stays in view (PRD 8.1, plan answer 7). Set from script: the
	// page may not carry style attributes (CSP).
	$effect(() => {
		const height = typingOpen ? typing?.viewportHeight : null;
		if (height == null) main.style.removeProperty('--viewport-height');
		else main.style.setProperty('--viewport-height', `${height}px`);
	});

	onMount(() => {
		void designState.init();
		typing = createTyping();
		const desktop = matchMedia('(min-width: 1024px)');
		const update = () => (wide = desktop.matches);
		update();
		desktop.addEventListener('change', update);
		return () => {
			desktop.removeEventListener('change', update);
			typing?.destroy();
			designState.destroy();
		};
	});

	// Our own hash writes are shallow navigations and pass here too; only a navigation to another
	// URL needs the writes held back until it has landed (SHR-01).
	beforeNavigate(({ shallow, complete }) => {
		if (shallow) return;
		const release = designState.hold();
		complete.then(release, release);
	});

	// The close button disappears with the box, so focus goes to the page instead of the top.
	function closeNotices() {
		designState.dismissNotices();
		main.focus();
	}

	function toggleRow(section: Section) {
		openRow = openRow === section ? null : section;
	}

	function openSheet(section: Section) {
		sheetTakesFocus = true;
		sheet = section;
	}

	// Focus goes back to the card that opened the sheet, unless it is somewhere else by now. The cards
	// come back in place of the sheet, so they exist only after the next update.
	async function closeSheet() {
		const closed = sheet;
		const inside = document.activeElement?.closest('dialog[aria-labelledby="sheet-title"]') != null;
		sheet = null;
		if (closed === null || !(inside || document.activeElement === document.body)) return;
		await tick();
		main.querySelector<HTMLElement>(`[data-card="${closed}"]`)?.focus();
	}

	function startDownload() {
		const current = design;
		const pattern = designState.pattern;
		if (current === null || pattern === null || size === null) return;
		void download.start({
			svg: () => renderVariant(current, pattern, 'light'),
			size,
			name: exportFileName({
				pattern: current.pattern,
				variant: 'light',
				width: size.width,
				height: size.height,
				seed: current.seed,
				format: 'png'
			})
		});
	}

	/** True when R should type or pick rather than shuffle (PAT-04, docs: Pintasan keyboard). */
	function takesKeys(target: EventTarget | null): boolean {
		if (!(target instanceof Element)) return false;
		if (target.closest('[role="listbox"]')) return true;
		if (target instanceof HTMLInputElement) return !['range', 'color'].includes(target.type);
		return (
			target instanceof HTMLTextAreaElement ||
			target instanceof HTMLSelectElement ||
			(target instanceof HTMLElement && target.isContentEditable)
		);
	}

	// R shuffles. Not with Ctrl, Cmd, or Alt, so browser shortcuts such as Ctrl+R still work, and
	// not while the key is held, so the hash is not written many times a second (B13).
	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'r' && event.key !== 'R') return;
		if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
		if (event.defaultPrevented || takesKeys(event.target)) return;
		event.preventDefault();
		designState.shuffle();
	}
</script>

<svelte:head>
	<title>{data.t('meta.create.title')}</title>
	<meta name="description" content={data.t('meta.create.description')} />
</svelte:head>
<svelte:window {onkeydown} />
<Alternates path="create/" />

{#snippet exportContent()}
	<ExportMessage {message} t={data.t} id="png-too-large" />
{/snippet}

{#snippet colorContent()}
	{#if design !== null && designState.pattern !== null}
		<!-- The live flag waits for Session 5's update(patch, { live }) (plan, answer 14); until it
		     lands every change is written at once. -->
		<ColorPanel
			t={data.t}
			palette={design.palette}
			background={design.background}
			colorCount={designState.pattern.colorCount(design.params)}
			{harmony}
			onharmony={(next) => (harmony = next)}
			random={Math.random}
			onchange={(patch) => designState.update(patch)}
		/>
	{/if}
{/snippet}

<main id="main" tabindex="-1" bind:this={main} data-typing={typingOpen ? '' : undefined}>
	<h1>{data.t('create.heading')}</h1>
	<div class="view">
		{#if designState.notices.length > 0}
			<LinkNotice kinds={designState.notices} t={data.t} onclose={closeNotices} />
		{/if}
		<Preview
			design={designState.design}
			pattern={designState.pattern}
			t={data.t}
			onrender={(src) => (light = src)}
		/>
	</div>
	<aside aria-label={data.t('create.panel.label')}>
		<div class="rows">
			<ControlPanel
				t={data.t}
				open={openRow}
				{summaries}
				ontoggle={toggleRow}
				colorContent={wide ? colorContent : undefined}
				exportContent={wide ? exportContent : undefined}
			/>
		</div>
		<div class="sheet-layout">
			{#if sheet === null}
				<SummaryBar
					t={data.t}
					{summaries}
					thumbnail={light}
					palette={design?.palette ?? []}
					onopen={openSheet}
				/>
			{/if}
			<BottomSheet
				t={data.t}
				section={sheet}
				takeFocus={sheetTakesFocus}
				onclose={closeSheet}
				colorContent={wide ? undefined : colorContent}
				exportContent={wide ? undefined : exportContent}
			/>
		</div>
		<div class="actions">
			<ActionBar
				t={data.t}
				onshuffle={() => designState.shuffle()}
				ondownload={startDownload}
				busy={download.busy}
				tooLarge={download.tooLarge !== null}
				describedby="png-too-large"
			/>
		</div>
	</aside>
</main>

<style>
	/* One screen high without a scroll of its own: the preview takes what the rest leaves. A minimum,
	   not a fixed height, so larger text can still make the page scroll (plan, how it works). */
	main {
		box-sizing: border-box;
		min-block-size: calc(100dvh - var(--navbar-height));
		display: flex;
		flex-direction: column;
	}

	/* The on-screen keyboard is open (PRD 8.1): the page fits the part above it, the action bar steps
	   aside until typing is done, and the preview takes the smaller room left. */
	main[data-typing] {
		min-block-size: auto;
		block-size: calc(var(--viewport-height) - var(--navbar-height));
	}

	/* Takes no box of its own, so the action bar lays out as it did before. */
	.actions {
		display: contents;
	}

	main[data-typing] .actions {
		display: none;
	}

	/* The ring of the full-width page sits inside it, or three of its sides fall off the screen. */
	main:focus-visible {
		outline-offset: -2px;
	}

	/* Hidden but still the page's heading for screen readers. */
	h1 {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* No smaller than the link notice, so with large text the page grows and scrolls instead of the
	   notice running under the cards. */
	.view {
		flex: 1 1 0;
		min-inline-size: 0;
		display: flex;
		flex-direction: column;
	}

	.view :global(.notice) {
		margin: var(--space-2) var(--space-4) 0;
	}

	aside {
		flex: none;
		display: flex;
		flex-direction: column;
	}

	.rows {
		display: none;
	}

	/* Desktop: preview on the left, the 380 px panel on the right, both the height of the screen. */
	@media (min-width: 1024px) {
		main {
			inline-size: 100%;
			max-inline-size: 1440px;
			margin-inline: auto;
			flex-direction: row;
			gap: var(--space-5);
			padding: var(--space-5) var(--space-6) var(--space-6);
		}

		.view :global(.notice) {
			margin: 0 0 var(--space-4);
		}

		aside {
			flex: 0 0 380px;
			min-block-size: 0;
			border: 2px solid var(--color-border-strong);
			background: var(--color-surface);
		}

		.rows {
			flex: 1 1 0;
			min-block-size: 0;
			display: flex;
			flex-direction: column;
		}

		.sheet-layout {
			display: none;
		}
	}
</style>
