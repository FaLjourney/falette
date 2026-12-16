import { describe, expect, it } from 'vitest';
import { render, ENGINE_VERSION } from './render';
import type { RenderConfig } from './types';
import arcs, { layout } from '../patterns/arcs';
import { createRng } from './prng';
import gradient from '../patterns/gradient';
import hills from '../patterns/hills';
import waves from '../patterns/waves';

const PATTERNS = [arcs, hills, waves, gradient];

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

	it('keempat pola render SVG mandiri yang valid bentuknya', () => {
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

	it('Arcs tanpa celah latar antarbusur di semua seed', () => {
		for (const seed of ['5384', '3192', '1', '42137', '99999']) {
			const svg = render(config('arcs', { seed }), arcs);
			const bg = svg.match(/fill="#fdebea"/g) ?? [];
			// Rect latar + paling banyak satu bukaan tengah; tidak ada celah antarbusur.
			expect(bg.length).toBeLessThanOrEqual(2);
		}
	});

	it('Arcs sebagian seed berongga, warna terbawah selalu sampai dasar', () => {
		const params = { layers: 5, curve: 0.6, focus: 0.5 };
		let hollow = 0;
		let solid = 0;
		for (let seed = 1; seed <= 40; seed++) {
			const discs = layout(5120, 2880, params, createRng(String(seed)));
			const hole = discs.find((d) => d.band < 0);
			if (hole) {
				hollow++;
				// Rongga berhenti di atas dasar: strip warna terbawah tetap terlihat.
				expect(hole.base).toBeGreaterThan(0);
				const svg = render(
					config('arcs', { seed: String(seed), size: { width: 5120, height: 2880 } }),
					arcs
				);
				const holePath = svg.match(/<path d="([^"]+)" fill="#fdebea"\/>/)?.[1] ?? '';
				const ys = [...holePath.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => Number(m[2]));
				expect(Math.max(...ys)).toBeLessThan(2880);
			} else {
				solid++;
			}
			// Cakram warna terbawah selalu berdiri di tepi bawah (cy - r di atas, kaki di dasar).
			const innermost = discs.filter((d) => d.band >= 0).at(-1);
			expect(innermost?.cy).toBeGreaterThan(2880);
		}
		expect(hollow).toBeGreaterThan(0);
		expect(solid).toBeGreaterThan(0);
	});

	it('menolak modul pola yang tidak cocok dengan config', () => {
		expect(() => render(config('arcs'), hills)).toThrow();
	});
});
