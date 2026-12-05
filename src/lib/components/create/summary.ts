import type { MessageKey, Translate } from '../../i18n/index';
import { CURATED_PALETTES, type PaletteId } from '../../palettes/curated';
import type { Device } from '../../share/link';

/**
 * Name of the device in a row title or summary card: the preset's name from the dictionary
 * (DEV-02), or the size itself for "This screen" and Custom.
 */
export function deviceSummary(device: Device, t: Translate): string {
	if ('preset' in device) return t(`presets.${device.preset}` as MessageKey);
	return t('create.summary.size', { width: device.width, height: device.height });
}

/**
 * The curated palette whose colors are exactly these, in this order, or `null` for a palette of
 * one's own. The background plays no part: only `pal` names the palette.
 */
export function curatedPaletteId(palette: readonly string[]): PaletteId | null {
	const match = CURATED_PALETTES.find(
		({ colors }) =>
			colors.length === palette.length &&
			colors.every((color, i) => color === palette[i].toLowerCase())
	);
	return match?.id ?? null;
}

/** Name of the palette in a row title or summary card: a curated name, or Custom. */
export function paletteSummary(palette: readonly string[], t: Translate): string {
	const id = curatedPaletteId(palette);
	return id === null ? t('create.summary.custom') : t(`palettes.${id}`);
}

/** The five parts of the Create panel, in the order of PRD 8.1. */
export const SECTIONS = ['device', 'pattern', 'color', 'mode', 'export'] as const;

export type Section = (typeof SECTIONS)[number];
