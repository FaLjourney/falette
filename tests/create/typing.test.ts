import { describe, expect, it } from 'vitest';
import {
	KEYBOARD_MIN_SHRINK,
	createTyping,
	isTextEntry,
	keyboardOpen,
	type TypingEnvironment,
	type TypingFocusEvent
} from '../../src/lib/components/create/typing.svelte';

/** Plain stand-ins for elements: the module reads only tagName, type, and isContentEditable. */
function element(fields: Record<string, unknown>): EventTarget {
	return fields as unknown as EventTarget;
}

const TEXT = element({ tagName: 'INPUT', type: 'text' });
const TEXTAREA = element({ tagName: 'TEXTAREA' });
const BUTTON = element({ tagName: 'BUTTON' });

/** A Pixel-sized phone: 915 px layout viewport; a keyboard leaves about 500 px visible. */
const LAYOUT = 915;
const KEYBOARD_UP = 500;

type FocusListener = (event: TypingFocusEvent) => void;

function fakeEnvironment(options: { viewport?: boolean; active?: EventTarget | null } = {}) {
	const docListeners = new Map<string, Set<FocusListener>>();
	const viewportListeners = new Map<string, Set<() => void>>();
	const viewport = { height: LAYOUT, scale: 1 };

	function add<T>(map: Map<string, Set<T>>, type: string, listener: T) {
		if (!map.has(type)) map.set(type, new Set());
		map.get(type)?.add(listener);
	}

	const env: TypingEnvironment = {
		document: {
			activeElement: options.active ?? null,
			addEventListener: (type, listener) => add(docListeners, type, listener),
			removeEventListener: (type, listener) => docListeners.get(type)?.delete(listener)
		},
		window: {
			innerHeight: LAYOUT,
			visualViewport:
				options.viewport === false
					? null
					: {
							get height() {
								return viewport.height;
							},
							get scale() {
								return viewport.scale;
							},
							addEventListener: (type, listener) => add(viewportListeners, type, listener),
							removeEventListener: (type, listener) => viewportListeners.get(type)?.delete(listener)
						}
		}
	};

	return {
		env,
		focus(target: EventTarget | null, previous: EventTarget | null = null) {
			if (previous !== null) {
				for (const l of docListeners.get('focusout') ?? []) {
					l({ target: previous, relatedTarget: target });
				}
			}
			if (target !== null) for (const l of docListeners.get('focusin') ?? []) l({ target });
		},
		blur(target: EventTarget) {
			for (const l of docListeners.get('focusout') ?? []) l({ target, relatedTarget: null });
		},
		resize(height: number, scale = 1, type: 'resize' | 'scroll' = 'resize') {
			viewport.height = height;
			viewport.scale = scale;
			for (const l of viewportListeners.get(type) ?? []) l();
		},
		listenerCount() {
			let count = 0;
			for (const set of [...docListeners.values(), ...viewportListeners.values()]) {
				count += set.size;
			}
			return count;
		}
	};
}

describe('isTextEntry', () => {
	it('is true for text-like inputs, textarea, and contenteditable', () => {
		for (const type of ['text', 'search', 'email', 'number', 'tel', 'url', 'password', '']) {
			expect(isTextEntry(element({ tagName: 'INPUT', type })), type).toBe(true);
		}
		expect(isTextEntry(element({ tagName: 'INPUT' }))).toBe(true);
		expect(isTextEntry(element({ tagName: 'input', type: 'TEXT' }))).toBe(true);
		expect(isTextEntry(TEXTAREA)).toBe(true);
		expect(isTextEntry(element({ tagName: 'DIV', isContentEditable: true }))).toBe(true);
	});

	it('is false for inputs that open no keyboard', () => {
		for (const type of [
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
		]) {
			expect(isTextEntry(element({ tagName: 'INPUT', type })), type).toBe(false);
		}
	});

	it('is false for buttons, listbox options, select, the picker area, and nothing', () => {
		expect(isTextEntry(BUTTON)).toBe(false);
		expect(isTextEntry(element({ tagName: 'LI', role: 'option', isContentEditable: false }))).toBe(
			false
		);
		expect(isTextEntry(element({ tagName: 'SELECT' }))).toBe(false);
		expect(isTextEntry(element({ tagName: 'DIV', role: 'slider', isContentEditable: false }))).toBe(
			false
		);
		expect(isTextEntry(element({}))).toBe(false);
		expect(isTextEntry(null)).toBe(false);
	});
});

