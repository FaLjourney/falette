<script lang="ts">
	import { untrack } from 'svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import { HUE_STOPS, hexToHsv, hsvToHex, pointToArea, stepArea, type Hsv } from './picker';

	interface Props {
		t: Translate;
		/** The slot color as 6 hex digits without `#`. */
		value: string;
		/** A new color; `live` while a drag or a held key is still going (plan, answer 14). */
		onchange: (hex: string, live: boolean) => void;
		/** Esc inside the picker: it closes, and the sheet around it stays open (B6). */
		onclose: () => void;
		id?: string;
	}

	let { t, value, onchange, onclose, id }: Props = $props();

	const uid = $props.id();
	let hsv = $state<Hsv>(untrack(() => hexToHsv(value)));
	// The last color handed out, so it is not read back as a change from outside.
	let last = untrack(() => value);
	let area: HTMLElement;
	let dragging: number | null = null;
	let frame = 0;
	let held = false;

	// A color from outside (another palette, the HEX field) moves the picker. Grays keep the hue the
	// picker had, so the strip does not jump to red.
	$effect(() => {
		const next = value;
		if (next === last) return;
		last = next;
		hsv = hexToHsv(
			next,
			untrack(() => hsv.h)
		);
	});

	// The pointer sits where the color is. Set from script, never as a style attribute (T2).
	$effect(() => {
		area.style.setProperty('--x', `${hsv.s * 100}%`);
		area.style.setProperty('--y', `${(1 - hsv.v) * 100}%`);
	});

	$effect(() => () => cancelAnimationFrame(frame));

	const pure = $derived(`#${hsvToHex({ h: hsv.h, s: 1, v: 1 })}`);
	const white = $derived(`#${hsvToHex({ h: hsv.h, s: 0, v: 1 })}`);
	const black = $derived(`#${hsvToHex({ h: hsv.h, s: 0, v: 0 })}`);
	const hueStops = HUE_STOPS.map((h) => ({
		offset: h / 360,
		color: `#${hsvToHex({ h, s: 1, v: 1 })}`
	}));

	function emit(live: boolean) {
		const hex = hsvToHex(hsv);
		if (hex === last && live) return;
		last = hex;
		onchange(hex, live);
	}

	// At most one change a frame while dragging (ENG-07); the last one is not live.
	function emitSoon() {
		if (frame !== 0) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			emit(true);
		});
	}

	function moveTo(event: PointerEvent) {
		const box = area.getBoundingClientRect();
		const { s, v } = pointToArea(
			event.clientX - box.left,
			event.clientY - box.top,
			box.width,
			box.height
		);
		hsv = { ...hsv, s, v };
		emitSoon();
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0) return;
		event.preventDefault();
		area.focus({ preventScroll: true });
		area.setPointerCapture(event.pointerId);
		dragging = event.pointerId;
		moveTo(event);
	}

	function onpointermove(event: PointerEvent) {
		if (dragging === event.pointerId) moveTo(event);
	}

	function onpointerup(event: PointerEvent) {
		if (dragging !== event.pointerId) return;
		dragging = null;
		cancelAnimationFrame(frame);
		frame = 0;
		emit(false);
	}

	function onareakeydown(event: KeyboardEvent) {
		const next = stepArea(hsv, event.key, event.shiftKey);
		if (next === null) return;
		event.preventDefault();
		hsv = next;
		held ||= event.repeat;
		emit(event.repeat);
	}

	// A held arrow key sends live changes; letting go sends the last one as final.
	function onareakeyup() {
		if (!held) return;
		held = false;
		emit(false);
	}

	function onhueinput(event: Event) {
		hsv = { ...hsv, h: Number((event.currentTarget as HTMLInputElement).value) };
		emitSoon();
	}

	function onhuechange() {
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

<!-- Saturation and value on one 2D area, hue on a vertical strip (plan, answer 5). The area is the
     one slider that is not an <input type="range">: a range has one axis. -->
<div class="picker" {id} role="presentation" {onkeydown}>
	<div
		class="area"
		bind:this={area}
		role="slider"
		tabindex="0"
		aria-label={t('create.color.area')}
		aria-valuemin="0"
		aria-valuemax="100"
		aria-valuenow={Math.round(hsv.s * 100)}
		aria-valuetext={t('create.color.areaValue', {
			s: Math.round(hsv.s * 100),
			v: Math.round(hsv.v * 100)
		})}
		onkeydown={onareakeydown}
		onkeyup={onareakeyup}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
	>
		<!-- Stops come from script (plan, answer 5): no color is written in the CSS. -->
		<svg width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true" focusable="false">
			<defs>
				<linearGradient id="{uid}-s">
					<stop offset="0" stop-color={white} />
					<stop offset="1" stop-color={white} stop-opacity="0" />
				</linearGradient>
				<linearGradient id="{uid}-v" x2="0" y2="1">
					<stop offset="0" stop-color={black} stop-opacity="0" />
					<stop offset="1" stop-color={black} />
				</linearGradient>
			</defs>
			<rect width="100%" height="100%" fill={pure} />
			<rect width="100%" height="100%" fill="url(#{uid}-s)" />
			<rect width="100%" height="100%" fill="url(#{uid}-v)" />
		</svg>
		<span class="pointer"></span>
	</div>
	<div class="strip">
		<svg width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true" focusable="false">
			<defs>
				<linearGradient id="{uid}-h" x2="0" y2="1">
					{#each hueStops as stop (stop.offset)}
						<stop offset={stop.offset} stop-color={stop.color} />
					{/each}
				</linearGradient>
			</defs>
			<rect width="100%" height="100%" fill="url(#{uid}-h)" />
		</svg>
		<input
			type="range"
			min="0"
			max="359"
			step="1"
			value={Math.round(hsv.h) % 360}
			aria-label={t('create.color.hue')}
			aria-valuetext={t('create.color.hueValue', { h: Math.round(hsv.h) % 360 })}
			oninput={onhueinput}
			onchange={onhuechange}
		/>
	</div>
</div>

<style>
	.picker {
		display: flex;
		gap: var(--space-2);
		block-size: 160px;
	}

	/* The colors are what this shows, so forced colors leave them alone (plan, answer 5). */
	.area,
	.strip {
		position: relative;
		border: 2px solid var(--color-border-strong);
		forced-color-adjust: none;
	}

	.area {
		--x: 0%;
		--y: 0%;
		flex: 1 1 0;
		min-inline-size: 0;
		touch-action: none;
		cursor: crosshair;
	}

	svg {
		position: absolute;
		inset: 0;
		display: block;
	}

	/* A 16 px square in two inks, so it shows on any color (plan, answer 5). */
	.pointer {
		position: absolute;
		inset-inline-start: var(--x);
		inset-block-start: var(--y);
		inline-size: 16px;
		block-size: 16px;
		margin: -8px 0 0 -8px;
		border: 2px solid var(--color-on-grape);
		outline: 2px solid var(--color-on-field);
		pointer-events: none;
	}

	.strip {
		flex: none;
		inline-size: 44px;
	}

	/* The range lies over the strip, top to bottom, with only its thumb drawn. */
	input {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		margin: 0;
		writing-mode: vertical-lr;
		appearance: none;
		background: transparent;
		cursor: pointer;
	}

	input::-webkit-slider-runnable-track {
		background: transparent;
	}

	input::-webkit-slider-thumb {
		appearance: none;
		inline-size: 8px;
		block-size: 40px;
		border: 2px solid var(--color-on-grape);
		outline: 2px solid var(--color-on-field);
		background: transparent;
	}

	input::-moz-range-track {
		background: transparent;
	}

	input::-moz-range-thumb {
		box-sizing: border-box;
		inline-size: 8px;
		block-size: 40px;
		border: 2px solid var(--color-on-grape);
		border-radius: 0;
		outline: 2px solid var(--color-on-field);
		background: transparent;
	}

	@media (forced-colors: active) {
		.area,
		.strip {
			border-color: CanvasText;
		}

		/* The colours are left alone here, so the focus ring is set to the system colour by hand. */
		.area:focus-visible,
		input:focus-visible {
			outline-color: Highlight;
		}
	}
</style>
