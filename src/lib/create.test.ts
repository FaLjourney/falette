import { describe, expect, it } from 'vitest';
import { clampSide, createStateHash, harmonyColors, parseCreateHash } from './create';
import { downloadName } from './design';

describe('Create hash', () => {
	it('round-trips design, mode, device, params, and custom colors', () => {
		const state = {
			pattern: 'arcs',
			paletteId: 'senja',
			seed: '12345',
			params: { layers: 7, curve: 0.6 },
			colors: ['ff6b6b', '5b2be0'],
			mode: 'compare' as const,
			deviceId: 'custom',
			width: 1170,
			height: 2532
		};
		expect(parseCreateHash(createStateHash(state))).toEqual(state);
	});

	it('ignores invalid values instead of guessing', () => {
		expect(parseCreateHash('#mode=sideways&device=nope&colors=xyz&w=10')).toEqual({ width: 320 });
	});
});

describe('Create helpers', () => {
	it('clamps custom sides to 320–7680', () => {
		expect(clampSide(10)).toBe(320);
		expect(clampSide(99999)).toBe(7680);
		expect(clampSide(1170.4)).toBe(1170);
	});

	it('harmony colors are five deterministic hex colors', () => {
		const a = harmonyColors('triadic', 20);
		expect(a).toHaveLength(5);
		expect(a).toEqual(harmonyColors('triadic', 20));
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