describe('keyboardOpen', () => {
	it('needs focus in text and a shrink of at least KEYBOARD_MIN_SHRINK', () => {
		const shrunk = { height: LAYOUT - KEYBOARD_MIN_SHRINK, scale: 1 };
		expect(keyboardOpen(true, LAYOUT, shrunk)).toBe(true);
		expect(keyboardOpen(false, LAYOUT, shrunk)).toBe(false);
		expect(keyboardOpen(true, LAYOUT, { height: LAYOUT - KEYBOARD_MIN_SHRINK + 1, scale: 1 })).toBe(
			false
		);
		expect(keyboardOpen(true, LAYOUT, null)).toBe(false);
	});

	it('does not count the URL bar collapsing', () => {
		expect(keyboardOpen(true, LAYOUT, { height: LAYOUT - 56, scale: 1 })).toBe(false);
	});

	it('does not count pinch zoom', () => {
		expect(keyboardOpen(true, LAYOUT, { height: LAYOUT / 2.5, scale: 2.5 })).toBe(false);
	});
});

describe('createTyping', () => {
	it('opens only with focus in a text input and a shrunk viewport', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		expect(typing.open).toBe(false);
		expect(typing.viewportHeight).toBeNull();

		fake.focus(TEXT);
		expect(typing.open).toBe(false);
		expect(typing.viewportHeight).toBeNull();

		fake.resize(KEYBOARD_UP);
		expect(typing.open).toBe(true);
		expect(typing.viewportHeight).toBe(KEYBOARD_UP);
		typing.destroy();
	});

	it('stays closed when focus is in a control that opens no keyboard', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		fake.resize(KEYBOARD_UP);
		for (const target of [
			element({ tagName: 'INPUT', type: 'range' }),
			element({ tagName: 'INPUT', type: 'color' }),
			element({ tagName: 'INPUT', type: 'checkbox' }),
			element({ tagName: 'INPUT', type: 'radio' }),
			element({ tagName: 'INPUT', type: 'button' }),
			BUTTON,
			element({ tagName: 'LI', role: 'option' }),
			element({ tagName: 'SELECT' }),
			element({ tagName: 'DIV', role: 'slider' })
		]) {
			fake.focus(target);
			expect(typing.open).toBe(false);
			expect(typing.viewportHeight).toBeNull();
		}
		typing.destroy();
	});

	it('closes when focus leaves the field or the viewport grows back', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		fake.focus(TEXTAREA);
		fake.resize(KEYBOARD_UP);
		expect(typing.open).toBe(true);

		fake.blur(TEXTAREA);
		expect(typing.open).toBe(false);

		fake.focus(TEXT);
		expect(typing.open).toBe(true);
		fake.focus(BUTTON, TEXT);
		expect(typing.open).toBe(false);

		fake.focus(TEXT, BUTTON);
		expect(typing.open).toBe(true);
		fake.resize(LAYOUT);
		expect(typing.open).toBe(false);
		expect(typing.viewportHeight).toBeNull();
		typing.destroy();
	});

	it('follows visualViewport scroll events too', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		fake.focus(TEXT);
		fake.resize(KEYBOARD_UP, 1, 'scroll');
		expect(typing.open).toBe(true);
		typing.destroy();
	});

	it('does not count pinch zoom while typing', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		fake.focus(TEXT);
		fake.resize(LAYOUT / 2, 2);
		expect(typing.open).toBe(false);
		expect(typing.viewportHeight).toBeNull();
		typing.destroy();
	});

	it('starts from the element that already has focus', () => {
		const fake = fakeEnvironment({ active: TEXT });
		const typing = createTyping(fake.env);
		fake.resize(KEYBOARD_UP);
		expect(typing.open).toBe(true);
		typing.destroy();
	});

	it('is always closed without visualViewport', () => {
		const fake = fakeEnvironment({ viewport: false });
		const typing = createTyping(fake.env);
		fake.focus(TEXT);
		expect(typing.open).toBe(false);
		expect(typing.viewportHeight).toBeNull();
		typing.destroy();
	});

	it('removes its listeners on destroy', () => {
		const fake = fakeEnvironment();
		const typing = createTyping(fake.env);
		expect(fake.listenerCount()).toBe(4);
		fake.focus(TEXT);
		typing.destroy();
		expect(fake.listenerCount()).toBe(0);
		fake.resize(KEYBOARD_UP);
		expect(typing.open).toBe(false);
	});
});
