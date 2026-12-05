import { ENGINE_VERSION, render } from '../../engine/render';
import type { Params, PatternModule, RenderConfig, Size, Variant } from '../../engine/types';
import { normalizeParams } from '../../share/link';
import type { CompleteDesign } from './complete';
import type { FrameEnvironment } from './frame-scheduler';
import { svgDataUri } from './variants';

/** Shape of the picture in a pattern tile (docs/design-system/components/PatternTile, B6). */
export type TileAspect = '4:3' | '2:1' | '1:1' | '16:10';

/**
 * Canvas each aspect is rendered at. The engine composes for the ratio it is given (DEV-05), so a
 * tile gets its own composition instead of a crop of a larger image.
 */
export const TILE_SIZES: Record<TileAspect, Size> = {
	'4:3': { width: 320, height: 240 },
	'2:1': { width: 320, height: 160 },
	'1:1': { width: 320, height: 320 },
	'16:10': { width: 320, height: 200 }
};

/** Media queries of the tile shapes; the CSS of the pattern panel uses the same widths and height. */
export const TILE_MEDIA = {
	desktop: '(min-width: 1024px)',
	short: '(max-height: 879px)',
	tablet: '(min-width: 600px)'
} as const;

/**
 * Which tile shape the screen shows: 4:3 in the desktop panel, 2:1 on short desktop screens (B6),
 * 16:10 in the sheet from 600 px, and 1:1 in the sheet on phones (answer 4).
 */
export function tileAspect(screen: {
	desktop: boolean;
	short: boolean;
	tablet: boolean;
}): TileAspect {
	if (screen.desktop) return screen.short ? '2:1' : '4:3';
	return screen.tablet ? '16:10' : '1:1';
}

/** What a small picture of a pattern takes from the design (answers 18 and 2). */
export interface ThumbnailInput {
	design: CompleteDesign;
	pattern: PatternModule;
	/** The pattern's own params: its defaults for a tile, the design's params for the Pattern card. */
	params: Params;
	/** Follows the website theme (answer 18 a). */
	variant: Variant;
	size: Size;
}

/** Render config of a small picture: the palette, background, and seed of the design. */
export function thumbnailConfig({
	design,
	pattern,
	params,
	variant,
	size
}: ThumbnailInput): RenderConfig {
	return {
		version: ENGINE_VERSION,
		pattern: pattern.id,
		seed: design.seed,
		palette: design.palette,
		background: design.background,
		size,
		params: normalizeParams(pattern.params, params),
		variant
	};
}

/** A small picture as a `data:` URI for an `<img>`. */
export function renderThumbnail(input: ThumbnailInput): string {
	return svgDataUri(render(thumbnailConfig(input), input.pattern));
}

/** The tile of each pattern at its default params (answers 18 and 19 a). */
export function tileParams(pattern: PatternModule): Params {
	return normalizeParams(pattern.params, {});
}

/** Name of the `performance.measure()` entry of each pass of small pictures, apart from ENG-07's. */
export const THUMBNAIL_MEASURE = 'falette:thumbnails';

/** Entries allowed before all of them are cleared, as for the preview's measure. */
const MAX_MEASURES = 200;

export interface QuietScheduler {
	/** Says something the pictures show has changed; the run waits until changes stop. */
	schedule(): void;
	cancel(): void;
}

const browserFrames: FrameEnvironment = {
	requestFrame: (callback) => requestAnimationFrame(callback),
	cancelFrame: (handle) => cancelAnimationFrame(handle),
	now: () => performance.now()
};

/**
 * Runs `run()` in the first frame after one whole frame without a change (ENG-07). A change before
 * frame N+1 is drawn by the preview in N+1; the pictures come in N+2 at the earliest, so the two
 * never share a frame, and a change in every frame (a drag) keeps putting them off. Each run is
 * timed with `performance.measure(THUMBNAIL_MEASURE)`.
 */
export function createQuietScheduler(
	run: () => void,
	frames: FrameEnvironment = browserFrames
): QuietScheduler {
	let pending: number | null = null;
	let changed = false;

	function frame() {
		if (changed) {
			changed = false;
			pending = frames.requestFrame(frame);
			return;
		}
		pending = null;
		const start = frames.now();
		run();
		if (performance.getEntriesByName(THUMBNAIL_MEASURE, 'measure').length >= MAX_MEASURES) {
			performance.clearMeasures(THUMBNAIL_MEASURE);
		}
		performance.measure(THUMBNAIL_MEASURE, { start, end: frames.now() });
	}

	return {
		schedule() {
			changed = true;
			pending ??= frames.requestFrame(frame);
		},
		cancel() {
			if (pending !== null) {
				frames.cancelFrame(pending);
				pending = null;
			}
			changed = false;
		}
	};
}
