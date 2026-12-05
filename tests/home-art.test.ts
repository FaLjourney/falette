import { describe, expect, it } from 'vitest';
import {
	HERO_FRAME,
	HOME_BACKGROUND,
	HOME_PALETTE,
	heroWallpaper,
	homeColors,
	stripColors,
	VARIANTS
} from '../src/lib/components/home/art';
import { resolveColors } from '../src/lib/engine/palette';
import { ENGINE_VERSION, render } from '../src/lib/engine/render';
import { CURATED_PALETTES, DEFAULT_PALETTE_ID } from '../src/lib/palettes/curated';
import arcs from '../src/lib/patterns/arcs';
import { deviceSize } from '../src/lib/presets/detect';

const HEX = /^#[0-9a-f]{6}$/;

// The pictures of Home come from the engine (HOME-04 first frame, HOME-09, FaL's answer 1).
describe('Home pictures', () => {
	it('uses the palette, background, and first frame FaL chose', () => {
		expect(HOME_PALETTE).toEqual(['48dbfb', 'ff9ff3', 'ff6b6b', '5f27cd']);
		expect(HOME_BACKGROUND).toBe('fdf6e3');
		expect(HERO_FRAME).toEqual({
			pattern: 'arcs',
			seed: '7',
			params: { layers: 4 },
			device: { preset: 'ios-63' }
		});
	});

	for (const variant of VARIANTS) {
		it(`the ${variant} mockup wallpaper is what render() writes for the same design`, () => {
			const expected = render(
				{
					version: ENGINE_VERSION,
					pattern: 'arcs',
					seed: '7',
					palette: HOME_PALETTE,
					background: HOME_BACKGROUND,
					size: deviceSize({ preset: 'ios-63' }),
					params: { layers: 4 },
					variant
				},
				arcs
			);
			expect(heroWallpaper(variant)).toBe(expected);
			expect(heroWallpaper(variant)).toBe(heroWallpaper(variant));
		});

		it(`the ${variant} mockup wallpaper has no style attribute or element (ENG-01, T2)`, () => {
			expect(heroWallpaper(variant)).not.toMatch(/\sstyle=|<style/);
		});

		it(`the ${variant} corner and Features colors are the colors of the mockup wallpaper`, () => {
			const { background, colors } = homeColors(variant);
			expect(colors).toHaveLength(4);
			expect([background, ...colors].every((color) => HEX.test(color))).toBe(true);
			const svg = heroWallpaper(variant);
			for (const color of [background, ...colors]) expect(svg).toContain(color);
		});

		it(`the ${variant} palette strip shows the four colors of Senja`, () => {
			const senja = CURATED_PALETTES.find(({ id }) => id === DEFAULT_PALETTE_ID)!;
			expect(stripColors(variant)).toEqual(
				resolveColors(senja.colors, senja.background, variant, 4).colors
			);
		});
	}

	it('the light and dark variants differ', () => {
		expect(heroWallpaper('light')).not.toBe(heroWallpaper('dark'));
		expect(homeColors('light')).not.toEqual(homeColors('dark'));
		expect(stripColors('light')).not.toEqual(stripColors('dark'));
	});
});
