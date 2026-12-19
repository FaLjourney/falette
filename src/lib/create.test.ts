import { describe, expect, it } from 'vitest';
import {
	clampSelectedSlot,
	clampSide,
	DEVICE_PRESETS,
	createStateHash,
	detectScreen,
	harmonyColors,
	overlayCategory,
	parseCreateHash,
	pngTooLarge,
	slotPair,
	smallerSize,
	svgCode
} from './create';
import { createHash, downloadName } from './design';
import { ENGINE_VERSION } from './engine/render';

describe('Create hash', () => {
	it('round-trips design, mode, device, params, custom colors, and engine version', () => {
		const state = {
			pattern: 'arcs',
			paletteId: 'senja',
			seed: '12345',
			params: { layers: 7, curve: 0.6 },
			effects: { grain: 0.5 },
			colors: ['ff6b6b', '5b2be0'],
			background: 'f4efe6',
			mode: 'compare' as const,
			deviceId: 'custom',
			width: 1170,
			height: 2532
		};
		const hash = createStateHash(state);
		expect(hash).toContain('v=1');
		expect(hash).toContain(`ev=${ENGINE_VERSION}`);
		expect(hash).toContain('m=pair');
		expect(parseCreateHash(hash)).toEqual({ ...state, engineVersion: ENGINE_VERSION });
		expect(createHash(state)).toContain(`ev=${ENGINE_VERSION}`);
	});

	it('maps retired preset ids in old hashes to their nearest replacement', () => {
		expect(parseCreateHash('#d=and-qhd').deviceId).toBe('and-fhd');
		// Id yang kembali jadi preset sungguhan terbaca persis dirinya.
		expect(parseCreateHash('#d=desk-5k').deviceId).toBe('desk-5k');
		expect(parseCreateHash('#d=ipad-pro-13').deviceId).toBe('ipad-pro-13');
		expect(parseCreateHash('#d=mbp-16').deviceId).toBe('mbp-16');
		expect(parseCreateHash('#p=rings').pattern).toBe('circles');
		expect(parseCreateHash('#p=diagonals').pattern).toBe('stripes');
		expect(parseCreateHash('#p=diamonds').pattern).toBe('diamonds');
	});

	it('partial hash completes to defaults instead of mixing the previous design', () => {
		expect(parseCreateHash('#p=arcs')).toEqual({
			pattern: 'arcs',
			paletteId: 'senja',
			seed: '42137',
			params: {},
			effects: {},
			colors: [],
			background: 'auto',
			mode: 'light',
			engineVersion: ENGINE_VERSION
		});
		// Tanpa device/ukuran: pemanggil memakai layar terdeteksi.
		expect(parseCreateHash('#p=arcs').deviceId).toBeUndefined();
		expect(parseCreateHash('').pattern).toBe('hills');
	});

	it('a lone w or h is completed to a custom size, not lost', () => {
		expect(parseCreateHash('#w=800')).toMatchObject({
			deviceId: 'custom',
			width: 800,
			height: 2532
		});
		expect(parseCreateHash('#h=1000')).toMatchObject({
			deviceId: 'custom',
			width: 1170,
			height: 1000
		});
		expect(parseCreateHash('#d=custom&w=800')).toMatchObject({ width: 800, height: 2532 });
	});

	it('ignores invalid values instead of guessing', () => {
		expect(parseCreateHash('#m=sideways&d=nope&pal=xyz&w=10')).toMatchObject({
			pattern: 'hills',
			paletteId: 'senja',
			colors: [],
			mode: 'light',
			deviceId: 'custom',
			width: 320,
			height: 2532
		});
		expect(parseCreateHash('#p=nope&palette=nope&bg=xyz').pattern).toBe('hills');
		expect(parseCreateHash('#p=nope&palette=nope&bg=xyz').paletteId).toBe('senja');
		expect(parseCreateHash('#w=abc&h=-5').deviceId).toBeUndefined();
	});

	it('validates hash version and seed reasonably, accepts old v/ev forms', () => {
		// Hash lama v=1 tanpa ev, dan format lama tanpa v sama sekali.
		expect(parseCreateHash('#v=1&p=arcs&s=123').engineVersion).toBe(ENGINE_VERSION);
		expect(parseCreateHash('#pattern=arcs&seed=123')).toMatchObject({
			pattern: 'arcs',
			seed: '123'
		});
		// ev lama dipertahankan; ev tak wajar kembali ke versi kini.
		expect(parseCreateHash('#v=1&ev=7').engineVersion).toBe(7);
		for (const bad of ['#ev=abc', '#ev=-1', '#ev=0', '#ev=9999', '#ev=1.5'])
			expect(parseCreateHash(bad).engineVersion).toBe(ENGINE_VERSION);
		// Seed wajar dipertahankan; seed panjang/tak aman kembali ke default.
		expect(parseCreateHash('#s=abc-123_X').seed).toBe('abc-123_X');
		expect(parseCreateHash('#s=../../etc').seed).toBe('42137');
		expect(parseCreateHash(`#s=${'a'.repeat(64)}`).seed).toBe('42137');
	});

	it('clamps the selected color slot when slots shrink', () => {
		expect(clampSelectedSlot(4, 2)).toBe(1);
		expect(clampSelectedSlot(2, 5)).toBe(2);
		expect(clampSelectedSlot(-1, 5)).toBe(0);
		expect(clampSelectedSlot(0, 0)).toBe(0);
		expect(clampSelectedSlot(Number.NaN, 3)).toBe(0);
		expect(clampSelectedSlot(1.9, 5)).toBe(1);
	});
});

