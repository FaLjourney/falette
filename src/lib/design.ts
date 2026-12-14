import { render, ENGINE_VERSION } from './engine/render';
import type { Params, PatternModule, Variant } from './engine/types';
import arcs from './patterns/arcs';
import gradient from './patterns/gradient';
import hills from './patterns/hills';
import waves from './patterns/waves';
import { PALETTES } from './palettes';

export const PATTERNS: Record<string, PatternModule> = { arcs, hills, waves, gradient };

export type Mode = Variant | 'compare';

export interface Design {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
}

export function paletteColors(paletteId: string): string[] {
	return (PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0]).colors;
}

/** Render satu varian desain sebagai string SVG mandiri dari engine resmi. */
export function renderDesign(
	design: Design,
	variant: Variant,
	width: number,
	height: number
): string {
	return render(
		{
			version: ENGINE_VERSION,
			pattern: design.pattern,
			seed: design.seed,
			palette: paletteColors(design.paletteId),
			background: 'auto',
			size: { width, height },
			params: design.params,
			variant
		},
		PATTERNS[design.pattern]
	);
}

/** Nama berkas unduhan mengikuti PRD EXP-05. */
export function downloadName(
	design: Design,
	variant: Variant,
	width: number,
	height: number
): string {
	return `falette-${design.pattern}-${variant}-${width}x${height}-${design.seed}.svg`;
}

/** Hash untuk tautan Studio → Create: desain ikut, ukuran dan mode tidak (Q17). */
export function createHash(design: Design): string {
	const q = new URLSearchParams({
		pattern: design.pattern,
		palette: design.paletteId,
		seed: design.seed
	});
	for (const [key, value] of Object.entries(design.params)) q.set(`p.${key}`, String(value));
	return `#${q.toString()}`;
}
