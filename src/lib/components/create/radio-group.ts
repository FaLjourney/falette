/**
 * Keys of a radio group, for the `onkeydown` of each radio (docs/design-system/components/Choice):
 * arrows, Home, and End move focus to a radio and select it, wrapping at the ends. One Tab stop per group comes from the roving
 * `tabindex` of the radios. A held key does nothing after its first press, so a group cannot write
 * the hash many times a second (B13, as for R).
 */
export function radioKeydown(event: KeyboardEvent) {
	const radio = event.currentTarget;
	if (!(radio instanceof HTMLElement)) return;
	const group = radio.closest('[role="radiogroup"]');
	if (group === null) return;
	const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
	const current = radios.indexOf(radio);
	let next: number;
	switch (event.key) {
		case 'ArrowRight':
		case 'ArrowDown':
			next = (current + 1) % radios.length;
			break;
		case 'ArrowLeft':
		case 'ArrowUp':
			next = (current - 1 + radios.length) % radios.length;
			break;
		case 'Home':
			next = 0;
			break;
		case 'End':
			next = radios.length - 1;
			break;
		default:
			return;
	}
	event.preventDefault();
	if (event.repeat) return;
	radios[next].focus();
	radios[next].click();
}
