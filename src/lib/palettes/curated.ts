import type { Messages } from '../i18n/index';

/** ID of a curated palette; the same keys name the palettes in the translation files. */
export type PaletteId = keyof Messages['palettes'];

export interface CuratedPalette {
	id: PaletteId;
	/** Light-variant pattern colors as lowercase HEX without `#`, 1–5 entries; the dark variant is derived. */
	colors: readonly string[];
	/** `auto`, or a light-variant HEX of which only hue and chroma are used (COL-05). */
	background: 'auto' | string;
}

/**
 * The 12 curated palettes in the order Create lists them (COL-01). IDs are permanent and never
 * reused, like pattern IDs (PAT-09). The first color tints the Auto background.
 */
export const CURATED_PALETTES: readonly CuratedPalette[] = [
	{ id: 'senja', colors: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'], background: 'auto' },
	{ id: 'fajar', colors: ['cc742c', 'a62b4f', '3a5796', '033c69'], background: 'c5e2fd' },
	{
		id: 'laut',
		colors: ['009b97', '006978', '005890', '054182', '19315e'],
		background: 'auto'
	},
	{ id: 'hutan', colors: ['1aa951', '2e7e6b', '005546', '004031'], background: 'auto' },
	{ id: 'pasir', colors: ['b28d00', '8e2900', '4f2300'], background: 'auto' },
	{ id: 'kabut', colors: ['78b2cb'], background: 'auto' },
	{ id: 'malam', colors: ['282b79', 'e98a35'], background: 'ddd9fe' },
	{ id: 'kelopak', colors: ['d95f81', 'b30f70', '710c59', '511447'], background: 'f7d3df' },
	{
		id: 'kopi',
		colors: ['b2765b', '854e3a', '6a4129', '572f29', '382823'],
		background: 'auto'
	},
	{ id: 'lumut', colors: ['869300', '305d00', '0e3603'], background: 'auto' },
	{ id: 'batu', colors: ['9d988c'], background: 'auto' },
	{ id: 'teduh', colors: ['977db9', '704aab', '36317f', '2b235a'], background: 'auto' }
];

/** Palette of a new design that has none (PRD Appendix B). */
export const DEFAULT_PALETTE_ID: PaletteId = 'senja';
