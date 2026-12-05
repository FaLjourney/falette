import { gamutMap, hexToOklch, oklchToHex, oklchToOklab } from '../../engine/color';
import { BG_LIGHT_L } from '../../engine/color-constants';

/** A slot color in the picker: hue in degrees [0, 360), saturation and value in [0, 1]. */
export interface Hsv {
	h: number;
	s: number;
	v: number;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** sRGB HSV of 6 hex digits without `#`. Grays have no hue of their own: they get `fallbackHue`. */
export function hexToHsv(hex: string, fallbackHue = 0): Hsv {
	const n = parseInt(hex, 16);
	const r = ((n >> 16) & 255) / 255;
	const g = ((n >> 8) & 255) / 255;
	const b = (n & 255) / 255;
	const max = Math.max(r, g, b);
	const d = max - Math.min(r, g, b);
	let h = fallbackHue;
	if (d > 0) {
		if (max === r) h = 60 * (((g - b) / d + 6) % 6);
		else if (max === g) h = 60 * ((b - r) / d + 2);
		else h = 60 * ((r - g) / d + 4);
	}
	return { h: h % 360, s: max === 0 ? 0 : d / max, v: max };
}

/** 6 lowercase hex digits without `#` of an sRGB HSV color. */
export function hsvToHex({ h, s, v }: Hsv): string {
	const channel = (k: number) => {
		const x = (k + h / 60) % 6;
		return v - v * clamp01(s) * Math.max(0, Math.min(x, 4 - x, 1));
	};
	return [channel(5), channel(3), channel(1)]
		.map((c) =>
			Math.round(clamp01(c) * 255)
				.toString(16)
				.padStart(2, '0')
		)
		.join('');
}

/**
 * The picker area after a key press: left and right change saturation, up and down change value,
 * 1% a press or 10% with Shift. Returns `null` for keys the area does not use.
 */
export function stepArea(hsv: Hsv, key: string, large: boolean): Hsv | null {
	const step = large ? 0.1 : 0.01;
	const round = (n: number) => Math.round(clamp01(n) * 100) / 100;
	switch (key) {
		case 'ArrowLeft':
			return { ...hsv, s: round(hsv.s - step) };
		case 'ArrowRight':
			return { ...hsv, s: round(hsv.s + step) };
		case 'ArrowDown':
			return { ...hsv, v: round(hsv.v - step) };
		case 'ArrowUp':
			return { ...hsv, v: round(hsv.v + step) };
		default:
			return null;
	}
}

/**
 * Saturation and value under a point of the area: saturation grows to the right, value grows
 * upwards. `x` and `y` are relative to the area's top left corner, in the same unit as its size.
 */
export function pointToArea(x: number, y: number, width: number, height: number) {
	return { s: clamp01(x / width), v: 1 - clamp01(y / height) };
}

/** Hues of the strip's gradient stops, top to bottom: every 60° and back to red. */
export const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360] as const;

/**
 * The Manual background as the picker shows it (COL-05): an OKLCH hue, and saturation as a share of
 * the strongest chroma a light background of that hue can have. Lightness is locked per variant by
 * the engine, so only hue and chroma of the stored HEX count.
 */
export interface BackgroundTint {
	/** Degrees [0, 360). */
	hue: number;
	/** [0, 1] of `maxBackgroundChroma(hue)`. */
	saturation: number;
}

/** The strongest chroma a light-variant background of this hue has inside sRGB. */
export function maxBackgroundChroma(hue: number): number {
	const { a, b } = gamutMap(oklchToOklab({ l: BG_LIGHT_L, c: 0.4, h: hue }));
	return Math.sqrt(a * a + b * b);
}

/** Hue and saturation of a background HEX. Grays have no hue of their own: they get `fallbackHue`. */
export function hexToTint(hex: string, fallbackHue = 0): BackgroundTint {
	const { c, h } = hexToOklch(hex);
	const max = maxBackgroundChroma(h);
	return {
		hue: c < 1e-4 ? fallbackHue : h,
		saturation: c < 1e-4 || max === 0 ? 0 : clamp01(c / max)
	};
}

/**
 * The HEX stored for a Manual background: the light-variant background itself, which is the color
 * the light preview paints (COL-05). Its hue and chroma are what the engine reads back.
 */
export function tintToHex({ hue, saturation }: BackgroundTint): string {
	return oklchToHex({ l: BG_LIGHT_L, c: clamp01(saturation) * maxBackgroundChroma(hue), h: hue });
}