describe('Create helpers', () => {
	it('clamps custom sides to 320–7680', () => {
		expect(clampSide(10)).toBe(320);
		expect(clampSide(99999)).toBe(7680);
		expect(clampSide(1170.4)).toBe(1170);
	});

	it('harmony colors are five deterministic hex colors', () => {
		const a = harmonyColors('triadic', 20, 5);
		expect(a).toHaveLength(5);
		expect(a).toEqual(harmonyColors('triadic', 20, 5));
		for (const c of a) expect(c).toMatch(/^[0-9a-f]{6}$/);
		expect(harmonyColors('triadic', 200)).not.toEqual(a);
	});

	it('export filename follows valchora-{pattern}-{mode}-{w}x{h}-{seed}', () => {
		const design = { pattern: 'hills', paletteId: 'senja', seed: '42137', params: {} };
		expect(downloadName(design, 'dark', 1170, 2532, 'png')).toBe(
			'valchora-hills-dark-1170x2532-42137.png'
		);
		expect(downloadName(design, 'light', 720, 1560)).toBe(
			'valchora-hills-light-720x1560-42137.svg'
		);
		expect(downloadName({ ...design, seed: '../../etc/passwd' }, 'light', 720, 1560)).toBe(
			'valchora-hills-light-720x1560-etc-passwd.svg'
		);
	});
});

