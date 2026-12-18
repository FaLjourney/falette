import type { PatternModule } from '../engine/types';
import hills from './hills';
import { PATTERN_META, type PatternMeta } from './meta';

export type { PatternMeta };

/**
 * Daftar ringan 150 pola untuk UI (id, nama, kategori, parameter,
 * thumbParams) tanpa memuat modul polanya. Modul dimuat per kebutuhan
 * lewat loadPattern() — satu chunk per pola (ENG-10).
 */
export const PATTERN_LIST: readonly PatternMeta[] = PATTERN_META;

/**
 * Pola awal kedua halaman (desain bawaan Studio/Create) diimpor statis
 * supaya hasil prerender Home dan Create tetap membawa SVG-nya persis
 * seperti sebelumnya, tanpa menunggu chunk. 149 pola lain + Diamonds
 * tersembunyi dimuat per kebutuhan.
 */
export const INITIAL_PATTERNS: Record<string, PatternModule> = { hills };

// Satu chunk per modul pola (ENG-10); hanya pola yang benar-benar
// ditampilkan/dipakai yang diunduh.
const modules: Record<string, () => Promise<{ default: PatternModule }>> = {
	arcs: () => import('./arcs'),
	waves: () => import('./waves'),
	gradient: () => import('./gradient'),
	'mesh-gradient': () => import('./mesh-gradient'),
	blobs: () => import('./blobs'),
	dots: () => import('./dots'),
	stripes: () => import('./stripes'),
	circles: () => import('./circles'),
	'low-poly': () => import('./low-poly'),
	truchet: () => import('./truchet'),
	'radial-burst': () => import('./radial-burst'),
	'ridge-lines': () => import('./ridge-lines'),
	topography: () => import('./topography'),
	'duotone-shapes': () => import('./duotone-shapes'),
	voronoi: () => import('./voronoi'),
	hexagon: () => import('./hexagon'),
	bauhaus: () => import('./bauhaus'),
	phyllotaxis: () => import('./phyllotaxis'),
	papercut: () => import('./papercut'),
	'wavy-stripes': () => import('./wavy-stripes'),
	mondrian: () => import('./mondrian'),
	'conic-gradient': () => import('./conic-gradient'),
	'pine-forest': () => import('./pine-forest'),
	halftone: () => import('./halftone'),
	'flow-field': () => import('./flow-field'),
	clouds: () => import('./clouds'),
	fractal: () => import('./fractal'),
	chevron: () => import('./chevron'),
	'isometric-cubes': () => import('./isometric-cubes'),
	argyle: () => import('./argyle'),
	plaid: () => import('./plaid'),
	scales: () => import('./scales'),
	memphis: () => import('./memphis'),
	terrazzo: () => import('./terrazzo'),
	moire: () => import('./moire'),
	spirograph: () => import('./spirograph'),
	'rose-curves': () => import('./rose-curves'),
	'circle-packing': () => import('./circle-packing'),
	ripple: () => import('./ripple'),
	plexus: () => import('./plexus'),
	maze: () => import('./maze'),
	'cellular-automata': () => import('./cellular-automata'),
	starfield: () => import('./starfield'),
	penrose: () => import('./penrose'),
	kaleidoscope: () => import('./kaleidoscope'),
	'op-art': () => import('./op-art'),
	houndstooth: () => import('./houndstooth'),
	herringbone: () => import('./herringbone'),
	'overlapping-circles': () => import('./overlapping-circles'),
	metaballs: () => import('./metaballs'),
	'l-system': () => import('./l-system'),
	stippling: () => import('./stippling'),
	crosshatch: () => import('./crosshatch'),
	mosaic: () => import('./mosaic'),
	circuit: () => import('./circuit'),
	ribbons: () => import('./ribbons'),
	synthwave: () => import('./synthwave'),
	'wireframe-terrain': () => import('./wireframe-terrain'),
	origami: () => import('./origami'),
	crackle: () => import('./crackle'),
	agate: () => import('./agate'),
	'string-art': () => import('./string-art'),
	waveform: () => import('./waveform'),
	holographic: () => import('./holographic'),
	'golden-spiral': () => import('./golden-spiral'),
	hyperbolic: () => import('./hyperbolic'),
	chladni: () => import('./chladni'),
	tunnel: () => import('./tunnel'),
	camouflage: () => import('./camouflage'),
	'wood-grain': () => import('./wood-grain'),
	brick: () => import('./brick'),
	knit: () => import('./knit'),
	twill: () => import('./twill'),
	lightning: () => import('./lightning'),
	'rain-snow': () => import('./rain-snow'),
	skyline: () => import('./skyline'),
	'fantasy-map': () => import('./fantasy-map'),
	'street-map': () => import('./street-map'),
	'graph-paper': () => import('./graph-paper'),
	'hud-radar': () => import('./hud-radar'),
	marbling: () => import('./marbling'),
	'reaction-diffusion': () => import('./reaction-diffusion'),
	dithering: () => import('./dithering'),
	glitch: () => import('./glitch'),
	mandelbrot: () => import('./mandelbrot'),
	'domain-warp': () => import('./domain-warp'),
	dla: () => import('./dla'),
	'digital-rain': () => import('./digital-rain'),
	'strange-attractor': () => import('./strange-attractor'),
	plasma: () => import('./plasma'),
	'tie-dye': () => import('./tie-dye'),
	watercolor: () => import('./watercolor'),
	'pixel-sort': () => import('./pixel-sort'),
	ascii: () => import('./ascii'),
	'fractal-flame': () => import('./fractal-flame'),
	'newton-fractal': () => import('./newton-fractal'),
	'batik-kawung': () => import('./batik-kawung'),
	'moon-phases': () => import('./moon-phases'),
	'rice-terraces': () => import('./rice-terraces'),
	'bamboo-grove': () => import('./bamboo-grove'),
	volcano: () => import('./volcano'),
	'monstera-leaves': () => import('./monstera-leaves'),
	'coral-reef': () => import('./coral-reef'),
	waterfall: () => import('./waterfall'),
	'desert-dunes': () => import('./desert-dunes'),
	'rose-window': () => import('./rose-window'),
	zellige: () => import('./zellige'),
	'spiral-staircase': () => import('./spiral-staircase'),
	'torii-gates': () => import('./torii-gates'),
	'bridge-truss': () => import('./bridge-truss'),
	pagoda: () => import('./pagoda'),
	'mega-mendung': () => import('./mega-mendung'),
	'batik-parang': () => import('./batik-parang'),
	'tenun-ikat': () => import('./tenun-ikat'),
	songket: () => import('./songket'),
	ulos: () => import('./ulos'),
	kente: () => import('./kente'),
	sashiko: () => import('./sashiko'),
	kilim: () => import('./kilim'),
	orbits: () => import('./orbits'),
	eclipse: () => import('./eclipse'),
	comets: () => import('./comets'),
	'zodiac-wheel': () => import('./zodiac-wheel'),
	'globe-graticule': () => import('./globe-graticule'),
	'big-glyph': () => import('./big-glyph'),
	'alphabet-grid': () => import('./alphabet-grid'),
	'morse-code': () => import('./morse-code'),
	ampersand: () => import('./ampersand'),
	'calligraphy-strokes': () => import('./calligraphy-strokes'),
	tangram: () => import('./tangram'),
	gears: () => import('./gears'),
	'piano-keys': () => import('./piano-keys'),
	'hot-air-balloons': () => import('./hot-air-balloons'),
	'paper-planes': () => import('./paper-planes'),
	'knight-tour': () => import('./knight-tour'),
	fingerprint: () => import('./fingerprint'),
	'rumah-gadang': () => import('./rumah-gadang'),
	'stupa-terraces': () => import('./stupa-terraces'),
	'wayang-kulit': () => import('./wayang-kulit'),
	'koi-pond': () => import('./koi-pond'),
	'peacock-feathers': () => import('./peacock-feathers'),
	murmuration: () => import('./murmuration'),
	jellyfish: () => import('./jellyfish'),
	'dna-helix': () => import('./dna-helix'),
	'subway-map': () => import('./subway-map'),
	'greek-key': () => import('./greek-key'),
	paisley: () => import('./paisley'),
	braille: () => import('./braille'),
	'apollonian-gasket': () => import('./apollonian-gasket'),
	// Legacy tersembunyi agar loadPattern('diamonds') tetap jalan untuk hash lama.
	diamonds: () => import('./diamonds')
};

/** Loads the module of one pattern. Rejects for an ID that is not known. */
export async function loadPattern(id: string): Promise<PatternModule> {
	if (Object.hasOwn(INITIAL_PATTERNS, id)) return INITIAL_PATTERNS[id];
	if (!Object.hasOwn(modules, id)) {
		throw new Error(`Unknown pattern: ${id}`);
	}
	return (await modules[id]()).default;
}

/** Loads every pattern module, in `PATTERN_LIST` order. */
export function loadPatterns(): Promise<PatternModule[]> {
	return Promise.all(PATTERN_LIST.map(({ id }) => loadPattern(id)));
}
