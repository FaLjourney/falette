import { render, ENGINE_VERSION } from './engine/render';
import type { Params, PatternModule, Variant } from './engine/types';
import arcs from './patterns/arcs';
import hills from './patterns/hills';
import waves from './patterns/waves';
import gradient from './patterns/gradient';
import meshGradient from './patterns/mesh-gradient';
import blobs from './patterns/blobs';
import dots from './patterns/dots';
import stripes from './patterns/stripes';
import circles from './patterns/circles';
import lowPoly from './patterns/low-poly';
import truchet from './patterns/truchet';
import radialBurst from './patterns/radial-burst';
import ridgeLines from './patterns/ridge-lines';
import topography from './patterns/topography';
import duotoneShapes from './patterns/duotone-shapes';
import voronoi from './patterns/voronoi';
import hexagon from './patterns/hexagon';
import bauhaus from './patterns/bauhaus';
import phyllotaxis from './patterns/phyllotaxis';
import papercut from './patterns/papercut';
import wavyStripes from './patterns/wavy-stripes';
import mondrian from './patterns/mondrian';
import conicGradient from './patterns/conic-gradient';
import pineForest from './patterns/pine-forest';
import diamonds from './patterns/diamonds';
import { PALETTES } from './palettes';

export const PATTERNS: Record<string, PatternModule> = {
	arcs,
	hills,
	waves,
	gradient,
	'mesh-gradient': meshGradient,
	blobs,
	dots,
	stripes,
	circles,
	'low-poly': lowPoly,
	truchet,
	'radial-burst': radialBurst,
	'ridge-lines': ridgeLines,
	topography,
	'duotone-shapes': duotoneShapes,
	voronoi,
	hexagon,
	bauhaus,
	phyllotaxis,
	papercut,
	'wavy-stripes': wavyStripes,
	mondrian,
	'conic-gradient': conicGradient,
	'pine-forest': pineForest,
	// Legacy tersembunyi: Diamonds keluar dari daftar Fase 2, hash lama tetap persis.
	diamonds
};

/**
 * Daftar pola untuk UI, urutan sama seperti PATTERN_LIST engine. Diambil dari
 * modul yang sudah diimpor statis di sini supaya patterns/index.ts (jalur
 * dynamic import engine) tidak ikut bundle Home — satu jalur impor saja,
 * tanpa peringatan INEFFECTIVE_DYNAMIC_IMPORT.
 */
export const PATTERN_LIST = [
	arcs,
	hills,
	waves,
	gradient,
	meshGradient,
	blobs,
	dots,
	stripes,
	circles,
	lowPoly,
	truchet,
	radialBurst,
	ridgeLines,
	topography,
	duotoneShapes,
	voronoi,
	hexagon,
	bauhaus,
	phyllotaxis,
	papercut,
	wavyStripes,
	mondrian,
	conicGradient,
	pineForest
].map(({ id, name, category, thumbParams }) => ({
	id,
	name,
	category,
	thumbParams
}));

export type Mode = Variant | 'compare';

export interface Design {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
	/** Warna kustom (harmoni/slot Create); bila ada, mengalahkan palet kurasi. */
	colors?: string[];
	/** Latar manual HEX tanpa # (COL-05); kosong berarti Otomatis. */
	background?: string;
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
			background: design.background ?? 'auto',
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
	const q = new URLSearchParams({ v: '1', p: design.pattern, s: design.seed });
	if (design.colors?.length) q.set('pal', design.colors.join('.'));
	else q.set('palette', design.paletteId);
	q.set('bg', design.background ?? 'auto');
	const x = Object.entries(design.params)
		.map(([k, v]) => `${k}:${v}`)
		.join(',');
	if (x) q.set('x', x);
	return `#${q.toString()}`;
}
