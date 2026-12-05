/**
 * Whether the on-screen keyboard is open (PRD 8.1). Create hides its action bar and sizes itself to
 * the visible area while someone types. Any text field on the page counts, so later fields (such as
 * the Custom size inputs) need no extra code.
 */

import { untrack } from 'svelte';

/**
 * Minimum px the visual viewport must lose against the layout viewport to count as a keyboard.
 * Collapsing the browser's URL bar changes the visible height by about 56 px, while the smallest
 * phone keyboards take more than 200 px; 150 px sits clearly between the two.
 */
export const KEYBOARD_MIN_SHRINK = 150;

/** Input types that do not open an on-screen keyboard. */
const NON_TEXT_INPUTS = new Set([
	'range',
	'color',
	'checkbox',
	'radio',
	'button',
	'submit',
	'reset',
	'file',
	'image',
	'hidden'
]);

/**
 * True for elements that open an on-screen keyboard: text-like <input> (not range, color, checkbox,
 * radio, button, submit, reset, file, image, hidden), <textarea>, contenteditable. Not listbox/select.
 * Reads tagName, type, and isContentEditable rather than using instanceof, so it needs no DOM
 * classes and tests can pass plain objects.
 */
export function isTextEntry(target: EventTarget | null): boolean {
	if (target === null) return false;
	if ('isContentEditable' in target && target.isContentEditable === true) return true;
	if (!('tagName' in target) || typeof target.tagName !== 'string') return false;
	const tag = target.tagName.toUpperCase();
	if (tag === 'TEXTAREA') return true;
	if (tag !== 'INPUT') return false;
	// A missing or empty type is a text input, as in HTML.
	const type = 'type' in target && typeof target.type === 'string' ? target.type.toLowerCase() : '';
	return !NON_TEXT_INPUTS.has(type);
}

/**
 * Pure decision: keyboard counts as open only when focus is in a text entry AND the visual viewport
 * (height*scale) is at least KEYBOARD_MIN_SHRINK px shorter than the layout viewport (innerHeight).
 * Multiplying by the scale undoes pinch zoom, which shrinks `height` without hiding anything.
 */
export function keyboardOpen(
	focusInText: boolean,
	layoutHeight: number,
	viewport: { height: number; scale: number } | null
): boolean {
	if (!focusInText || viewport === null) return false;
	return layoutHeight - viewport.height * viewport.scale >= KEYBOARD_MIN_SHRINK;
}

/** The parts of a focus event that are read. */
export interface TypingFocusEvent {
	readonly target: EventTarget | null;
	readonly relatedTarget?: EventTarget | null;
}

/** The parts of `window.visualViewport` that are read. */
export interface TypingViewport {
	readonly height: number;
	readonly scale: number;
	addEventListener(type: 'resize' | 'scroll', listener: () => void): void;
	removeEventListener(type: 'resize' | 'scroll', listener: () => void): void;
}

/** Where the keyboard state meets the browser, so tests can stand in for it. */
export interface TypingEnvironment {
	document: {
		readonly activeElement: EventTarget | null;
		addEventListener(
			type: 'focusin' | 'focusout',
			listener: (event: TypingFocusEvent) => void
		): void;
		removeEventListener(
			type: 'focusin' | 'focusout',
			listener: (event: TypingFocusEvent) => void
		): void;
	};
	window: {
		readonly innerHeight: number;
		readonly visualViewport?: TypingViewport | null;
	};
}

export interface Typing {
	readonly open: boolean;
	/** visualViewport.height while the keyboard is open, else null (the page sizes itself to it). */
	readonly viewportHeight: number | null;
	destroy(): void;
}

/**
 * Starts listening (focusin/focusout on document, resize/scroll on visualViewport). If
 * window.visualViewport is missing, `open` is always false (page behaves as before).
 */
export function createTyping(env: TypingEnvironment = { document, window }): Typing {
	const viewport = env.window.visualViewport ?? null;

	let focusInText = $state(isTextEntry(env.document.activeElement));
	let metrics = $state.raw(readMetrics());

	function readMetrics() {
		return {
			layoutHeight: env.window.innerHeight,
			viewport: viewport === null ? null : { height: viewport.height, scale: viewport.scale }
		};
	}

	// Removing the focused element (a sheet or a card closing) fires focusout while Svelte is still
	// updating the DOM, where a plain write throws state_unsafe_mutation. Nothing in that update reads
	// this flag, so the write goes through untracked.
	function onfocusin(event: TypingFocusEvent) {
		untrack(() => (focusInText = isTextEntry(event.target)));
	}

	// `relatedTarget` is where focus goes next; when it is null, focus left for nothing.
	function onfocusout(event: TypingFocusEvent) {
		untrack(() => (focusInText = isTextEntry(event.relatedTarget ?? null)));
	}

	function onviewport() {
		metrics = readMetrics();
	}

	env.document.addEventListener('focusin', onfocusin);
	env.document.addEventListener('focusout', onfocusout);
	viewport?.addEventListener('resize', onviewport);
	viewport?.addEventListener('scroll', onviewport);

	const isOpen = () => keyboardOpen(focusInText, metrics.layoutHeight, metrics.viewport);

	return {
		get open() {
			return isOpen();
		},
		get viewportHeight() {
			return isOpen() && metrics.viewport !== null ? metrics.viewport.height : null;
		},
		destroy() {
			env.document.removeEventListener('focusin', onfocusin);
			env.document.removeEventListener('focusout', onfocusout);
			viewport?.removeEventListener('resize', onviewport);
			viewport?.removeEventListener('scroll', onviewport);
		}
	};
}
