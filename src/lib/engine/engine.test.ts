import { describe, expect, it } from 'vitest';
import { render, ENGINE_VERSION } from './render';
import type { RenderConfig } from './types';
import arcs, { layout } from '../patterns/arcs';
import { createRng } from './prng';
import gradient from '../patterns/gradient';
import hills from '../patterns/hills';
import waves from '../patterns/waves';
import rings from '../patterns/rings';
import dots from '../patterns/dots';
import diagonals from '../patterns/diagonals';
import diamonds from '../patterns/diamonds';

const PATTERNS = [arcs, hills, waves, gradient, rings, dots, diagonals, diamonds];

function config(pattern: string, overrides: Partial<RenderConfig> = {}): RenderConfig {
	return {
		version: ENGINE_VERSION,
		pattern,
		seed: '42137',
		palette: ['ff6b6b', 'ff9ce0', '5b2be0', '3ecfea', 'ffc94a'],
		background: 'auto',
		size: { width: 720, height: 1560 },
		params: {},
		variant: 'light',
		...overrides
	};
}

describe('engine Falette', () => {
	it('deterministik: seed sama menghasilkan SVG identik', () => {
		for (const pattern of PATTERNS) {
			const a = render(config(pattern.id), pattern);
			const b = render(config(pattern.id), pattern);
			expect(a).toBe(b);
		}
	});

	it('seed berbeda menghasilkan SVG berbeda', () => {
		for (const pattern of PATTERNS) {
			const a = render(config(pattern.id), pattern);
			const b = render(config(pattern.id, { seed: '99999' }), pattern);
			expect(a).not.toBe(b);
		}
	});

	it('kedelapan pola render SVG mandiri yang valid bentuknya', () => {
		for (const pattern of PATTERNS) {
			const svg = render(config(pattern.id), pattern);
			expect(svg.startsWith('<svg ')).toBe(true);
			expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
			expect(svg).toContain('viewBox="0 0 720 1560"');
			expect(svg.endsWith('</svg>')).toBe(true);
			expect(svg).not.toContain('<style');
			expect(svg).not.toContain('style=');
		}
	});

	it('varian terang dan gelap berbeda untuk desain yang sama', () => {
		for (const pattern of PATTERNS) {
			const light = render(config(pattern.id, { variant: 'light' }), pattern);
			const dark = render(config(pattern.id, { variant: 'dark' }), pattern);
			expect(light).not.toBe(dark);
		}
	});

	it('ukuran mengikuti permintaan persis', () => {
		const svg = render(config('hills', { size: { width: 1920, height: 1200 } }), hills);
		expect(svg).toContain('width="1920"');
		expect(svg).toContain('height="1200"');
		expect(svg).toContain('viewBox="0 0 1920 1200"');
	});

	it('Arcs sebagian seed berjarak, sebagian rapat, tanpa rongga tengah', () => {
		const params = { layers: 5, curve: 0.6, focus: 0.5 };
		let spaced = 0;
		let tight = 0;
		for (let seed = 1; seed <= 40; seed++) {
			const discs = layout(5120, 2880, params, createRng(String(seed)));
			const gaps = discs.filter((d) => d.band < 0);
			if (gaps.length > 0) {
				spaced++;
				// Celah latar di antara setiap pita, bukan rongga di tengah.
				expect(gaps.length).toBe(params.layers - 1);
				// Celah tidak pernah lebih lebar dari pita warna di atasnya.
				for (let i = 0; i < discs.length - 2; i += 2) {
					const colored = discs[i].r - discs[i + 1].r;
					const gapWidth = discs[i + 1].r - discs[i + 2].r;
					expect(gapWidth).toBeLessThanOrEqual(colored + 1e-9);
				}
			} else {
				tight++;
			}
			// Pita terbawah selalu inti solid terakhir: tidak ada bukaan latar sesudahnya,
			// jadi warna terbawah sampai ke dasar wallpaper.
			expect(discs.at(-1)?.band).toBe(params.layers - 1);
			const svg = render(
				config('arcs', { seed: String(seed), size: { width: 5120, height: 2880 } }),
				arcs
			);
			const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
			// Setiap cakram, termasuk inti terbawah, berdiri di tepi bawah (2880):
			// tidak ada rongga berdasar rata yang berhenti di atas dasar.
			for (const d of paths) expect(d).toContain(' 2880');
		}
		expect(spaced).toBeGreaterThan(0);
		expect(tight).toBeGreaterThan(0);
	});

	it('pola baru: parameter mengubah keluaran dan id unik', () => {
		const ids = PATTERNS.map((p) => p.id);
		expect(new Set(ids).size).toBe(8);
		for (const pattern of [rings, dots, diagonals, diamonds]) {
			const base = render(config(pattern.id), pattern);
			for (const [key, def] of Object.entries(pattern.params)) {
				if (def.type !== 'number') continue;
				const changed = render(config(pattern.id, { params: { [key]: def.max } }), pattern);
				expect(changed, `${pattern.id}.${key}`).not.toBe(base);
			}
		}
	});

	it('menolak modul pola yang tidak cocok dengan config', () => {
		expect(() => render(config('arcs'), hills)).toThrow();
	});
});
