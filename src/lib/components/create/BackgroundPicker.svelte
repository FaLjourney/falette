<script lang="ts">
	import { untrack } from 'svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { hexToTint, tintToHex, type BackgroundTint } from './picker';

	interface Props {
		t: Translate;
		/** The Manual background as 6 hex digits without `#`. */
		value: string;
		/** A new background; `live` while a slider is still being dragged (plan, answer 14). */
		onchange: (hex: string, live: boolean) => void;
		/** Esc inside the picker: it closes, and the sheet around it stays open (B6). */
		onclose: () => void;
		id?: string;
	}

	let { t, value, onchange, onclose, id }: Props = $props();

	const uid = $props.id();
	let tint = $state<BackgroundTint>(untrack(() => hexToTint(value)));
	// The last background handed out, so it is not read back as a change from outside.
	let last = untrack(() => value);
	let frame = 0;

	// Only hue and chroma of the HEX reach the wallpaper (COL-05), so the picker shows just those two.
	$effect(() => {
		const next = value;
		if (next === last) return;
		last = next;
		tint = hexToTint(
			next,
			untrack(() => tint.hue)
		);
	});

	$effect(() => () => cancelAnimationFrame(frame));

	const hue = $derived(Math.round(tint.hue) % 360);
	const saturation = $derived(Math.round(tint.saturation * 100));

	function emit(live: boolean) {
		const hex = tintToHex(tint);
		if (hex === last && live) return;
		last = hex;
		onchange(hex, live);
	}

	// At most one change a frame while dragging (ENG-07); the last one is not live.
	function oninput(next: Partial<BackgroundTint>) {
		tint = { ...tint, ...next };
		if (frame !== 0) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			emit(true);
		});
	}

	function onchangeEnd() {
		cancelAnimationFrame(frame);
		frame = 0;
		emit(false);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		onclose();
	}
</script>

<!-- Two plain sliders: lightness is locked by the engine, so there is no 2D area (plan, answer 5). -->
<div class="picker" {id} role="presentation" {onkeydown}>
	<div class="row">
		<label class="label" for="{uid}-hue">{t('create.color.hue')}</label>
		<span class="value" aria-hidden="true">{t('create.color.hueValue', { h: hue })}</span>
		<input
			id="{uid}-hue"
			type="range"
			min="0"
			max="359"
			step="1"
			value={hue}
			aria-valuetext={t('create.color.hueValue', { h: hue })}
			oninput={(event) => oninput({ hue: Number(event.currentTarget.value) })}
			onchange={onchangeEnd}
		/>
	</div>
	<div class="row">
		<label class="label" for="{uid}-saturation">{t('create.color.saturation')}</label>
		<span class="value" aria-hidden="true">
			{t('create.color.saturationValue', { s: saturation })}
		</span>
		<input
			id="{uid}-saturation"
			type="range"
			min="0"
			max="100"
			step="1"
			value={saturation}
			aria-valuetext={t('create.color.saturationValue', { s: saturation })}
			oninput={(event) => oninput({ saturation: Number(event.currentTarget.value) / 100 })}
			onchange={onchangeEnd}
		/>
	</div>
</div>

<style>
	.picker {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.row {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		column-gap: var(--space-3);
	}

	.label,
	.value {
		font-size: 0.875rem;
		line-height: 1.2;
		color: var(--color-text);
	}

	/* Weight 400, like the slider labels of the Pattern panel (FaL, session 6 report). */
	.label {
		font-weight: 400;
	}

	.value {
		font-variant-numeric: tabular-nums;
	}

	/* A 44 px touch area on every screen (Slider). */
	input {
		grid-column: 1 / -1;
		inline-size: 100%;
		block-size: 44px;
		margin: 0;
		accent-color: var(--color-accent);
		cursor: pointer;
	}
</style>
