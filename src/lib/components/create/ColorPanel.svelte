<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { CURATED_PALETTES, type PaletteId } from '#lib/palettes/curated.ts';
	import { harmonyPalette, type Harmony } from '#lib/palettes/harmony.ts';
	import { resolveColors } from '../../engine/palette';
	import BackgroundPicker from './BackgroundPicker.svelte';
	import ColorSlots from './ColorSlots.svelte';
	import {
		backgroundTooSimilar,
		manualStart,
		nextSlotColor,
		slotHalves,
		usedSlots
	} from './colors';
	import HarmonyMenu from './HarmonyMenu.svelte';
	import PaletteList from './PaletteList.svelte';

	interface Props {
		t: Translate;
		/** Slot colors as 6 hex digits without `#`. */
		palette: readonly string[];
		/** `auto`, or the Manual background as 6 hex digits without `#` (COL-05). */
		background: string;
		/** How many colors the pattern draws with its current parameters (ENG-11). */
		colorCount: number;
		/** The harmony of Shuffle palette, kept by the page for the visit (plan, answer 12). */
		harmony: Harmony;
		onharmony: (harmony: Harmony) => void;
		/** Source of Shuffle palette (COL-02), injected so this file has no randomness of its own. */
		random: () => number;
		/** A change to the design; `live` while a picker is still being dragged (plan, answer 14). */
		onchange: (patch: { palette?: string[]; background?: string }, live: boolean) => void;
	}

	let { t, palette, background, colorCount, harmony, onharmony, random, onchange }: Props =
		$props();

	const uid = $props.id();
	const randomId = `${uid}-random`;
	const backgroundId = `${uid}-background`;
	const hueId = `${uid}-hue`;
	const bgPickerId = `${uid}-bg-picker`;

	// The panel opens with both pickers closed and slot 1 selected (plan, answer 5); its content
	// unmounts while the row or the sheet is closed, so this is fresh on every opening.
	let selected = $state(0);
	let slotPicker = $state(false);
	let backgroundPicker = $state(false);
	let modes: HTMLElement;
	let hueBox = $state<HTMLButtonElement>();

	// A link pasted while the panel is open can bring a shorter palette.
	const slot = $derived(Math.min(selected, palette.length - 1));
	const manual = $derived(background !== 'auto');
	const halves = $derived(slotHalves(palette, background));
	const used = $derived(usedSlots(palette.length, colorCount));
	// The Background hue box shows the background of the light variant as the engine draws it.
	const lightBackground = $derived(
		resolveColors(palette, background, 'light', colorCount).background
	);
	// COL-05, in Auto and Manual, from the colors the pattern actually draws (plan, answer 2).
	const tooSimilar = $derived(backgroundTooSimilar(palette, background, colorCount));

	// Picking a curated palette brings its background too (plan, answer 1).
	function pickPalette(id: PaletteId) {
		const curated = CURATED_PALETTES.find((entry) => entry.id === id);
		if (curated === undefined) return;
		selected = 0;
		slotPicker = false;
		backgroundPicker = false;
		onchange({ palette: [...curated.colors], background: curated.background }, false);
	}

	// Same number of slots, background unchanged (COL-02).
	function shufflePalette() {
		onchange({ palette: harmonyPalette(harmony, palette.length, random) }, false);
	}

	function selectSlot(i: number) {
		selected = i;
		slotPicker = true;
	}

	function addSlot() {
		const next = [...palette, nextSlotColor(palette[palette.length - 1])];
		selected = next.length - 1;
		onchange({ palette: next }, false);
	}

	function removeSlot() {
		if (palette.length <= 1) return;
		const next = palette.filter((_, i) => i !== slot);
		selected = Math.max(0, slot - 1);
		onchange({ palette: next }, false);
	}

	function changeSlot(i: number, hex: string, live: boolean) {
		onchange({ palette: palette.map((color, j) => (j === i ? hex : color)) }, live);
	}

	function setManual(next: boolean) {
		if (next === manual) return;
		if (next) {
			onchange({ background: manualStart(palette) }, false);
		} else {
			backgroundPicker = false;
			onchange({ background: 'auto' }, false);
		}
	}

	// Radio pattern (Choice): one Tab stop, and the arrows, Home, and End move focus and select.
	function onModesKeydown(event: KeyboardEvent) {
		let next: boolean;
		if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) next = !manual;
		else if (event.key === 'Home') next = false;
		else if (event.key === 'End') next = true;
		else return;
		event.preventDefault();
		setManual(next);
		modes.querySelectorAll<HTMLElement>('[role="radio"]')[next ? 1 : 0]?.focus();
	}

	function closeBackgroundPicker() {
		backgroundPicker = false;
		hueBox?.focus();
	}
</script>

