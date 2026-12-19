import { describe, expect, it } from 'vitest';
import {
	render,
	ENGINE_VERSION,
	MAX_RENDER_SIDE,
	parseEngineVersion,
	withEngineVersion
} from './render';
import type { RenderConfig } from './types';
import arcs, { layout } from '../patterns/arcs';
import { createRng } from './prng';
import hills from '../patterns/hills';
import truchet from '../patterns/truchet';
import { loadPatterns } from '../patterns/index';
import grain from '../effects/grain';
import scanlines from '../effects/scanlines';
import reededGlass from '../effects/reeded-glass';
import lightLeaks from '../effects/light-leaks';

const PATTERNS = await loadPatterns();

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

// Beberapa tes me-render ke-200 pola; timeout bawaan 5 detik rapuh di mesin sibuk.
describe('engine Falette', { timeout: 30_000 }, () => {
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

	it('ke-200 pola render SVG mandiri yang valid bentuknya', () => {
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

	it('semua pola: parameter mengubah keluaran dan id unik', () => {
		const ids = PATTERNS.map((p) => p.id);
		expect(new Set(ids).size).toBe(200);
		for (const pattern of PATTERNS) {
			const base = render(config(pattern.id), pattern);
			for (const [key, def] of Object.entries(pattern.params)) {
				const value =
					def.type === 'number'
						? def.default === def.max
							? def.min
							: def.max
						: def.options[def.options.length - 1];
				const changed = render(config(pattern.id, { params: { [key]: value } }), pattern);
				expect(changed, `${pattern.id}.${key}`).not.toBe(base);
			}
		}
	});

	it('efek lapisan: deterministik, mengubah keluaran, kekuatan 0 tanpa efek', () => {
		const base = render(config('hills'), hills);
		for (const module of [grain, scanlines, reededGlass, lightLeaks]) {
			const a = render(config('hills'), hills, [{ module, strength: 0.5 }]);
			const b = render(config('hills'), hills, [{ module, strength: 0.5 }]);
			expect(a, module.id).toBe(b);
			expect(a, module.id).not.toBe(base);
			expect(render(config('hills'), hills, [{ module, strength: 0 }])).toBe(base);
			const dark = render(config('hills', { variant: 'dark' }), hills, [{ module, strength: 0.5 }]);
			expect(dark, module.id).not.toBe(a);
		}
		const all = render(config('hills'), hills, [
			{ module: grain, strength: 0.4 },
			{ module: scanlines, strength: 0.4 },
			{ module: reededGlass, strength: 0.4 },
			{ module: lightLeaks, strength: 0.4 }
		]);
		expect(all).not.toBe(base);
	});

	it('parameter dari tautan dijepit ke skema, pilihan asing ditolak', () => {
		const pattern = {
			...hills,
			params: {
				layers: { type: 'number' as const, min: 1, max: 10, step: 1, default: 4 },
				style: { type: 'choice' as const, options: ['a', 'b'], default: 'a' }
			},
			colorCount: () => 1,
			generate: ({ params }: { params: Record<string, unknown> }) =>
				`<rect data-layers="${params.layers}" data-style="${params.style}"/>`
		};
		const svg = render(
			config(pattern.id, { params: { layers: 1e9, style: 'x' } }),
			pattern as never
		);
		expect(svg).toContain('data-layers="10"');
		expect(svg).toContain('data-style="a"');
	});

	it('menolak modul pola yang tidak cocok dengan config', () => {
		expect(() => render(config('arcs'), hills)).toThrow();
	});

	it('parameter pecahan dari hash di-snap ke grid, semua pola tidak melempar', () => {
		for (const pattern of PATTERNS) {
			const params: Record<string, number> = {};
			for (const [key, def] of Object.entries(pattern.params)) {
				if (def.type !== 'number') continue;
				// Setengah langkah dari default: selalu di luar grid (atau di
				// luar rentang bila default di tepi, lalu dijepit+di-snap).
				params[key] =
					def.default + def.step / 2 <= def.max
						? def.default + def.step / 2
						: def.default - def.step / 2;
			}
			const svg = render(config(pattern.id, { params }), pattern);
			expect(svg.startsWith('<svg '), pattern.id).toBe(true);
			expect(svg, pattern.id).not.toContain('NaN');
			expect(svg, pattern.id).not.toContain('Infinity');
		}
		// Contoh audit Critical 3: layers:5.7 harus sama dengan layers:6.
		expect(render(config('hills', { params: { layers: 5.7 } }), hills)).toBe(
			render(config('hills', { params: { layers: 6 } }), hills)
		);
	});

	it('snap grid: default di luar grid ikut di-snap, kosong jadi min, sampah jadi default', () => {
		const pattern = {
			...hills,
			params: {
				// Grid 0.05, 0.10, …; default 0.22 di luar grid (kasus 21 pola katalog).
				thickness: { type: 'number' as const, min: 0.05, max: 0.6, step: 0.05, default: 0.22 },
				// max 10 di luar grid 0,4,8: nilai raksasa berhenti di 8, bukan 12.
				count: { type: 'number' as const, min: 0, max: 10, step: 4, default: 4 }
			},
			colorCount: () => 1,
			generate: ({ params }: { params: Record<string, unknown> }) =>
				`<rect data-thickness="${params.thickness}" data-count="${params.count}"/>`
		};
		const renderParams = (params: Record<string, number | string>) =>
			render(config(pattern.id, { params }), pattern as never);
		expect(renderParams({})).toContain('data-thickness="0.2"');
		expect(renderParams({ thickness: 0.23 })).toContain('data-thickness="0.25"');
		expect(renderParams({ thickness: '' })).toContain('data-thickness="0.05"');
		expect(renderParams({ thickness: '  ' })).toContain('data-thickness="0.05"');
		expect(renderParams({ thickness: 'abc' })).toContain('data-thickness="0.2"');
		expect(renderParams({ thickness: Number.NaN })).toContain('data-thickness="0.2"');
		expect(renderParams({ count: 1e9 })).toContain('data-count="8"');
	});

	it('ukuran render: 0/negatif/NaN/Infinity ditolak, raksasa dijepit', () => {
		for (const size of [
			{ width: 0, height: 100 },
			{ width: 100, height: -5 },
			{ width: Number.NaN, height: 100 },
			{ width: 100, height: Number.POSITIVE_INFINITY }
		]) {
			expect(() => render(config('hills', { size }), hills), JSON.stringify(size)).toThrow(
				RangeError
			);
		}
		const svg = render(config('hills', { size: { width: 1e9, height: 100 } }), hills);
		expect(svg).toContain(`width="${MAX_RENDER_SIDE}"`);
		expect(svg).toContain(`viewBox="0 0 ${MAX_RENDER_SIDE} 100"`);
	});

	it('efek: kekuatan NaN dilewati, duplikat tidak menumpuk, Infinity dijepit 1', () => {
		const base = render(config('hills'), hills);
		expect(render(config('hills'), hills, [{ module: grain, strength: Number.NaN }])).toBe(base);
		const once = render(config('hills'), hills, [{ module: grain, strength: 0.5 }]);
		expect(
			render(config('hills'), hills, [
				{ module: grain, strength: 0.5 },
				{ module: grain, strength: 0.5 }
			])
		).toBe(once);
		expect(
			render(config('hills'), hills, [{ module: grain, strength: Number.POSITIVE_INFINITY }])
		).toBe(render(config('hills'), hills, [{ module: grain, strength: 1 }]));
	});

	it('versi engine di hash: parse ev= dan tulis ev= tanpa merusak parameter lain', () => {
		expect(parseEngineVersion('#v=1&p=hills')).toEqual({ version: null, status: 'missing' });
		expect(parseEngineVersion(`#v=1&p=hills&ev=${ENGINE_VERSION}`)).toEqual({
			version: ENGINE_VERSION,
			status: 'current'
		});
		expect(parseEngineVersion('#ev=1')).toEqual({ version: 1, status: 'older' });
		expect(parseEngineVersion(`#ev=${ENGINE_VERSION + 1}`)).toEqual({
			version: ENGINE_VERSION + 1,
			status: 'newer'
		});
		for (const bad of ['#ev=abc', '#ev=8.5', '#ev=0', '#ev=-1', '#ev=']) {
			expect(parseEngineVersion(bad), bad).toEqual({ version: null, status: 'invalid' });
		}
		expect(
			parseEngineVersion(`https://valchora.vercel.app/create/#p=hills&ev=${ENGINE_VERSION}`)
		).toEqual({ version: ENGINE_VERSION, status: 'current' });
		const written = withEngineVersion('#v=1&p=hills&x=layers%3A6');
		expect(parseEngineVersion(written).status).toBe('current');
		expect(written).toContain('p=hills');
		expect(written).toContain('x=layers%3A6');
		expect(withEngineVersion('#ev=1&p=hills')).toBe(`#ev=${ENGINE_VERSION}&p=hills`);
		expect(withEngineVersion('')).toBe(`#ev=${ENGINE_VERSION}`);
	});

	it('golden: keluaran render stabil untuk ENGINE_VERSION ini', () => {
		// Naikkan ENGINE_VERSION dan perbarui digest ini bersama-sama setiap
		// perubahan yang mengubah keluaran, agar tautan lama terdeteksi
		// lewat ev= alih-alih berubah diam-diam.
		const digest = (s: string) => {
			let h = 0x811c9dc5;
			for (let i = 0; i < s.length; i++) {
				h ^= s.charCodeAt(i);
				h = Math.imul(h, 0x01000193);
			}
			return `${(h >>> 0).toString(16).padStart(8, '0')}/${s.length}`;
		};
		expect({
			version: ENGINE_VERSION,
			hills: digest(render(config('hills'), hills)),
			arcs: digest(render(config('arcs'), arcs)),
			truchet: digest(render(config('truchet'), truchet)),
			hillsGrain: digest(render(config('hills'), hills, [{ module: grain, strength: 0.5 }]))
		}).toEqual({
			version: 10,
			hills: '7e5bd28e/869',
			arcs: '60a16769/1171',
			truchet: 'f4cddf35/27578',
			hillsGrain: 'aa4fbaea/1519'
		});
	});
});
