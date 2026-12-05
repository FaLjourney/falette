import { describe, expect, it } from 'vitest';
import {
	HUE_STOPS,
	hexToHsv,
	hexToTint,
	hsvToHex,
	maxBackgroundChroma,
	pointToArea,
	stepArea,
	tintToHex
} from '../../src/lib/components/create/picker';
import { hexToOklch } from '../../src/lib/engine/color';
import { BG_LIGHT_L } from '../../src/lib/engine/color-constants';
import { CURATED_PALETTES } from '../../src/lib/palettes/curated';

const allSlotColors = CURATED_PALETTES.flatMap((palette) => palette.colors);

describe('slot picker (HSV)', () => {
	it('reads primaries and grays', () => {
		expect(hexToHsv('ff0000')).toEqual({ h: 0, s: 1, v: 1 });
		expect(hexToHsv('00ff00')).toEqual({ h: 120, s: 1, v: 1 });
		expect(hexToHsv('0000ff')).toEqual({ h: 240, s: 1, v: 1 });
		expect(hexToHsv('000000')).toEqual({ h: 0, s: 0, v: 0 });
		expect(hexToHsv('ffffff')).toEqual({ h: 0, s: 0, v: 1 });
	});

	it('keeps the given hue for grays, so the strip does not jump', () => {
		expect(hexToHsv('808080', 200).h).toBe(200);
		expect(hexToHsv('000000', 45).h).toBe(45);
	});

	it('writes 6 lowercase hex digits', () => {
		expect(hsvToHex({ h: 0, s: 1, v: 1 })).toBe('ff0000');
		expect(hsvToHex({ h: 60, s: 1, v: 1 })).toBe('ffff00');
		expect(hsvToHex({ h: 180, s: 1, v: 1 })).toBe('00ffff');
		expect(hsvToHex({ h: 300, s: 1, v: 1 })).toBe('ff00ff');
		expect(hsvToHex({ h: 123, s: 0, v: 0 })).toBe('000000');
		expect(hsvToHex({ h: 123, s: 0, v: 1 })).toBe('ffffff');
	});

	it('gives back every curated slot color unchanged', () => {
		for (const hex of allSlotColors) {
			expect(hsvToHex(hexToHsv(hex))).toBe(hex);
		}
	});

	it('steps saturation with left and right, value with up and down', () => {
		const start = { h: 10, s: 0.5, v: 0.5 };
		expect(stepArea(start, 'ArrowRight', false)).toEqual({ h: 10, s: 0.51, v: 0.5 });
		expect(stepArea(start, 'ArrowLeft', false)).toEqual({ h: 10, s: 0.49, v: 0.5 });
		expect(stepArea(start, 'ArrowUp', false)).toEqual({ h: 10, s: 0.5, v: 0.51 });
		expect(stepArea(start, 'ArrowDown', false)).toEqual({ h: 10, s: 0.5, v: 0.49 });
		expect(stepArea(start, 'ArrowUp', true)).toEqual({ h: 10, s: 0.5, v: 0.6 });
		expect(stepArea(start, 'Enter', false)).toBeNull();
	});

	it('stops at the edges of the area', () => {
		expect(stepArea({ h: 0, s: 0.95, v: 0.03 }, 'ArrowRight', true)?.s).toBe(1);
		expect(stepArea({ h: 0, s: 0.95, v: 0.03 }, 'ArrowDown', true)?.v).toBe(0);
	});

	it('maps a point to saturation to the right and value upwards', () => {
		expect(pointToArea(0, 0, 200, 100)).toEqual({ s: 0, v: 1 });
		expect(pointToArea(200, 100, 200, 100)).toEqual({ s: 1, v: 0 });
		expect(pointToArea(50, 25, 200, 100)).toEqual({ s: 0.25, v: 0.75 });
		expect(pointToArea(-20, 300, 200, 100)).toEqual({ s: 0, v: 0 });
	});

	it('draws the strip from red round to red', () => {
		expect(HUE_STOPS[0]).toBe(0);
		expect(HUE_STOPS[HUE_STOPS.length - 1]).toBe(360);
		expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe('ff0000');
	});
});

describe('background picker (hue and saturation)', () => {
	it('stores the light background itself', () => {
		for (const hue of [0, 45, 90, 180, 270, 359]) {
			for (const saturation of [0, 0.3, 1]) {
				const { l } = hexToOklch(tintToHex({ hue, saturation }));
				expect(l).toBeCloseTo(BG_LIGHT_L, 1);
			}
		}
	});

	it('gives a gray at saturation 0', () => {
		const hex = tintToHex({ hue: 120, saturation: 0 });
		expect(hex.slice(0, 2)).toBe(hex.slice(2, 4));
		expect(hex.slice(2, 4)).toBe(hex.slice(4, 6));
	});

	it('reads a gray as saturation 0 with the given hue', () => {
		expect(hexToTint('f0f0f0', 77)).toEqual({ hue: 77, saturation: 0 });
	});

	it('reads back what it wrote', () => {
		for (const hue of [20, 100, 200, 300]) {
			for (const saturation of [0.25, 0.5, 1]) {
				const back = hexToTint(tintToHex({ hue, saturation }));
				expect(back.hue).toBeCloseTo(hue, -1);
				expect(back.saturation).toBeCloseTo(saturation, 1);
			}
		}
	});

	it('reads the saved Manual backgrounds of the curated palettes', () => {
		const manual = CURATED_PALETTES.flatMap((palette) =>
			palette.background === 'auto' ? [] : [palette.background]
		);
		expect(manual.length).toBeGreaterThan(0);
		for (const hex of manual) {
			const { saturation } = hexToTint(hex);
			expect(saturation).toBeGreaterThan(0);
			expect(saturation).toBeLessThanOrEqual(1);
		}
	});

	it('has some chroma to give at every hue', () => {
		for (let hue = 0; hue < 360; hue += 15) {
			expect(maxBackgroundChroma(hue)).toBeGreaterThan(0.01);
		}
	});
});
