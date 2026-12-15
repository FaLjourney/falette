import { describe, expect, it } from 'vitest';
import {
	clampSide,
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
import { downloadName } from './design';

describe('Create hash', () => {
	it('round-trips design, mode, device, params, and custom colors', () => {
		const state = {
			pattern: 'arcs',
			paletteId: 'senja',
			seed: '12345',
			params: { layers: 7, curve: 0.6 },
			colors: ['ff6b6b', '5b2be0'],
			background: 'f4efe6',
			mode: 'compare' as const,
			deviceId: 'custom',
			width: 1170,
			height: 2532
		};
		const hash = createStateHash(state);
		expect(hash).toContain('v=1');
		expect(hash).toContain('m=pair');
		expect(parseCreateHash(hash)).toEqual(state);
	});

	it('ignores invalid values instead of guessing', () => {
		expect(parseCreateHash('#m=sideways&d=nope&pal=xyz&w=10')).toEqual({ width: 320 });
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

	it('export filename follows falette-{pattern}-{mode}-{w}x{h}-{seed}', () => {
		const design = { pattern: 'hills', paletteId: 'senja', seed: '42137', params: {} };
		expect(downloadName(design, 'dark', 1170, 2532, 'png')).toBe(
			'falette-hills-dark-1170x2532-42137.png'
		);
		expect(downloadName(design, 'light', 720, 1560)).toBe('falette-hills-light-720x1560-42137.svg');
	});
});

describe('Create rancangan lama', () => {
	it('detects screen size and matches a preset within 1%', () => {
		expect(detectScreen(393, 852, 3)).toMatchObject({
			width: 1179,
			height: 2556,
			category: 'phone'
		});
		expect(detectScreen(1920, 1080, 1).presetId).toBe('desk-fhd');
		expect(detectScreen(800, 1280, 1).category).toBe('tablet');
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
	it('slot pair and svg code forms', () => {
		const pair = slotPair('ff6b6b');
		expect(pair.light).toBe('#ff6b6b');
		expect(pair.dark).toMatch(/^#[0-9a-f]{6}$/);
		expect(svgCode('<svg><rect/></svg>', false)).toBe('<svg><rect/></svg>');
		expect(svgCode('<svg><rect/></svg>', true)).toContain('\n');
	});
});
