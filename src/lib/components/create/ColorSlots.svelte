<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import Icon from '../Icon.svelte';
	import ColorPicker from './ColorPicker.svelte';
	import { MAX_SLOTS, readHex, type SlotHalves } from './colors';

	interface Props {
		t: Translate;
		/** Slot colors as 6 hex digits without `#`. */
		palette: readonly string[];
		/** Light and dark half of every slot as drawn (MODE-02). */
		halves: SlotHalves[];
		/** How many slots the pattern draws; the rest are dimmed (ENG-11). */
		used: number;
		selected: number;
		pickerOpen: boolean;
		onselect: (i: number) => void;
		ontogglepicker: () => void;
		onclosepicker: () => void;
		onadd: () => void;
		onremove: () => void;
		onchange: (i: number, hex: string, live: boolean) => void;
	}

	let {
		t,
		palette,
		halves,
		used,
		selected,
		pickerOpen,
		onselect,
		ontogglepicker,
		onclosepicker,
		onadd,
		onremove,
		onchange
	}: Props = $props();

	const uid = $props.id();
	const labelId = `${uid}-label`;
	const pickerId = `${uid}-picker`;
	const boxLabelId = `${uid}-box`;
	const hexId = `${uid}-hex`;
	const messageId = `${uid}-message`;

	let toolbar: HTMLElement;
	let box: HTMLButtonElement;

	// Removing the last slot can hand over the shorter palette a moment before the new index.
	const index = $derived(Math.min(selected, palette.length - 1));
	const current = $derived(palette[index]);
	const canAdd = $derived(palette.length < MAX_SLOTS);
	const canRemove = $derived(palette.length > 1);

	// Roving tabindex of the toolbar: one Tab stop, which follows the selected slot until arrows move it.
	let active = $derived(selected);
	const itemCount = $derived(palette.length + (canAdd ? 1 : 0));
	const tabStop = $derived(Math.min(active, itemCount - 1));

	// What the HEX field shows. Typing is never thrown away (plan, answer 4): the slot only changes once
	// the text is a valid color, and the message only shows after leaving the field or pressing Enter.
	let draft = $state(untrack(() => `#${current}`));
	let invalid = $state(false);
	let focused = false;
	let shownIndex = untrack(() => index);

	$effect(() => {
		const i = index;
		const value = current;
		untrack(() => {
			if (i !== shownIndex) {
				shownIndex = i;
				draft = `#${value}`;
				invalid = false;
				return;
			}
			const typed = readHex(draft);
			if (typed === value) return;
			// A change from outside (picker, another palette) must not wipe text being typed.
			if (focused && typed === null) return;
			draft = `#${value}`;
			invalid = false;
		});
	});

	const items = () => Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button'));

	function ontoolbarkeydown(event: KeyboardEvent) {
		const last = itemCount - 1;
		// From the button that has focus: after Add, focus stays on Add while the tab stop already
		// follows the new selected slot.
		const from = Math.max(0, items().indexOf(event.currentTarget as HTMLButtonElement));
		let next: number;
		if (event.key === 'ArrowRight') next = from === last ? 0 : from + 1;
		else if (event.key === 'ArrowLeft') next = from === 0 ? last : from - 1;
		else if (event.key === 'Home') next = 0;
		else if (event.key === 'End') next = last;
		else return;
		event.preventDefault();
		active = next;
		items()[next]?.focus();
	}

	async function add() {
		onadd();
		await tick();
		// The add button goes away at five slots; focus moves to the new slot instead of the page.
		// Otherwise focus stays on Add, so the tab stop stays there too.
		if (canAdd) active = palette.length;
		else items()[selected]?.focus();
	}

	function remove() {
		if (canRemove) onremove();
	}

	function oninput(event: Event) {
		draft = (event.currentTarget as HTMLInputElement).value;
		const hex = readHex(draft);
		if (hex === null) return;
		invalid = false;
		if (hex !== current) onchange(index, hex, false);
	}

	function check() {
		if (readHex(draft) === null) invalid = true;
		// A valid entry is shown the way it is stored, e.g. `81B29A` becomes `#81b29a`.
		else draft = `#${current}`;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') check();
	}

	// The field also loses focus when it is removed with the panel (Esc closing the sheet), which
	// happens while Svelte updates the DOM; the writes then go through untracked, or they would throw
	// state_unsafe_mutation. Nothing in that update reads them.
	function onblur() {
		untrack(() => {
			focused = false;
			check();
		});
	}

	function closePicker() {
		onclosepicker();
		box.focus();
	}
