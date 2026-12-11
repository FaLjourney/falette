import { describe, expect, it } from 'vitest';
import { PALETTES, createRng, galleryCatalog, generateSvg, hashSeed, paletteById } from './index';

const hex = /^#[0-9A-Fa-f]{6}$/;

describe('seeded RNG', () => {
	it('deterministik untuk seed yang sama', () => {
		const a = createRng('halo');
		const b = createRng('halo');
		expect([a(), a(), a()]).toEqual([b(), b(), b()]);
	});

	it('seed berbeda menghasilkan urutan berbeda', () => {
		expect(hashSeed('satu')).not.toBe(hashSeed('dua'));
	});
});

describe('palet', () => {
	it('minimal 12 palet terkurasi dan semua warna valid', () => {
		expect(PALETTES.length).toBeGreaterThanOrEqual(12);
		for (const p of PALETTES) {
			expect(p.colors.length).toBeGreaterThanOrEqual(3);
			for (const c of [...p.colors, p.light, p.dark]) expect(c).toMatch(hex);
		}
	});

	it('paletteById jatuh ke palet pertama untuk id tak dikenal', () => {
		expect(paletteById('tidak-ada')).toBe(PALETTES[0]);
	});
});

describe('generateSvg', () => {
	const base = { seed: 'falette-1', pattern: 'arcs' as const, palette: PALETTES[0] };

	it('deterministik: input sama, output sama persis', () => {
		expect(generateSvg({ ...base, mode: 'terang' })).toBe(generateSvg({ ...base, mode: 'terang' }));
	});

	it('seed berbeda menghasilkan SVG berbeda', () => {
		expect(generateSvg({ ...base, mode: 'terang' })).not.toBe(
			generateSvg({ ...base, seed: 'lain', mode: 'terang' })
		);
	});

	it('mode terang dan gelap berbeda latar', () => {
		const terang = generateSvg({ ...base, mode: 'terang' });
		const gelap = generateSvg({ ...base, mode: 'gelap' });
		expect(terang).toContain(PALETTES[0].light);
		expect(gelap).toContain(PALETTES[0].dark);
		expect(terang).not.toBe(gelap);
	});

	it('semua pola menghasilkan SVG valid', () => {
		for (const pattern of ['arcs', 'hills', 'waves', 'gradient'] as const) {
			const svg = generateSvg({ seed: 'uji', pattern, palette: PALETTES[1], mode: 'gelap' });
			expect(svg.startsWith('<svg')).toBe(true);
			expect(svg.endsWith('</svg>')).toBe(true);
		}
	});

	it('snapshot SVG arcs terang', () => {
		expect(generateSvg({ ...base, mode: 'terang', layers: 4 })).toMatchSnapshot();
	});

	it('snapshot SVG waves gelap', () => {
		expect(
			generateSvg({
				seed: 'ombak',
				pattern: 'waves',
				palette: PALETTES[2],
				mode: 'gelap',
				layers: 5
			})
		).toMatchSnapshot();
	});
});

describe('katalog galeri', () => {
	it('100 item bervariasi lintas pola', () => {
		const items = galleryCatalog(100);
		expect(items).toHaveLength(100);
		expect(new Set(items.map((i) => i.pattern)).size).toBe(4);
	});
});
