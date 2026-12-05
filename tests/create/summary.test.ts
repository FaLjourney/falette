import { describe, expect, it } from 'vitest';
import {
	curatedPaletteId,
	deviceSummary,
	paletteSummary
} from '../../src/lib/components/create/summary';
import en from '../../src/lib/i18n/en.json';
import id from '../../src/lib/i18n/id.json';
import { translator } from '../../src/lib/i18n/index';
import { CURATED_PALETTES } from '../../src/lib/palettes/curated';
import presets from '../../src/lib/presets/presets.json';

const tEn = translator(en);
const tId = translator(id);

describe('deviceSummary (DEV-02)', () => {
	it('names every preset from the dictionary of each language', () => {
		for (const { id: preset } of presets) {
			const key = preset as keyof typeof en.presets;
			expect(deviceSummary({ preset }, tEn)).toBe(en.presets[key]);
			expect(deviceSummary({ preset }, tId)).toBe(id.presets[key]);
		}
	});

	it('gives a size that is no preset as width × height', () => {
		expect(deviceSummary({ width: 1000, height: 1000 }, tEn)).toBe('1000 × 1000');
		expect(deviceSummary({ width: 1133, height: 2516 }, tId)).toBe('1133 × 2516');
	});
});

describe('curatedPaletteId and paletteSummary', () => {
	it('names each of the 12 curated palettes', () => {
		for (const palette of CURATED_PALETTES) {
			expect(curatedPaletteId(palette.colors)).toBe(palette.id);
			expect(paletteSummary(palette.colors, tEn)).toBe(en.palettes[palette.id]);
			expect(paletteSummary(palette.colors, tId)).toBe(id.palettes[palette.id]);
		}
	});

	it('calls a palette with one color changed, swapped, missing, or added Custom', () => {
		const senja = ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'];
		const changed = ['81b29a', 'f2cc8f', 'e07a5f', '3d405c'];
		const swapped = ['f2cc8f', '81b29a', 'e07a5f', '3d405b'];
		const missing = senja.slice(0, 3);
		const added = [...senja, 'ffffff'];
		for (const palette of [changed, swapped, missing, added]) {
			expect(curatedPaletteId(palette)).toBeNull();
			expect(paletteSummary(palette, tEn)).toBe('Custom');
			expect(paletteSummary(palette, tId)).toBe('Kustom');
		}
	});

	it('matches regardless of letter case', () => {
		expect(curatedPaletteId(['78B2CB'])).toBe('kabut');
	});
});
