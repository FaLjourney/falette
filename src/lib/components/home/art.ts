import { resolveColors } from '../../engine/palette';
import { ENGINE_VERSION, render } from '../../engine/render';
import type { Variant } from '../../engine/types';
import { CURATED_PALETTES, DEFAULT_PALETTE_ID } from '../../palettes/curated';
import arcs from '../../patterns/arcs';
import { deviceSize } from '../../presets/detect';

/**
 * The Home sample palette: the blue, pink, coral, and grape of the design system on the paper color
 * (design system, ListRow; FaL's answer 1 in docs/laporan/fase-1b/11-home-statis/rencana.md). The
 * engine derives the dark variant.
 */
export const HOME_PALETTE = ['48dbfb', 'ff9ff3', 'ff6b6b', '5f27cd'];
export const HOME_BACKGROUND = 'fdf6e3';

/** First frame of the hero mockup (HOME-04): Arcs, seed 7, four layers, on an `ios-63` screen. */
export const HERO_FRAME = {
	pattern: 'arcs',
	seed: '7',
	params: { layers: 4 },
	device: { preset: 'ios-63' }
} as const;

export const VARIANTS = ['light', 'dark'] as const satisfies readonly Variant[];

/** Background and four colors of the Home sample palette in one variant. */
export function homeColors(variant: Variant): { background: string; colors: string[] } {
	return resolveColors(HOME_PALETTE, HOME_BACKGROUND, variant, 4);
}

/** The four colors of the default curated palette (Senja) in one variant, for the palette strip. */
export function stripColors(variant: Variant): string[] {
	const senja = CURATED_PALETTES.find(({ id }) => id === DEFAULT_PALETTE_ID);
	if (senja === undefined) throw new Error(`Missing palette: ${DEFAULT_PALETTE_ID}`);
	return resolveColors(senja.colors, senja.background, variant, 4).colors;
}

/** SVG of the first hero frame in one variant: the same string the export would write. */
export function heroWallpaper(variant: Variant): string {
	return render(
		{
			version: ENGINE_VERSION,
			pattern: HERO_FRAME.pattern,
			seed: HERO_FRAME.seed,
			palette: HOME_PALETTE,
			background: HOME_BACKGROUND,
			size: deviceSize(HERO_FRAME.device),
			params: { ...HERO_FRAME.params },
			variant
		},
		arcs
	);
}

/** Width / height of the hero frame's screen. */
export function heroRatio(): number {
	const { width, height } = deviceSize(HERO_FRAME.device);
	return width / height;
}
