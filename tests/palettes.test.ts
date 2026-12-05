import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveColors } from '../src/lib/engine/palette';
import enMessages from '../src/lib/i18n/en.json' with { type: 'json' };
import idMessages from '../src/lib/i18n/id.json' with { type: 'json' };
import { CURATED_PALETTES, DEFAULT_PALETTE_ID } from '../src/lib/palettes/curated';

const HEX = /^[0-9a-f]{6}$/;
const ids = CURATED_PALETTES.map(({ id }) => id);

/** The palette names listed in the COL-01 row of the PRD, in its order. */
function col01Names(): string[] {
	const prd = readFileSync(new URL('../docs/PRD.md', import.meta.url), 'utf8');
	const row = prd.split('\n').find((line) => line.startsWith('| COL-01 |')) ?? '';
	const list = /diterjemahkan: (.+?);/.exec(row)?.[1] ?? '';
	return list.split(/,\s*(?:dan\s+)?/);
}

const byId = (id: string) => CURATED_PALETTES.find((palette) => palette.id === id);

describe('curated palettes (COL-01)', () => {
	it('lists the 12 names of COL-01 in the PRD', () => {
		expect(col01Names()).toEqual([
			'Senja',
			'Fajar',
			'Laut',
			'Hutan',
			'Pasir',
			'Kabut',
			'Malam',
			'Kelopak',
			'Kopi',
			'Lumut',
			'Batu',
			'Teduh'
		]);
	});

	it('has 12 palettes whose IDs are the COL-01 names in lowercase, in the same order', () => {
		expect(ids).toHaveLength(12);
		expect(ids).toEqual(col01Names().map((name) => name.toLowerCase()));
	});

	it('has unique IDs, written with lowercase letters only (permanent like pattern IDs, PAT-09)', () => {
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) {
			expect(id).toMatch(/^[a-z]+$/);
		}
	});

	it('gives every palette 1 to 5 lowercase six-digit HEX colors without #', () => {
		for (const { id, colors } of CURATED_PALETTES) {
			expect(colors.length >= 1 && colors.length <= 5, id).toBe(true);
			for (const color of colors) {
				expect(color, id).toMatch(HEX);
			}
		}
	});

	it('gives every palette the Auto background or a valid light-variant HEX (COL-05)', () => {
		for (const { id, background } of CURATED_PALETTES) {
			expect(background === 'auto' || HEX.test(background), id).toBe(true);
		}
	});

	it('has at least one monochrome and one duotone palette', () => {
		expect(CURATED_PALETTES.some(({ colors }) => colors.length === 1)).toBe(true);
		expect(CURATED_PALETTES.some(({ colors }) => colors.length === 2)).toBe(true);
	});

	it('makes Kabut and Batu monochrome and Malam duotone', () => {
		expect(byId('kabut')?.colors).toHaveLength(1);
		expect(byId('batu')?.colors).toHaveLength(1);
		expect(byId('malam')?.colors).toHaveLength(2);
	});

	it('has Senja with the four colors of the design and the Auto background', () => {
		expect(byId('senja')).toEqual({
			id: 'senja',
			colors: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'],
			background: 'auto'
		});
	});

	it('does not define Senja by the Appendix B example link (e07a5f 3d405b 81b29a)', () => {
		expect(byId('senja')?.colors).not.toEqual(['e07a5f', '3d405b', '81b29a']);
	});

	it('stores a Manual background only for Fajar, Malam and Kelopak', () => {
		const manual = CURATED_PALETTES.filter(({ background }) => background !== 'auto');
		expect(manual.map(({ id }) => id).sort()).toEqual(['fajar', 'kelopak', 'malam']);
		expect(byId('fajar')?.background).toBe('c5e2fd');
		expect(byId('malam')?.background).toBe('ddd9fe');
		expect(byId('kelopak')?.background).toBe('f7d3df');
	});

	it('uses the Auto background for the other nine palettes', () => {
		const auto = CURATED_PALETTES.filter(({ background }) => background === 'auto');
		expect(auto).toHaveLength(9);
	});
});

describe('default palette (Appendix B)', () => {
	it('is Senja', () => {
		expect(DEFAULT_PALETTE_ID).toBe('senja');
	});

	it('is one of the curated palettes', () => {
		expect(ids).toContain(DEFAULT_PALETTE_ID);
	});
});

describe('palette names (NFR Bahasa)', () => {
	const sorted = (keys: string[]) => [...keys].sort();

	it('has a name in both dictionaries for every palette ID and none without a palette', () => {
		expect(sorted(Object.keys(enMessages.palettes))).toEqual(sorted(ids));
		expect(sorted(Object.keys(idMessages.palettes))).toEqual(sorted(ids));
	});

	it('gives every palette a short, non-empty name in both languages', () => {
		for (const messages of [enMessages, idMessages]) {
			for (const [id, name] of Object.entries(messages.palettes)) {
				expect(name.trim(), id).not.toBe('');
				expect(name, id).toBe(name.trim());
			}
		}
	});

	it('writes the Indonesian names as listed in COL-01', () => {
		const names = col01Names();
		expect(ids.map((id) => idMessages.palettes[id])).toEqual(names);
	});

	it('writes the approved English names', () => {
		expect(ids.map((id) => enMessages.palettes[id])).toEqual([
			'Dusk',
			'Dawn',
			'Sea',
			'Forest',
			'Sand',
			'Mist',
			'Night',
			'Petal',
			'Coffee',
			'Moss',
			'Stone',
			'Calm'
		]);
	});
});

describe('curated palettes in the engine (COL-05, ENG-11)', () => {
	const variants = ['light', 'dark'] as const;
	const counts = Array.from({ length: 12 }, (_, i) => i + 1);

	it('never reports a palette as too similar to its background for 1 to 12 colors in both variants', () => {
		const tooSimilar: string[] = [];
		for (const { id, colors, background } of CURATED_PALETTES) {
			for (const variant of variants) {
				for (const count of counts) {
					if (resolveColors(colors, background, variant, count).tooSimilar) {
						tooSimilar.push(`${id} ${variant} ${count}`);
					}
				}
			}
		}
		expect(tooSimilar).toEqual([]);
	});

	it('resolves every palette to exactly the number of colors asked for, as #rrggbb', () => {
		for (const { id, colors, background } of CURATED_PALETTES) {
			for (const variant of variants) {
				for (const count of counts) {
					const resolved = resolveColors(colors, background, variant, count);
					const label = `${id} ${variant} ${count}`;
					expect(resolved.colors, label).toHaveLength(count);
					expect(resolved.background, label).toMatch(/^#[0-9a-f]{6}$/);
					for (const color of resolved.colors) {
						expect(color, label).toMatch(/^#[0-9a-f]{6}$/);
					}
				}
			}
		}
	});

	it('uses the palette colors in order from the first slot when the pattern needs fewer (ENG-11)', () => {
		for (const { id, colors, background } of CURATED_PALETTES) {
			const all = resolveColors(colors, background, 'light', colors.length);
			expect(all.colors, id).toEqual(colors.map((color) => `#${color}`));
			const first = resolveColors(colors, background, 'light', 1);
			expect(first.colors, id).toEqual([`#${colors[0]}`]);
		}
	});
});