</script>

<div class="slots">
	<span class="type-label" id={labelId}>{t('create.color.slots')}</span>
	<div class="row" role="toolbar" aria-labelledby={labelId} bind:this={toolbar}>
		{#each halves as half, i (i)}
			<button
				type="button"
				class="slot"
				class:unused={i >= used}
				tabindex={i === tabStop ? 0 : -1}
				aria-pressed={i === index}
				aria-label={t(i >= used ? 'create.color.slotUnused' : 'create.color.slot', { n: i + 1 })}
				onclick={() => onselect(i)}
				onkeydown={ontoolbarkeydown}
				onfocus={() => (active = i)}
			>
				<!-- Top left is the light variant, bottom right the dark one, both as the engine draws them. -->
				<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">
					<polygon points="0,0 1,0 0,1" fill={half.light} />
					<polygon points="1,0 1,1 0,1" fill={half.dark} />
				</svg>
			</button>
		{/each}
		{#if canAdd}
			<button
				type="button"
				class="add"
				tabindex={tabStop === palette.length ? 0 : -1}
				aria-label={t('create.color.add')}
				onclick={add}
				onkeydown={ontoolbarkeydown}
				onfocus={() => (active = palette.length)}
			>
				<Icon name="plus" />
			</button>
		{/if}
	</div>
	<!-- One block, so the second sentence follows the first line by line, without the column gap. -->
	<div class="hints">
		<p class="hint">{t('create.color.splitHint')}</p>
		{#if used < palette.length}
			<p class="hint">{t('create.color.unusedHint')}</p>
		{/if}
	</div>

	<div class="editor">
		<div class="field">
			<span class="caption" id={boxLabelId}>{t('create.color.editing', { n: index + 1 })}</span>
			<button
				type="button"
				class="box"
				bind:this={box}
				aria-labelledby={boxLabelId}
				aria-expanded={pickerOpen}
				aria-controls={pickerId}
				onclick={ontogglepicker}
			>
				<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">
					<rect width="1" height="1" fill={halves[index]?.light ?? `#${current}`} />
				</svg>
			</button>
		</div>
		<div class="field hex">
			<label class="caption" for={hexId}>{t('create.color.hex')}</label>
			<input
				id={hexId}
				type="text"
				inputmode="text"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				maxlength="7"
				value={draft}
				aria-invalid={invalid ? 'true' : undefined}
				aria-describedby={invalid ? messageId : undefined}
				{oninput}
				{onkeydown}
				onfocus={() => (focused = true)}
				{onblur}
			/>
		</div>
		<button
			type="button"
			class="remove type-control"
			aria-disabled={canRemove ? undefined : 'true'}
			onclick={remove}
		>
			{t('create.color.remove')}
		</button>
	</div>
	<!-- Always in the page so screen readers announce it when its content appears (plan, answer 4). -->
	<div role="alert" id={messageId}>
		{#if invalid}
			<p class="message">
				<Icon name="warning" />
				<span>{t('create.color.hexInvalid')}</span>
			</p>
		{/if}
	</div>
	{#if pickerOpen}
		<ColorPicker
			{t}
			id={pickerId}
			value={current}
			onchange={(hex, live) => onchange(index, hex, live)}
			onclose={closePicker}
		/>
	{/if}
</div>

<style>
	.slots {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.row {
		display: flex;
		gap: var(--space-2);
	}

	.slot,
	.add,
	.box {
		position: relative;
		flex: none;
		padding: 0;
		border: 2px solid var(--color-border-strong);
		background: transparent;
		color: var(--color-text);
		cursor: pointer;
	}

	/* Slots share the row equally (plan, answer 11). */
	.slot {
		flex: 1 1 0;
		min-inline-size: 0;
		block-size: 48px;
	}

	/* The selected ring of Field: 3 px, 2 px away from the edge, drawn with box-shadow so it does not
	   take the outline, which belongs to the focus ring. */
	.slot[aria-pressed='true'] {
		box-shadow:
			0 0 0 2px var(--color-surface),
			0 0 0 5px var(--color-border-strong);
	}

	/* The focused button paints above its neighbours, so they do not cover its ring. */
	.slot:focus-visible,
	.add:focus-visible {
		z-index: 1;
	}

	/* Focus on the selected slot sits outside its ring, so both stay visible. */
	.slot[aria-pressed='true']:focus-visible {
		outline-offset: 7px;
	}

	svg {
		position: absolute;
		inset: 0;
		display: block;
		inline-size: 100%;
		block-size: 100%;
	}

	/* A slot the pattern does not draw: the color fades and the edge turns dashed, so it does not
	   rest on the fade alone, which reads as just a darker color in the dark theme (FaL, session 6
	   report). The edge keeps its width and ink, and the rings keep full strength (answer 8). */
	.unused {
		border-style: dashed;
	}

	.unused svg {
		opacity: 0.4;
	}

	.add {
		display: flex;
		align-items: center;
		justify-content: center;
		inline-size: 48px;
		block-size: 48px;
		translate: 0px;
	}

	.hint {
		margin: 0;
		color: var(--color-text-muted);
		font-size: 0.8125rem;
		line-height: 1.45;
	}

	.editor {
		display: flex;
		align-items: flex-end;
		gap: var(--space-2);
		margin-top: var(--space-2);
	}

	.field {
		flex: none;
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}

	.hex {
		flex: 1 1 0;
		min-inline-size: 0;
	}

	.caption {
		color: var(--color-text-muted);
		font-size: 0.8125rem;
		line-height: 1.3;
	}

	.box {
		inline-size: 56px;
		block-size: 44px;
	}

	input {
		box-sizing: border-box;
		inline-size: 100%;
		block-size: 44px;
		margin: 0;
		padding: 0 var(--space-2);
		border: 2px solid var(--color-border-strong);
		border-radius: 0;
		background: var(--color-surface);
		color: var(--color-text);
		font-family: var(--font-mono);
		/* 16 px on phones and tablets, so the page does not zoom while typing (Field). */
		font-size: 1rem;
	}

	input:focus-visible,
	.box:focus-visible {
		outline-offset: 0;
		box-shadow: var(--shadow-field);
	}

	.remove {
		flex: none;
		min-block-size: 44px;
		padding: 0 var(--space-3);
		border: 2px solid var(--color-border-strong);
		background: transparent;
		color: var(--color-text);
		font-family: inherit;
		cursor: pointer;
		translate: 0px;
	}

	/* Button, small button: off at one slot, still focusable, faded label and edge (COL-03). */
	.remove[aria-disabled='true'] {
		border-color: var(--color-border-control);
		color: var(--color-text-muted);
		cursor: default;
	}

	.message {
		display: flex;
		align-items: flex-start;
		gap: calc(var(--space-1) * 1.5);
		margin: 0;
		color: var(--color-text);
		font-size: 0.8125rem;
		line-height: 1.45;
	}

	@media (hover: hover) {
		.add:hover,
		.remove:not([aria-disabled='true']):hover {
			background: var(--color-surface-sunken);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.add:active,
		.remove:not([aria-disabled='true']):active {
			translate: 2px 2px;
		}
	}

	@media (min-width: 1024px) {
		input {
			font-size: 0.875rem;
		}
	}

	/* The colors are what slots and the picker box show, so forced colors leave them alone; edges and
	   rings take system colors so they still read (implementation.md, forced colors). */
	@media (forced-colors: active) {
		.slot,
		.box {
			forced-color-adjust: none;
			border-color: CanvasText;
		}

		.slot[aria-pressed='true'] {
			box-shadow:
				0 0 0 2px Canvas,
				0 0 0 5px CanvasText;
			outline: 3px solid Highlight;
			outline-offset: -3px;
		}

		.slot:focus-visible,
		.box:focus-visible,
		.slot[aria-pressed='true']:focus-visible {
			outline: 3px solid Highlight;
		}

		.slot[aria-pressed='true']:focus-visible {
			outline-offset: 7px;
		}

		.remove[aria-disabled='true'] {
			border-color: GrayText;
			color: GrayText;
		}
	}
</style>
