import { describe, expect, it } from 'vitest';
import { INITIAL_PATTERNS, PATTERN_LIST, loadPattern } from './index';
import { DIAMONDS_META, PATTERN_META, patternMeta } from './meta';

describe('metadata pola ringan', () => {
	it('150 pola, id unik, urutan sama dengan PATTERN_LIST', () => {
		expect(PATTERN_META).toHaveLength(150);
		expect(new Set(PATTERN_META.map((p) => p.id)).size).toBe(150);
		expect(PATTERN_LIST.map((p) => p.id)).toEqual(PATTERN_META.map((p) => p.id));
		expect(PATTERN_LIST.some((p) => p.id === 'diamonds')).toBe(false);
	});

	it('metadata sama persis dengan modul polanya (nama, kategori, parameter, thumbParams)', async () => {
		for (const meta of [...PATTERN_META, DIAMONDS_META]) {
			const module = await loadPattern(meta.id);
			expect(module.id).toBe(meta.id);
			expect(module.name).toBe(meta.name);
			expect(module.category).toBe(meta.category);
			expect(module.params).toEqual(meta.params);
			expect(module.thumbParams).toEqual(meta.thumbParams);
		}
	});

	it('Diamonds tersembunyi tetap bisa dimuat untuk hash lama, id tak dikenal ditolak', async () => {
		expect(patternMeta('diamonds')).toBe(DIAMONDS_META);
		expect((await loadPattern('diamonds')).id).toBe('diamonds');
		await expect(loadPattern('pola-tidak-ada')).rejects.toThrow('Unknown pattern');
	});

	it('pola awal prerender tersedia statis', () => {
		expect(INITIAL_PATTERNS.hills.id).toBe('hills');
	});
});
