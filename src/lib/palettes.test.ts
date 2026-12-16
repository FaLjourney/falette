import { describe, expect, it } from 'vitest';
import { PALETTES, featuredPalettes } from './palettes';

describe('palet kurasi', () => {
	it('36 palet, id unik, masing-masing 5 warna HEX tanpa #', () => {
		expect(PALETTES).toHaveLength(36);
		expect(new Set(PALETTES.map((p) => p.id)).size).toBe(36);
		for (const pal of PALETTES) {
			expect(pal.colors).toHaveLength(5);
			for (const c of pal.colors) expect(c).toMatch(/^[0-9a-f]{6}$/);
			expect(pal.name.id.length).toBeGreaterThan(0);
			expect(pal.name.en.length).toBeGreaterThan(0);
		}
	});

	it('panel menampilkan 12, palet terpilih di luar 12 tetap terlihat', () => {
		expect(featuredPalettes(PALETTES[0].id).map((p) => p.id)).toEqual(
			PALETTES.slice(0, 12).map((p) => p.id)
		);
		const last = PALETTES[35];
		const shown = featuredPalettes(last.id);
		expect(shown).toHaveLength(12);
		expect(shown[11].id).toBe(last.id);
		expect(featuredPalettes('tidak-ada')).toHaveLength(12);
	});
});
