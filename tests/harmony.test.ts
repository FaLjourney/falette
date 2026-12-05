import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hexToOklch, inGamut, oklchToOklab } from '../src/lib/engine/color';
import { resolveColors } from '../src/lib/engine/palette';
import type { PatternModule } from '../src/lib/engine/types';
import { HARMONIES, harmonyPalette, type Harmony } from '../src/lib/palettes/harmony';
import arcs from '../src/lib/patterns/arcs';
import gradient from '../src/lib/patterns/gradient';
import hills from '../src/lib/patterns/hills';
import waves from '../src/lib/patterns/waves';

const SEQUENCES = 500;
const COUNTS = [1, 2, 3, 4, 5];
const HEX = /^[0-9a-f]{6}$/;

/** Small seeded LCG (Numerical Recipes constants) as the injected random source. */
function lcg(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 2 ** 32;
	};
}

/** Every color count any pattern can request: each `layers` value in its schema, or the defaults. */
function patternColorCounts(): number[] {
	const modules: PatternModule[] = [arcs, hills, waves, gradient];
	const counts = new Set<number>();
	for (const module of modules) {
		const defaults = Object.fromEntries(
			Object.entries(module.params).map(([key, def]) => [key, def.default])
		);
		const layers = module.params.layers;
		if (layers && layers.type === 'number') {
			for (let n = layers.min; n <= layers.max; n += layers.step) {
				counts.add(module.colorCount({ ...defaults, layers: n }));
			}
		} else {
			counts.add(module.colorCount(defaults));
		}
	}
	return [...counts].sort((a, b) => a - b);
}

function hueDistance(a: number, b: number): number {
	const d = Math.abs(a - b) % 360;
	return Math.min(d, 360 - d);
}

const HUE_STEP: Record<Harmony, (i: number) => number> = {
	analog: (i) => 30 * i,
	complementary: (i) => (i % 2) * 180,
	triadic: (i) => (i % 3) * 120
};

describe('harmonyPalette (COL-02)', () => {
	it('returns one valid, distinct lowercase HEX per slot', () => {
		for (const harmony of HARMONIES) {
			for (const count of COUNTS) {
				const random = lcg(count * 97 + harmony.length);
				for (let s = 0; s < SEQUENCES; s++) {
					const palette = harmonyPalette(harmony, count, random);
					expect(palette).toHaveLength(count);
					for (const hex of palette) expect(hex).toMatch(HEX);
					expect(new Set(palette).size).toBe(count);
				}
			}
		}
	});

	it('is deterministic for the same random source', () => {
		for (const harmony of HARMONIES) {
			for (const count of COUNTS) {
				const a = lcg(42);
				const b = lcg(42);
				for (let s = 0; s < 20; s++) {
					expect(harmonyPalette(harmony, count, a)).toEqual(harmonyPalette(harmony, count, b));
				}
			}
		}
	});

	// One test per harmony, and failures collected instead of one expect per case, so the sweep stays
	// well inside the default timeout on slower CI machines.
	it.each(HARMONIES)(
		'never makes the Auto background too similar, in either variant, for any pattern (%s)',
		(harmony) => {
			const colorCounts = patternColorCounts();
			expect(colorCounts).toContain(12);
			expect(colorCounts).toContain(5);
			const failures: string[] = [];
			for (const count of COUNTS) {
				const random = lcg(1000 + count * 31 + harmony.length);
				for (let s = 0; s < SEQUENCES; s++) {
					const palette = harmonyPalette(harmony, count, random);
					for (const colorCount of [1, ...colorCounts]) {
						for (const variant of ['light', 'dark'] as const) {
							if (resolveColors(palette, 'auto', variant, colorCount).tooSimilar) {
								failures.push(`${palette.join(',')} ${variant} ${colorCount}`);
							}
						}
					}
				}
			}
			expect(failures).toEqual([]);
		}
	);

	it('spaces hues by the harmony for colors that keep their chroma', () => {
		let checked = 0;
		for (const harmony of HARMONIES) {
			for (const count of COUNTS.filter((n) => n > 1)) {
				const random = lcg(7 + count);
				for (let s = 0; s < SEQUENCES; s++) {
					const palette = harmonyPalette(harmony, count, random).map(hexToOklch);
					const base = palette[0];
					palette.forEach((color, i) => {
						const target = (base.h + HUE_STEP[harmony](i)) % 360;
						// Skip colors whose chroma the gamut mapping lowered (the first one included,
						// since the base hue is measured from it): only intact colors carry the step.
						const intact = [color, base].every((c) =>
							inGamut(oklchToOklab({ l: c.l, c: c.c + 0.005, h: c.h }))
						);
						if (!intact || i === 0) return;
						checked++;
						expect(hueDistance(color.h, target)).toBeLessThan(4);
					});
				}
			}
		}
		expect(checked).toBeGreaterThan(1000);
	});

	it('rejects slot counts outside 1–5', () => {
		expect(() => harmonyPalette('analog', 0, lcg(1))).toThrow(RangeError);
		expect(() => harmonyPalette('analog', 6, lcg(1))).toThrow(RangeError);
	});

	it('does not use Math.random itself', () => {
		const source = readFileSync(new URL('../src/lib/palettes/harmony.ts', import.meta.url), 'utf8');
		expect(source).not.toContain('Math.random');
	});
});
