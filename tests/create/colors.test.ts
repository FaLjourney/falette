import { describe, expect, it } from 'vitest';
import {
	MAX_SLOTS,
	backgroundTooSimilar,
	manualStart,
	nextSlotColor,
	readHex,
	slotHalves,
	usedSlots
} from '../../src/lib/components/create/colors';
import { tintToHex } from '../../src/lib/components/create/picker';
import { hexToOklch, inGamut, oklchToHex, oklchToOklab } from '../../src/lib/engine/color';
import { resolveColors } from '../../src/lib/engine/palette';
import type { Params, PatternModule } from '../../src/lib/engine/types';
import { CURATED_PALETTES } from '../../src/lib/palettes/curated';
import arcs from '../../src/lib/patterns/arcs';
import gradient from '../../src/lib/patterns/gradient';
import hills from '../../src/lib/patterns/hills';
import waves from '../../src/lib/patterns/waves';

const HEX = /^[0-9a-f]{6}$/;
const MANUAL = 'c5e2fd';
/** Largest color count any pattern requests (Arcs and Waves at layers 12). */
const MAX_COLOR_COUNT = 12;

/** Every parameter of a pattern at its default. */
function defaults(pattern: PatternModule): Params {
	return Object.fromEntries(Object.entries(pattern.params).map(([key, def]) => [key, def.default]));
}

function hueDistance(a: number, b: number): number {
	const d = Math.abs(a - b) % 360;
	return Math.min(d, 360 - d);
}

describe('slotHalves (COL-03)', () => {
	it('matches resolveColors for every curated palette, Auto, saved and Manual backgrounds', () => {
		for (const { colors, background } of CURATED_PALETTES) {
			for (const bg of new Set(['auto', background, MANUAL])) {
				const light = resolveColors(colors, bg, 'light', colors.length).colors;
				const dark = resolveColors(colors, bg, 'dark', colors.length).colors;
				expect(slotHalves(colors, bg)).toEqual(
					light.map((hex, i) => ({ light: hex, dark: dark[i] }))
				);
			}
		}
	});
});

describe('backgroundTooSimilar (COL-05)', () => {
	it('never fires for the dark variant of a curated palette', () => {
		for (const { colors, background } of CURATED_PALETTES) {
			for (const bg of new Set(['auto', background])) {
				for (let count = 1; count <= MAX_COLOR_COUNT; count++) {
					expect(resolveColors(colors, bg, 'dark', count).tooSimilar).toBe(false);
				}
			}
		}
	});

	it('never fires for the dark variant of a Manual background (answer 3)', () => {
		for (let count = 1; count <= MAX_COLOR_COUNT; count++) {
			expect(resolveColors([MANUAL], MANUAL, 'dark', count).tooSimilar).toBe(false);
		}
		const slotColors = [...new Set(CURATED_PALETTES.flatMap(({ colors }) => colors))];
		for (let hue = 0; hue < 360; hue += 30) {
			for (const saturation of [0, 0.5, 1]) {
				const bg = tintToHex({ hue, saturation });
				for (const color of slotColors) {
					for (let count = 1; count <= MAX_COLOR_COUNT; count++) {
						expect(resolveColors([color], bg, 'dark', count).tooSimilar).toBe(false);
					}
				}
			}
		}
	});

	it('fires when the background matches the only color', () => {
		expect(backgroundTooSimilar(['f4efe6'], 'f4efe6', 1)).toBe(true);
	});

	it('stays quiet for a clearly different background', () => {
		expect(backgroundTooSimilar(['81b29a', 'f2cc8f', 'e07a5f', '3d405b'], 'auto', 5)).toBe(false);
		expect(backgroundTooSimilar(['3d405b'], 'f4efe6', 1)).toBe(false);
	});

	it('follows the light variant of resolveColors', () => {
		for (const { colors, background } of CURATED_PALETTES) {
			expect(backgroundTooSimilar(colors, background, 5)).toBe(
				resolveColors(colors, background, 'light', 5).tooSimilar
			);
		}
	});
});

describe('usedSlots', () => {
	it('dims the slots a pattern does not draw', () => {
		const laut = CURATED_PALETTES.find(({ id }) => id === 'laut')?.colors ?? [];
		expect(laut).toHaveLength(5);
		expect(usedSlots(laut.length, arcs.colorCount({ layers: 3, curve: 0.6, focus: 0.5 }))).toBe(3);
	});

	it('dims by layers for Hills and Waves, at default, min and max', () => {
		const at = (pattern: PatternModule, layers: number) =>
			usedSlots(MAX_SLOTS, pattern.colorCount({ ...defaults(pattern), layers }));
		expect(at(hills, Number(hills.params.layers.default))).toBe(5);
		expect(at(hills, 3)).toBe(3);
		expect(at(hills, 10)).toBe(5);
		expect(at(waves, Number(waves.params.layers.default))).toBe(5);
		expect(at(waves, 3)).toBe(3);
		expect(at(waves, 12)).toBe(5);
		expect(usedSlots(2, waves.colorCount({ ...defaults(waves), layers: 3 }))).toBe(2);
	});

	it('never dims a Gradient slot', () => {
		const count = gradient.colorCount({});
		for (let length = 1; length <= MAX_SLOTS; length++) {
			expect(usedSlots(length, count)).toBe(length);
		}
	});
});

describe('readHex (COL-03)', () => {
	it.each([
		['#81B29A', '81b29a'],
		['81b29a', '81b29a'],
		[' 81b29a ', '81b29a']
	])('reads %j as %j', (input, expected) => {
		expect(readHex(input)).toBe(expected);
	});

	it.each(['81b29', 'zzzzzz', '#fff', '##81b29a', ''])('rejects %j', (input) => {
		expect(readHex(input)).toBeNull();
	});
});

describe('nextSlotColor', () => {
	it('turns the hue by 30° and keeps lightness and chroma', () => {
		const last = '81b29a';
		const before = hexToOklch(last);
		const target = { l: before.l, c: before.c, h: (before.h + 30) % 360 };
		expect(inGamut(oklchToOklab(target))).toBe(true);
		const after = hexToOklch(nextSlotColor(last));
		expect(hueDistance(after.h, target.h)).toBeLessThan(2);
		expect(Math.abs(after.l - before.l)).toBeLessThan(0.005);
		expect(Math.abs(after.c - before.c)).toBeLessThan(0.005);
	});

	it('wraps the hue past 360°', () => {
		const last = oklchToHex({ l: 0.6, c: 0.08, h: 345 });
		const before = hexToOklch(last);
		expect(before.h).toBeGreaterThan(330);
		const after = hexToOklch(nextSlotColor(last));
		expect(after.h).toBeLessThan(30);
		expect(hueDistance(after.h, (before.h + 30) % 360)).toBeLessThan(3);
	});

	it('always writes a valid HEX, gamut mapped', () => {
		for (const { colors } of CURATED_PALETTES) {
			for (const hex of colors) expect(nextSlotColor(hex)).toMatch(HEX);
		}
		for (const hex of ['000000', 'ffffff', 'ff0000', '0000ff', '00ff00']) {
			expect(nextSlotColor(hex)).toMatch(HEX);
		}
	});
});

describe('manualStart (COL-05)', () => {
	it('starts Manual from the Auto light background shown', () => {
		for (const { colors } of CURATED_PALETTES) {
			const start = manualStart(colors);
			expect(start).toMatch(HEX);
			expect(start).toBe(resolveColors(colors, 'auto', 'light', 1).background.slice(1));
		}
	});
});
