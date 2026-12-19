import { describe, expect, it } from 'vitest';
import { renderDesign, type Design } from './design';
import {
	ensurePattern,
	getLoadedPattern,
	isKnownPattern,
	shouldRecoverFromChunkError
} from './pattern-store.svelte';

const design = (pattern: string): Design => ({
	pattern,
	paletteId: 'senja',
	seed: '42137',
	params: {}
});

describe('lazy loading pola', () => {
	it('pola awal Hills sudah termuat dan bisa dirender sinkron', () => {
		expect(getLoadedPattern('hills')?.id).toBe('hills');
		expect(renderDesign(design('hills'), 'light', 360, 640)).toContain('<svg');
	});

	it('pola lain dimuat per kebutuhan lalu bisa dirender, termasuk Diamonds hash lama', async () => {
		expect(isKnownPattern('wayang-kulit')).toBe(true);
		expect(isKnownPattern('diamonds')).toBe(true);
		expect(isKnownPattern('pola-tidak-ada')).toBe(false);
		await ensurePattern('wayang-kulit');
		expect(renderDesign(design('wayang-kulit'), 'dark', 360, 640)).toContain('<svg');
		await ensurePattern('diamonds');
		expect(renderDesign(design('diamonds'), 'light', 360, 640)).toContain('<svg');
	});

	it('pemulihan chunk gagal tidak berputar: jeda 30 detik antar muat ulang', () => {
		expect(shouldRecoverFromChunkError(0, 100_000)).toBe(true);
		expect(shouldRecoverFromChunkError(100_000, 120_000)).toBe(false);
		expect(shouldRecoverFromChunkError(100_000, 130_001)).toBe(true);
	});

	it('render sebelum modul termuat gagal jelas, bukan diam-diam kosong', () => {
		expect(getLoadedPattern('apollonian-gasket')).toBeUndefined();
		expect(() => renderDesign(design('apollonian-gasket'), 'light', 360, 640)).toThrow(
			'Pattern not loaded yet'
		);
	});
});
