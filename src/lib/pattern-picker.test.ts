import { describe, expect, it } from 'vitest';
import type { Category } from './engine/types';
import {
	featuredPatterns,
	filterPatterns,
	groupPatterns,
	patternCategories,
	pickRandomPatternIds,
	type PatternMeta
} from './pattern-picker';

const CATEGORIES: Category[] = [
	'landscape',
	'gradient',
	'geometry',
	'tiles-textiles',
	'organic',
	'math',
	'lines-flow',
	'retro-digital',
	'sky-weather'
];

// 100 pola dummy: membuktikan pemilih siap 100 pola tanpa menambah pola produk.
const DUMMY_100: PatternMeta[] = Array.from({ length: 100 }, (_, i) => ({
	id: `dummy-${i + 1}`,
	name: `Dummy ${String(i + 1).padStart(3, '0')}`,
	category: CATEGORIES[i % CATEGORIES.length]
}));

describe('pemilih pola pada 100 pola dummy', () => {
	it('menemukan semua kategori yang ada, tanpa duplikat', () => {
		expect(patternCategories(DUMMY_100)).toEqual(CATEGORIES);
	});

	it('mengelompokkan 100 pola, tidak ada yang hilang atau ganda', () => {
		const groups = groupPatterns(DUMMY_100);
		expect(groups).toHaveLength(CATEGORIES.length);
		const ids = groups.flatMap((g) => g.patterns.map((p) => p.id));
		expect(ids).toHaveLength(100);
		expect(new Set(ids).size).toBe(100);
		for (const g of groups) {
			expect(g.patterns.every((p) => p.category === g.category)).toBe(true);
		}
	});

	it('menyaring per kategori', () => {
		const landscape = filterPatterns(DUMMY_100, '', 'landscape');
		// Indeks 0, 9, 18, … 99 dari 100 entri.
		expect(landscape).toHaveLength(12);
		expect(landscape.every((p) => p.category === 'landscape')).toBe(true);
		expect(filterPatterns(DUMMY_100, '', 'all')).toHaveLength(100);
	});

	it('mencari nama tanpa peka huruf besar/kecil, bisa digabung kategori', () => {
		expect(filterPatterns(DUMMY_100, 'dummy 007', 'all').map((p) => p.id)).toEqual(['dummy-7']);
		expect(filterPatterns(DUMMY_100, 'DUMMY-42', 'all').map((p) => p.id)).toEqual(['dummy-42']);
		// Dummy 011 berkategori gradient (indeks 10), jadi saringan landscape kosong.
		expect(filterPatterns(DUMMY_100, 'dummy 011', 'gradient')).toHaveLength(1);
		expect(filterPatterns(DUMMY_100, 'dummy 011', 'landscape')).toHaveLength(0);
		expect(filterPatterns(DUMMY_100, 'tidak ada pola ini', 'all')).toHaveLength(0);
	});

	it('mencari dengan kata bahasa Indonesia walau nama tampil Inggris', () => {
		const real: PatternMeta[] = [
			{ id: 'moon-phases', name: 'Moon Phases', category: 'sky-weather' },
			{ id: 'starfield', name: 'Starfield', category: 'sky-weather' },
			{ id: 'pine-forest', name: 'Pine Forest', category: 'landscape' },
			{ id: 'coral-reef', name: 'Coral Reef', category: 'organic' },
			{ id: 'waves', name: 'Waves', category: 'landscape' },
			{ id: 'moiré', name: 'Moiré', category: 'geometry' }
		];
		const ids = (q: string) => filterPatterns(real, q, 'all').map((p) => p.id);
		expect(ids('bulan')).toEqual(['moon-phases']);
		expect(ids('fase bulan')).toEqual(['moon-phases']);
		expect(ids('bintang')).toEqual(['starfield']);
		expect(ids('hutan')).toEqual(['pine-forest']);
		expect(ids('hutan pinus')).toEqual(['pine-forest']);
		// Laut menemukan terumbu karang dan ombak, bukan pola lain.
		expect(ids('laut')).toEqual(['coral-reef', 'waves']);
		expect(ids('ombak')).toEqual(['waves']);
		// Nama Inggris dan tanpa diakritik tetap bisa dicari.
		expect(ids('moon')).toEqual(['moon-phases']);
		expect(ids('moire')).toEqual(['moiré']);
		expect(ids('kucing')).toEqual([]);
		// Alias tetap menghormati saringan kategori.
		expect(filterPatterns(real, 'laut', 'organic').map((p) => p.id)).toEqual(['coral-reef']);
	});

	it('panel kiri tetap 4 baris dan pola terpilih selalu terlihat', () => {
		expect(featuredPatterns(DUMMY_100, 'dummy-1').map((p) => p.id)).toEqual([
			'dummy-1',
			'dummy-2',
			'dummy-3',
			'dummy-4'
		]);
		const withLate = featuredPatterns(DUMMY_100, 'dummy-100');
		expect(withLate).toHaveLength(4);
		expect(withLate.map((p) => p.id)).toContain('dummy-100');
		expect(featuredPatterns(DUMMY_100, 'tidak-ada')).toHaveLength(4);
	});

	it('unggulan acak sesi: 4 id unik dari daftar, undian berbeda memberi hasil berbeda', () => {
		// RNG semu deterministik agar tes tidak bergantung keberuntungan.
		const seeded = (seed: number) => () => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return seed / 2147483648;
		};
		const first = pickRandomPatternIds(DUMMY_100, 4, seeded(42));
		const second = pickRandomPatternIds(DUMMY_100, 4, seeded(7));
		expect(first).toHaveLength(4);
		expect(new Set(first).size).toBe(4);
		expect(first.every((id) => DUMMY_100.some((p) => p.id === id))).toBe(true);
		expect(second).not.toEqual(first);
	});

	it('unggulan mengikuti acakan sesi dan pola terpilih selalu ikut', () => {
		const base = ['dummy-50', 'dummy-60', 'dummy-70', 'dummy-80'];
		// Terpilih di luar acakan menggantikan unggulan terakhir; tiga lainnya tetap.
		expect(featuredPatterns(DUMMY_100, 'dummy-100', 4, base).map((p) => p.id)).toEqual([
			'dummy-50',
			'dummy-60',
			'dummy-70',
			'dummy-100'
		]);
		// Terpilih termasuk acakan: tampil apa adanya.
		expect(featuredPatterns(DUMMY_100, 'dummy-60', 4, base).map((p) => p.id)).toEqual(base);
		// Acakan berisi id tak dikenal/duplikat dilengkapi dari awal daftar.
		expect(
			featuredPatterns(DUMMY_100, 'dummy-1', 4, ['tidak-ada', 'dummy-50', 'dummy-50']).map(
				(p) => p.id
			)
		).toEqual(['dummy-50', 'dummy-1', 'dummy-2', 'dummy-3']);
	});
});