<div class="panel">
	<PaletteList {t} {palette} onselect={pickPalette} />

	<div class="group">
		<span class="type-label" id={randomId}>{t('create.color.random')}</span>
		<div class="shuffle-row" role="group" aria-labelledby={randomId}>
			<HarmonyMenu {t} value={harmony} onchange={onharmony} />
			<button type="button" class="shuffle type-control" onclick={shufflePalette}>
				{t('create.color.shuffle')}
			</button>
		</div>
	</div>

	<ColorSlots
		{t}
		{palette}
		{halves}
		{used}
		selected={slot}
		pickerOpen={slotPicker}
		onselect={selectSlot}
		ontogglepicker={() => (slotPicker = !slotPicker)}
		onclosepicker={() => (slotPicker = false)}
		onadd={addSlot}
		onremove={removeSlot}
		onchange={changeSlot}
	/>

	<div class="group">
		<span class="type-label" id={backgroundId}>{t('create.color.background')}</span>
		<div class="modes" role="radiogroup" aria-labelledby={backgroundId} bind:this={modes}>
			<button
				type="button"
				class="mode type-control"
				role="radio"
				aria-checked={!manual}
				tabindex={manual ? -1 : 0}
				onclick={() => setManual(false)}
				onkeydown={onModesKeydown}
			>
				{t('create.color.auto')}
			</button>
			<button
				type="button"
				class="mode type-control"
				role="radio"
				aria-checked={manual}
				tabindex={manual ? 0 : -1}
				onclick={() => setManual(true)}
				onkeydown={onModesKeydown}
			>
				{t('create.color.manual')}
			</button>
		</div>
		{#if manual}
			<div class="hue">
				<span id={hueId}>{t('create.color.backgroundHue')}</span>
				<button
					type="button"
					class="box"
					bind:this={hueBox}
					aria-labelledby={hueId}
					aria-expanded={backgroundPicker}
					aria-controls={bgPickerId}
					onclick={() => (backgroundPicker = !backgroundPicker)}
				>
					<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">
						<rect width="1" height="1" fill={lightBackground} />
					</svg>
				</button>
			</div>
			{#if backgroundPicker}
				<BackgroundPicker
					{t}
					id={bgPickerId}
					value={background}
					onchange={(hex, live) => onchange({ background: hex }, live)}
					onclose={closeBackgroundPicker}
				/>
			{/if}
		{/if}
	</div>

	<!-- Always in the page while the panel is, so screen readers announce the warning when it
	     appears; only its content changes (plan, answer 3; ExportMessage). -->
	<div role="status">
		{#if tooSimilar}
			<div class="message">
				<Icon name="warning" />
				<div class="text">
					<b>{t('create.color.similarTitle')}</b>
					<span>{t('create.color.similarBody')}</span>
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	/* The top padding keeps the focus ring of the first palette cards clear of the sticky row title
	   above them (2 px offset and 3 px ring). */
	.panel {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		padding-block-start: calc(var(--space-1) * 1.5);
	}

	.group {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.shuffle-row {
		display: flex;
		gap: var(--space-2);
	}

	.shuffle,
	.mode,
	.box {
		min-block-size: 44px;
		border: 2px solid var(--color-border-strong);
		background: transparent;
		color: var(--color-text);
		font-family: inherit;
		cursor: pointer;
		translate: 0px;
		transition: background-color 150ms ease-out;
	}

	/* Fills what the Harmony button leaves (Field: the dropdown is as wide as its longest option). */
	/* 16 px on phones and tablets like the Harmony button next to it, 14 px on desktop (board). */
	.shuffle {
		flex: 1 1 0;
		min-inline-size: 0;
		padding: 0 var(--space-3);
		font-size: 1rem;
	}

	@media (min-width: 1024px) {
		.shuffle {
			font-size: 0.875rem;
		}
	}

	/* Segment (Choice): thin while idle, filled with the accent when chosen. */
	.modes {
		display: flex;
		gap: calc(var(--space-1) * 1.5);
	}

	.mode {
		flex: 1 1 0;
		min-inline-size: 0;
		padding: 0 var(--space-2);
	}

	.mode[aria-checked='true'] {
		background: var(--color-accent);
		color: var(--color-on-accent);
	}

	/* On the accent fill the focus colour is too faint in the dark theme, so the ring takes the text
	   colour of the fill (THM-06), as in the Harmony list. */
	/* On the accent fill the focus colour is too faint, so the ring goes inside the fill in the fill's
	   own ink, like the selected option of HarmonyMenu (THM-06). */
	.mode[aria-checked='true']:focus-visible {
		outline-color: var(--color-on-accent);
		outline-offset: -5px;
	}

	.hue {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		font-size: 0.875rem;
	}

	.box {
		position: relative;
		flex: none;
		inline-size: 72px;
		block-size: 44px;
		padding: 0;
	}

	.box:focus-visible {
		outline-offset: 0;
		box-shadow: var(--shadow-field);
	}

	.box svg {
		position: absolute;
		inset: 0;
		display: block;
		inline-size: 100%;
		block-size: 100%;
	}

	/* A colour field: the same in both themes, with its own ink (docs/design-system/implementation.md).
	   Always with an icon and words, so the state is not told by colour alone (Notice). The same box
	   as ExportMessage's too-large message. */
	.message {
		color-scheme: only light;
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
		padding: var(--space-3);
		border: 4px solid var(--color-on-field);
		background: var(--color-honey);
		color: var(--color-on-field);
		font-size: 0.875rem;
		line-height: 1.45;
		overflow-wrap: break-word;
	}

	.text {
		flex: 1 1 0;
		min-inline-size: 0;
		display: flex;
		flex-direction: column;
		gap: calc(var(--space-1) / 2);
	}

	@media (hover: hover) {
		.shuffle:hover,
		.mode[aria-checked='false']:hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.shuffle:active,
		.mode:active,
		.box:active {
			translate: 2px 2px;
		}
	}

	/* Short desktop screens: tighter, like the rows around it (AccordionRow). */
	@media (max-height: 879px) and (min-width: 1024px) {
		.panel {
			gap: var(--space-3);
		}
	}

	@media (forced-colors: active) {
		.mode[aria-checked='true'] {
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		.mode[aria-checked='true']:focus-visible {
			outline-color: Highlight;
			outline-offset: 0;
		}

		/* The colour is what the box shows (plan, answer 5). */
		.box {
			forced-color-adjust: none;
			border-color: CanvasText;
		}

		.box:focus-visible {
			outline: 3px solid Highlight;
		}
	}
</style>
