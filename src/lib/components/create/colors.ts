import { hexToOklch, oklchToHex } from '../../engine/color';
import { resolveColors } from '../../engine/palette';

/** Most slots a palette can have (COL-03). */
export const MAX_SLOTS = 5;

/** Light and dark half of one slot as drawn, each as `#rrggbb`. */
export interface SlotHalves {
	light: string;
	dark: string;
}

/** Hue step of a new slot in OKLCH degrees. */
const NEXT_SLOT_HUE = 30;

const HEX_INPUT = /^#?([0-9a-f]{6})$/i;

/** Light and dark half of every slot, from resolveColors(palette, background, v, palette.length). */
export function slotHalves(palette: readonly string[], background: string): SlotHalves[] {
	const light = resolveColors(palette, background, 'light', palette.length).colors;
	const dark = resolveColors(palette, background, 'dark', palette.length).colors;
	return light.map((hex, i) => ({ light: hex, dark: dark[i] }));
}

/** How many slots the pattern draws: min(paletteLength, colorCount). */
export function usedSlots(paletteLength: number, colorCount: number): number {
	return Math.min(paletteLength, colorCount);
}

/** COL-05 warning: resolveColors(palette, background, 'light', colorCount).tooSimilar. */
export function backgroundTooSimilar(
	palette: readonly string[],
	background: string,
	colorCount: number
): boolean {
	// Only the light variant is checked: the engine keeps every dark color at least MIN_DL above
	// the dark background, which is more than SIMILAR_DE, so the dark variant never triggers it.
	return resolveColors(palette, background, 'light', colorCount).tooSimilar;
}

/** HEX field: trims, optional leading '#', exactly 6 hex digits, any case → lowercase without '#'; else null. */
export function readHex(input: string): string | null {
	const match = HEX_INPUT.exec(input.trim());
	return match ? match[1].toLowerCase() : null;
}

/** New slot: hue of `last` + 30° in OKLCH, same L and C, gamut mapped; 6 hex digits without '#'. */
export function nextSlotColor(last: string): string {
	const { l, c, h } = hexToOklch(last);
	return oklchToHex({ l, c, h: (h + NEXT_SLOT_HUE) % 360 });
}

/** First Manual background: the Auto light background now shown, 6 hex digits without '#'. */
export function manualStart(palette: readonly string[]): string {
	return resolveColors(palette, 'auto', 'light', 1).background.slice(1);
}