describe('Create rancangan lama', () => {
	it('detects screen size and matches a preset within 1%', () => {
		expect(detectScreen(393, 852, 3)).toMatchObject({
			width: 1170,
			height: 2532,
			presetId: 'ios-61',
			category: 'phone'
		});
		expect(detectScreen(1920, 1080, 1).presetId).toBe('desk-fhd');
		expect(detectScreen(800, 1280, 1).category).toBe('tablet');
	});
	it('never rotates a landscape laptop into a portrait tablet', () => {
		const fine = { coarsePointer: false, touch: false };
		// MacBook 14" skala default: 1512x982 CSS, DPR 2.
		expect(detectScreen(1512, 982, 2, fine)).toMatchObject({
			width: 3024,
			height: 1964,
			presetId: 'mbp-14',
			category: 'laptop'
		});
		// Laptop 1366x768 tanpa preset persis tetap landscape laptop.
		expect(detectScreen(1366, 768, 1, fine)).toMatchObject({
			width: 1366,
			height: 768,
			category: 'laptop'
		});
		expect(detectScreen(1366, 768, 1, fine).presetId).toBeUndefined();
		// Windows skala 125%: 1920x1080 tampil 1536x864 CSS, DPR 1,25.
		expect(detectScreen(1536, 864, 1.25, fine)).toMatchObject({
			width: 1920,
			height: 1080,
			presetId: 'desk-fhd',
			category: 'desktop'
		});
		// Laptop sentuh: ada sentuh, tetapi pointer utama tetap halus.
		expect(detectScreen(1366, 768, 1, { coarsePointer: false, touch: true })).toMatchObject({
			width: 1366,
			height: 768,
			category: 'laptop'
		});
		// Convertible mode tablet 16:9 juga tidak diputar (rasio bukan tablet).
		expect(detectScreen(1366, 768, 1, { coarsePointer: true, touch: true })).toMatchObject({
			width: 1366,
			height: 768,
			category: 'laptop'
		});
	});
	it('reads touch tablets and phones in portrait in both orientations', () => {
		const coarse = { coarsePointer: true, touch: true };
		// iPad Pro 13" landscape dan potret sama-sama preset potretnya.
		for (const [w, h] of [
			[1376, 1032],
			[1032, 1376]
		])
			expect(detectScreen(w, h, 2, coarse)).toMatchObject({
				width: 2064,
				height: 2752,
				presetId: 'ipad-pro-13',
				category: 'tablet'
			});
		// iPad 11" landscape tanpa preset persis tetap tablet potret.
		expect(detectScreen(1194, 834, 2, coarse)).toMatchObject({
			width: 1668,
			height: 2388,
			category: 'tablet'
		});
		// Ponsel landscape dan potret sama-sama preset potretnya.
		for (const [w, h] of [
			[852, 393],
			[393, 852]
		])
			expect(detectScreen(w, h, 3, coarse)).toMatchObject({
				width: 1170,
				height: 2532,
				presetId: 'ios-61',
				category: 'phone'
			});
	});
	it('preset list: five per category, no duplicate size', () => {
		expect(DEVICE_PRESETS).toHaveLength(20);
		const sizes = DEVICE_PRESETS.map((d) => `${d.width}x${d.height}`);
		expect(new Set(sizes).size).toBe(20);
		for (const category of ['phone', 'tablet', 'laptop', 'desktop'])
			expect(DEVICE_PRESETS.filter((d) => d.category === category)).toHaveLength(5);
	});
	it('detection always yields a usable size, matched or not', () => {
		// Cocok preset: terpilih sebagai preset itu.
		expect(detectScreen(440, 956, 3).presetId).toBe('ios-69');
		// Tidak cocok: ukuran layar sendiri tetap dipakai (baris Layar ini).
		const own = detectScreen(390, 700, 2);
		expect(own.presetId).toBeUndefined();
		expect(own).toMatchObject({ width: 780, height: 1400, category: 'phone' });
		// Hasil deteksi selalu sah jadi isian Custom (320–7680 per sisi).
		expect(detectScreen(100, 100, 1)).toMatchObject({ width: 320, height: 320 });
		expect(detectScreen(8000, 4000, 2)).toMatchObject({ width: 7680, height: 7680 });
	});
	it('overlay category follows ratio', () => {
		expect(overlayCategory(1170, 2532)).toBe('phone');
		expect(overlayCategory(1640, 2360)).toBe('tablet');
		expect(overlayCategory(1920, 1080)).toBe('desktop');
	});
	it('PNG limit and smaller size', () => {
		expect(pngTooLarge(5120, 2880)).toBe(false);
		expect(pngTooLarge(7680, 7680)).toBe(true);
		const s = smallerSize(7680, 7680);
		expect(s.width * s.height).toBeLessThanOrEqual(16_700_000);
		expect(smallerSize(2000, 1000, true)).toEqual({ width: 1414, height: 707 });
	});
	it('slot pair and svg code form', () => {
		const pair = slotPair('ff6b6b');
		expect(pair.light).toBe('#ff6b6b');
		expect(pair.dark).toMatch(/^#[0-9a-f]{6}$/);
		expect(svgCode('<svg><rect/></svg>')).toContain('\n');
	});
});
