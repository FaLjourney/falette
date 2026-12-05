<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Translate } from '#lib/i18n/index.ts';
	import type { Section } from './summary';

	interface Props {
		t: Translate;
		/** The part the sheet shows, or `null` while it is closed. */
		section: Section | null;
		/** Whether opening moves focus into the sheet: yes when a card opened it, not when it opened itself. */
		takeFocus: boolean;
		onclose: () => void;
		/** What the Pattern part holds: the tiles and the params (PAT-01 to PAT-03). */
		patternContent?: Snippet;
		/** What the Export part holds in this session: the PNG messages (EXP-06, EXP-07). */
		exportContent?: Snippet;
		/** What the Color part holds (COL-01 to COL-05); rendered only while that part is open. */
		colorContent?: Snippet;
	}

	let { t, section, takeFocus, onclose, patternContent, exportContent, colorContent }: Props =
		$props();

	/** How far down the head must be dragged to close the sheet (plan, answer 8). */
	const CLOSE_DISTANCE = 64;

	let dialog: HTMLDialogElement;
	let drag: { pointer: number; start: number; distance: number } | null = null;

	$effect(() => {
		if (section === null) {
			if (dialog.open) dialog.close();
			return;
		}
		if (dialog.open) return;
		// show() moves focus into the dialog on its own; when the sheet opened itself, focus goes
		// back to where it was.
		const before = document.activeElement;
		dialog.show();
		if (takeFocus) dialog.focus();
		else if (before instanceof HTMLElement && before !== document.body) {
			before.focus({ preventScroll: true });
		} else if (document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
	});

	// A non-modal dialog does not close itself on Esc (docs/design-system/implementation.md).
	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
		}
	}

	function follow(distance: number) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		dialog.style.setProperty('translate', distance > 0 ? `0 ${distance}px` : '');
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0 || (event.target as Element).closest('button')) return;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		drag = { pointer: event.pointerId, start: event.clientY, distance: 0 };
	}

	function onpointermove(event: PointerEvent) {
		if (drag?.pointer !== event.pointerId) return;
		drag.distance = Math.max(0, event.clientY - drag.start);
		follow(drag.distance);
	}

	function onpointerup(event: PointerEvent) {
		if (drag?.pointer !== event.pointerId) return;
		const close = event.type === 'pointerup' && drag.distance >= CLOSE_DISTANCE;
		drag = null;
		follow(0);
		if (close) onclose();
	}
</script>

<!-- Non-modal: the preview, Shuffle, and Download stay usable while it is open, so there is no
     focus trap (plan, answer 12; docs/design-system/implementation.md). -->
<dialog
	bind:this={dialog}
	class="sheet"
	tabindex="-1"
	aria-labelledby="sheet-title"
	data-section={section ?? undefined}
	{onkeydown}
>
	<div
		class="head"
		role="presentation"
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
	>
		<span class="handle" aria-hidden="true"></span>
		<h2 id="sheet-title" class="type-label">
			{section === null ? '' : t(`create.section.${section}`)}
		</h2>
		<button type="button" class="done type-label" onclick={onclose}>{t('create.sheet.done')}</button
		>
	</div>
	<div class="content">
		{#if patternContent}
			<div class="part" hidden={section !== 'pattern'}>
				{@render patternContent()}
			</div>
		{/if}
		{#if colorContent && section === 'color'}
			<div class="part">
				{@render colorContent()}
			</div>
		{/if}
		{#if exportContent}
			<div class="part" hidden={section !== 'export'}>
				{@render exportContent()}
			</div>
		{/if}
	</div>
</dialog>

<style>
	.sheet {
		--sheet-height: 404px;
		position: static;
		box-sizing: border-box;
		flex: none;
		/* Shorter on short screens, so the preview keeps some room (plan, answer 10). */
		block-size: min(var(--sheet-height), max(132px, 100dvh - var(--navbar-height) - 320px));
		inline-size: auto;
		max-inline-size: none;
		max-block-size: none;
		margin: 0;
		padding: 0;
		border: 0;
		border-block-start: 4px solid var(--color-border-strong);
		background: var(--color-surface);
		color: inherit;
	}

	/* Pattern and Color need less room, Mode only a row (B9, B10). */
	.sheet[data-section='pattern'],
	.sheet[data-section='color'] {
		--sheet-height: 324px;
	}

	.sheet[data-section='mode'] {
		--sheet-height: 132px;
	}

	.sheet[open] {
		display: flex;
		flex-direction: column;
	}

	.sheet:focus-visible {
		outline: none;
	}

	.head {
		position: relative;
		flex: none;
		block-size: 56px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 var(--space-2) 0 var(--space-4);
		touch-action: none;
	}

	.handle {
		position: absolute;
		inset-block-start: calc(var(--space-1) * 1.5);
		inset-inline-start: 50%;
		inline-size: 36px;
		block-size: 4px;
		margin-inline-start: -18px;
		background: var(--color-border-strong);
	}

	h2 {
		margin: 0;
		font-size: 0.8125rem;
	}

	.done {
		min-block-size: 44px;
		padding: 0 var(--space-3);
		border: 0;
		background: transparent;
		color: var(--color-text);
		font-family: inherit;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
		cursor: pointer;
	}

	.content {
		flex: 1;
		min-block-size: 0;
		overflow-y: auto;
		padding: var(--space-1) var(--space-4) var(--space-4);
	}

	.part[hidden] {
		display: none;
	}
</style>
