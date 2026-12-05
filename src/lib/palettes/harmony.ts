import { oklchToHex } from '../engine/color';

/** Hue harmonies of the shuffle-palette button (COL-02), in the order the menu lists them. */
export const HARMONIES = ['analog', 'complementary', 'triadic'] as const;
export type Harmony = (typeof HARMONIES)[number];

/** Hue offset in degrees of slot `i` from the base hue, per harmony (COL-02). */
const HUE_OFFSET: Record<Harmony, (i: number) => number> = {
	analog: (i) => 30 * i,
	complementary: (i) => (i % 2) * 180,
	triadic: (i) => (i % 3) * 120
};

// Lightness of the lightest slot, drawn in [LIGHT_MIN, LIGHT_MAX]. LIGHT_MAX keeps every slot at
// least 0.13 below the light background (BG_LIGHT_L 0.954), clearly above SIMILAR_DE 0.1 even after
// HEX rounding. deltaE OK is never smaller than the lightness gap, and every color the engine draws
// from these slots (slot itself, OKLCH mix between two slots, or a one-slot lightness step) has a
// lightness no higher than the lightest slot, so the Auto background never triggers COL-05.
const LIGHT_MIN = 0.72;
const LIGHT_MAX = 0.82;
// Lightness of the darkest slot, drawn in [DARK_MIN, DARK_MAX]: dark enough to read as a deep
// color, light enough to keep its hue visible. With five slots the smallest step between
// neighbours is (0.72 - 0.45) / 4 ≈ 0.07, so repeated hues (complementary, triadic) stay distinct.
const DARK_MIN = 0.32;
const DARK_MAX = 0.45;
// Moderate OKLCH chroma, drawn in [CHROMA_MIN, CHROMA_MAX]: colorful without most hues leaving
// sRGB; the ones that do are gamut mapped by lowering chroma at the same lightness and hue.
const CHROMA_MIN = 0.08;
const CHROMA_MAX = 0.14;
// Lightness of a one-slot palette: the middle of the light and dark ends.
const SINGLE_SHARE = 0.5;

function between(min: number, max: number, unit: number): number {
	return min + (max - min) * unit;
}

/**
 * `count` colors (1–5) as 6 lowercase hex digits without '#'. `random` returns [0,1).
 * Draws, in this order: base hue, chroma, lightest and darkest lightness. Lightness runs from
 * light to dark across the slots; hues follow the harmony from the base hue.
 */
export function harmonyPalette(harmony: Harmony, count: number, random: () => number): string[] {
	if (!Number.isInteger(count) || count < 1 || count > 5) {
		throw new RangeError(`Palette needs 1 to 5 colors, got ${count}`);
	}
	const base = random() * 360;
	const c = between(CHROMA_MIN, CHROMA_MAX, random());
	const light = between(LIGHT_MIN, LIGHT_MAX, random());
	const dark = between(DARK_MIN, DARK_MAX, random());
	return Array.from({ length: count }, (_, i) => {
		const share = count === 1 ? SINGLE_SHARE : i / (count - 1);
		const l = light + (dark - light) * share;
		const h = (base + HUE_OFFSET[harmony](i)) % 360;
		return oklchToHex({ l, c, h });
	});
}
