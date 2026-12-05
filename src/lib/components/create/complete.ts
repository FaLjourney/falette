import type { PatternModule } from '../../engine/types';
import { CURATED_PALETTES, DEFAULT_PALETTE_ID } from '../../palettes/curated';
import { normalizeParams, type Design, type Device } from '../../share/link';

/** A design with a device, which is what Create renders: a link without a size gets a detected one. */
export type CompleteDesign = Design & { device: Device };

const DEFAULT_PALETTE = CURATED_PALETTES.find(({ id }) => id === DEFAULT_PALETTE_ID)!;

/** Keys of a design link (PRD Appendix B) that make a hash a design and not just an anchor. */
const DESIGN_KEYS = new Set(['v', 'p', 's', 'pal', 'bg', 'm', 'd', 'w', 'h', 'x']);

/**
 * True when the hash carries at least one design key as `key=value`, whatever the value, so even
 * `#v=2` is a design link. A hash like `#main` or `#faq` is not (SHR-01).
 */
export function hasDesignKeys(hash: string): boolean {
	return (hash.startsWith('#') ? hash.slice(1) : hash).split('&').some((part) => {
		const eq = part.indexOf('=');
		return eq > 0 && DESIGN_KEYS.has(part.slice(0, eq));
	});
}

export interface DesignDefaults {
	/** Module of the default pattern, Arcs. */
	pattern: PatternModule;
	/** Seed of this visit. */
	seed: string;
	/** Result of device detection (DEV-03). */
	device: Device;
}

/**
 * Fills the keys a link leaves out with the Create defaults (PRD Appendix B): Arcs at its default
 * params, the given seed, palette Senja, Auto background, side-by-side view, and the detected
 * device. Keys that came from the link are never replaced.
 */
export function completeDesign(read: Partial<Design>, defaults: DesignDefaults): CompleteDesign {
	return {
		pattern: read.pattern ?? defaults.pattern.id,
		seed: read.seed ?? defaults.seed,
		palette: read.palette ?? [...DEFAULT_PALETTE.colors],
		background: read.background ?? 'auto',
		mode: read.mode ?? 'pair',
		device: read.device ?? defaults.device,
		params: read.params ?? normalizeParams(defaults.pattern.params, {})
	};
}
