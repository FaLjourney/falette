import { render, ENGINE_VERSION } from './engine/render';
import type { Params, PatternModule, Variant } from './engine/types';
import arcs from './patterns/arcs';
import gradient from './patterns/gradient';
import hills from './patterns/hills';
import waves from './patterns/waves';
import { PALETTES } from './palettes';

export const PATTERNS: Record<string, PatternModule> = { arcs, hills, waves, gradient };

/**
 * Daftar pola untuk UI, urutan sama seperti PATTERN_LIST engine. Diambil dari
 * modul yang sudah diimpor statis di sini supaya patterns/index.ts (jalur
 * dynamic import engine) tidak ikut bundle Home — satu jalur impor saja,
 * tanpa peringatan INEFFECTIVE_DYNAMIC_IMPORT.
 */
export const PATTERN_LIST = [arcs, hills, waves, gradient].map(({ id, name, category }) => ({
	id,
	name,
	category
}));

export type Mode = Variant | 'compare';

export interface Design {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
	/** Warna kustom (harmoni/slot Create); bila ada, mengalahkan palet kurasi. */
	colors?: string[];
}

export function paletteColors(paletteId: string): string[] {
	return (PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0]).colors;
}

export function designColors(design: Design): string[] {
	return design.colors?.length ? design.colors : paletteColors(design.paletteId);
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
			palette: designColors(design),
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
	height: number,
	ext: 'svg' | 'png' = 'svg'
): string {
	return `falette-${design.pattern}-${variant}-${width}x${height}-${design.seed}.${ext}`;
}

/** Hash untuk tautan Studio → Create: desain ikut, ukuran dan mode tidak (Q17). */
export function createHash(design: Design): string {
	const q = new URLSearchParams({
		pattern: design.pattern,
		palette: design.paletteId,
		seed: design.seed
	});
	for (const [key, value] of Object.entries(design.params)) q.set(`p.${key}`, String(value));
	if (design.colors?.length) q.set('colors', design.colors.join('.'));
	return `#${q.toString()}`;
}
