import { ENGINE_VERSION, render } from '../../engine/render';
import type { PatternModule, RenderConfig, Variant } from '../../engine/types';
import { deviceSize } from '../../presets/detect';
import type { CompleteDesign } from './complete';

export interface Variants {
	light: string;
	dark: string;
}

function config(design: CompleteDesign, variant: Variant): RenderConfig {
	return {
		version: ENGINE_VERSION,
		pattern: design.pattern,
		seed: design.seed,
		palette: design.palette,
		background: design.background,
		size: deviceSize(design.device),
		params: design.params,
		variant
	};
}

/**
 * Both variants of a design from the same seed and composition, only the colors differ (MODE-01).
 * The SVG is the exact string the export writes.
 */
export function renderVariants(design: CompleteDesign, pattern: PatternModule): Variants {
	return {
		light: render(config(design, 'light'), pattern),
		dark: render(config(design, 'dark'), pattern)
	};
}

/** `data:` URI of an SVG string for an `<img>`; the CSP allows `data:` images. */
export function svgDataUri(svg: string): string {
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
