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
import halftone from './patterns/halftone';
import flowField from './patterns/flow-field';
import clouds from './patterns/clouds';
import fractal from './patterns/fractal';
import chevron from './patterns/chevron';
import isometricCubes from './patterns/isometric-cubes';
import argyle from './patterns/argyle';
import plaid from './patterns/plaid';
import scales from './patterns/scales';
import memphis from './patterns/memphis';
import terrazzo from './patterns/terrazzo';
import moire from './patterns/moire';
import spirograph from './patterns/spirograph';
import roseCurves from './patterns/rose-curves';
import circlePacking from './patterns/circle-packing';
import ripple from './patterns/ripple';
import plexus from './patterns/plexus';
import maze from './patterns/maze';
import cellularAutomata from './patterns/cellular-automata';
import starfield from './patterns/starfield';
import penrose from './patterns/penrose';
import kaleidoscope from './patterns/kaleidoscope';
import opArt from './patterns/op-art';
import houndstooth from './patterns/houndstooth';
import herringbone from './patterns/herringbone';
import overlappingCircles from './patterns/overlapping-circles';
import metaballs from './patterns/metaballs';
import lSystem from './patterns/l-system';
import stippling from './patterns/stippling';
import crosshatch from './patterns/crosshatch';
import mosaic from './patterns/mosaic';
import circuit from './patterns/circuit';
import ribbons from './patterns/ribbons';
import synthwave from './patterns/synthwave';
import wireframeTerrain from './patterns/wireframe-terrain';
import origami from './patterns/origami';
import crackle from './patterns/crackle';
import agate from './patterns/agate';
import stringArt from './patterns/string-art';
import waveform from './patterns/waveform';
import holographic from './patterns/holographic';
import goldenSpiral from './patterns/golden-spiral';
import hyperbolic from './patterns/hyperbolic';
import chladni from './patterns/chladni';
import tunnel from './patterns/tunnel';
import camouflage from './patterns/camouflage';
import woodGrain from './patterns/wood-grain';
import brick from './patterns/brick';
import knit from './patterns/knit';
import twill from './patterns/twill';
import lightning from './patterns/lightning';
import rainSnow from './patterns/rain-snow';
import skyline from './patterns/skyline';
import fantasyMap from './patterns/fantasy-map';
import streetMap from './patterns/street-map';
import graphPaper from './patterns/graph-paper';
import hudRadar from './patterns/hud-radar';
import marbling from './patterns/marbling';
import reactionDiffusion from './patterns/reaction-diffusion';
import dithering from './patterns/dithering';
import glitch from './patterns/glitch';
import mandelbrot from './patterns/mandelbrot';
import domainWarp from './patterns/domain-warp';
import dla from './patterns/dla';
import digitalRain from './patterns/digital-rain';
import strangeAttractor from './patterns/strange-attractor';
import plasma from './patterns/plasma';
import tieDye from './patterns/tie-dye';
import watercolor from './patterns/watercolor';
import pixelSort from './patterns/pixel-sort';
import ascii from './patterns/ascii';
import fractalFlame from './patterns/fractal-flame';
import newtonFractal from './patterns/newton-fractal';
import batikKawung from './patterns/batik-kawung';
import moonPhases from './patterns/moon-phases';
import riceTerraces from './patterns/rice-terraces';
import bambooGrove from './patterns/bamboo-grove';
import volcano from './patterns/volcano';
import monsteraLeaves from './patterns/monstera-leaves';
import coralReef from './patterns/coral-reef';
import waterfall from './patterns/waterfall';
import desertDunes from './patterns/desert-dunes';
import roseWindow from './patterns/rose-window';
import zellige from './patterns/zellige';
import spiralStaircase from './patterns/spiral-staircase';
import toriiGates from './patterns/torii-gates';
import bridgeTruss from './patterns/bridge-truss';
import pagoda from './patterns/pagoda';
import megaMendung from './patterns/mega-mendung';
import batikParang from './patterns/batik-parang';
import tenunIkat from './patterns/tenun-ikat';
import songket from './patterns/songket';
import ulos from './patterns/ulos';
import kente from './patterns/kente';
import sashiko from './patterns/sashiko';
import kilim from './patterns/kilim';
import orbits from './patterns/orbits';
import eclipse from './patterns/eclipse';
import comets from './patterns/comets';
import zodiacWheel from './patterns/zodiac-wheel';
import globeGraticule from './patterns/globe-graticule';
import bigGlyph from './patterns/big-glyph';
import alphabetGrid from './patterns/alphabet-grid';
import morseCode from './patterns/morse-code';
import ampersand from './patterns/ampersand';
import calligraphyStrokes from './patterns/calligraphy-strokes';
import tangram from './patterns/tangram';
import gears from './patterns/gears';
import pianoKeys from './patterns/piano-keys';
import hotAirBalloons from './patterns/hot-air-balloons';
import paperPlanes from './patterns/paper-planes';
import knightTour from './patterns/knight-tour';
import fingerprint from './patterns/fingerprint';
import rumahGadang from './patterns/rumah-gadang';
import stupaTerraces from './patterns/stupa-terraces';
import wayangKulit from './patterns/wayang-kulit';
import koiPond from './patterns/koi-pond';
import peacockFeathers from './patterns/peacock-feathers';
import murmuration from './patterns/murmuration';
import jellyfish from './patterns/jellyfish';
import dnaHelix from './patterns/dna-helix';
import subwayMap from './patterns/subway-map';
import greekKey from './patterns/greek-key';
import paisley from './patterns/paisley';
import braille from './patterns/braille';
import apollonianGasket from './patterns/apollonian-gasket';
import diamonds from './patterns/diamonds';
import grain from './effects/grain';
import scanlines from './effects/scanlines';
import reededGlass from './effects/reeded-glass';
import lightLeaks from './effects/light-leaks';
import type { EffectModule } from './effects/types';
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
	halftone: halftone,
	'flow-field': flowField,
	clouds: clouds,
	fractal: fractal,
	chevron: chevron,
	'isometric-cubes': isometricCubes,
	argyle: argyle,
	plaid: plaid,
	scales: scales,
	memphis: memphis,
	terrazzo: terrazzo,
	moire: moire,
	spirograph: spirograph,
	'rose-curves': roseCurves,
	'circle-packing': circlePacking,
	ripple: ripple,
	plexus: plexus,
	maze: maze,
	'cellular-automata': cellularAutomata,
	starfield: starfield,
	penrose: penrose,
	kaleidoscope: kaleidoscope,
	'op-art': opArt,
	houndstooth: houndstooth,
	herringbone: herringbone,
	'overlapping-circles': overlappingCircles,
	metaballs: metaballs,
	'l-system': lSystem,
	stippling: stippling,
	crosshatch: crosshatch,
	mosaic: mosaic,
	circuit: circuit,
	ribbons: ribbons,
	synthwave: synthwave,
	'wireframe-terrain': wireframeTerrain,
	origami: origami,
	crackle: crackle,
	agate: agate,
	'string-art': stringArt,
	waveform: waveform,
	holographic: holographic,
	'golden-spiral': goldenSpiral,
	hyperbolic: hyperbolic,
	chladni: chladni,
	tunnel: tunnel,
	camouflage: camouflage,
	'wood-grain': woodGrain,
	brick: brick,
	knit: knit,
	twill: twill,
	lightning: lightning,
	'rain-snow': rainSnow,
	skyline: skyline,
	'fantasy-map': fantasyMap,
	'street-map': streetMap,
	'graph-paper': graphPaper,
	'hud-radar': hudRadar,
	marbling: marbling,
	'reaction-diffusion': reactionDiffusion,
	dithering: dithering,
	glitch: glitch,
	mandelbrot: mandelbrot,
	'domain-warp': domainWarp,
	dla: dla,
	'digital-rain': digitalRain,
	'strange-attractor': strangeAttractor,
	plasma: plasma,
	'tie-dye': tieDye,
	watercolor: watercolor,
	'pixel-sort': pixelSort,
	ascii: ascii,
	'fractal-flame': fractalFlame,
	'newton-fractal': newtonFractal,
	'batik-kawung': batikKawung,
	'moon-phases': moonPhases,
	'rice-terraces': riceTerraces,
	'bamboo-grove': bambooGrove,
	volcano: volcano,
	'monstera-leaves': monsteraLeaves,
	'coral-reef': coralReef,
	waterfall: waterfall,
	'desert-dunes': desertDunes,
	'rose-window': roseWindow,
	zellige: zellige,
	'spiral-staircase': spiralStaircase,
	'torii-gates': toriiGates,
	'bridge-truss': bridgeTruss,
	pagoda: pagoda,
	'mega-mendung': megaMendung,
	'batik-parang': batikParang,
	'tenun-ikat': tenunIkat,
	songket: songket,
	ulos: ulos,
	kente: kente,
	sashiko: sashiko,
	kilim: kilim,
	orbits: orbits,
	eclipse: eclipse,
	comets: comets,
	'zodiac-wheel': zodiacWheel,
	'globe-graticule': globeGraticule,
	'big-glyph': bigGlyph,
	'alphabet-grid': alphabetGrid,
	'morse-code': morseCode,
	ampersand: ampersand,
	'calligraphy-strokes': calligraphyStrokes,
	tangram: tangram,
	gears: gears,
	'piano-keys': pianoKeys,
	'hot-air-balloons': hotAirBalloons,
	'paper-planes': paperPlanes,
	'knight-tour': knightTour,
	fingerprint: fingerprint,
	'rumah-gadang': rumahGadang,
	'stupa-terraces': stupaTerraces,
	'wayang-kulit': wayangKulit,
	'koi-pond': koiPond,
	'peacock-feathers': peacockFeathers,
	murmuration: murmuration,
	jellyfish: jellyfish,
	'dna-helix': dnaHelix,
	'subway-map': subwayMap,
	'greek-key': greekKey,
	paisley: paisley,
	braille: braille,
	'apollonian-gasket': apollonianGasket,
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
	pineForest,
	halftone,
	flowField,
	clouds,
	fractal,
	chevron,
	isometricCubes,
	argyle,
	plaid,
	scales,
	memphis,
	terrazzo,
	moire,
	spirograph,
	roseCurves,
	circlePacking,
	ripple,
	plexus,
	maze,
	cellularAutomata,
	starfield,
	penrose,
	kaleidoscope,
	opArt,
	houndstooth,
	herringbone,
	overlappingCircles,
	metaballs,
	lSystem,
	stippling,
	crosshatch,
	mosaic,
	circuit,
	ribbons,
	synthwave,
	wireframeTerrain,
	origami,
	crackle,
	agate,
	stringArt,
	waveform,
	holographic,
	goldenSpiral,
	hyperbolic,
	chladni,
	tunnel,
	camouflage,
	woodGrain,
	brick,
	knit,
	twill,
	lightning,
	rainSnow,
	skyline,
	fantasyMap,
	streetMap,
	graphPaper,
	hudRadar,
	marbling,
	reactionDiffusion,
	dithering,
	glitch,
	mandelbrot,
	domainWarp,
	dla,
	digitalRain,
	strangeAttractor,
	plasma,
	tieDye,
	watercolor,
	pixelSort,
	ascii,
	fractalFlame,
	newtonFractal,
	batikKawung,
	moonPhases,
	riceTerraces,
	bambooGrove,
	volcano,
	monsteraLeaves,
	coralReef,
	waterfall,
	desertDunes,
	roseWindow,
	zellige,
	spiralStaircase,
	toriiGates,
	bridgeTruss,
	pagoda,
	megaMendung,
	batikParang,
	tenunIkat,
	songket,
	ulos,
	kente,
	sashiko,
	kilim,
	orbits,
	eclipse,
	comets,
	zodiacWheel,
	globeGraticule,
	bigGlyph,
	alphabetGrid,
	morseCode,
	ampersand,
	calligraphyStrokes,
	tangram,
	gears,
	pianoKeys,
	hotAirBalloons,
	paperPlanes,
	knightTour,
	fingerprint,
	rumahGadang,
	stupaTerraces,
	wayangKulit,
	koiPond,
	peacockFeathers,
	murmuration,
	jellyfish,
	dnaHelix,
	subwayMap,
	greekKey,
	paisley,
	braille,
	apollonianGasket
].map(({ id, name, category, thumbParams }) => ({
	id,
	name,
	category,
	thumbParams
}));

/** Efek lapisan opsional di atas pola apa pun, urutan katalog. */
export const EFFECTS: readonly EffectModule[] = [grain, scanlines, reededGlass, lightLeaks];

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
	/** Efek lapisan aktif: id efek -> kekuatan 0–1. Kosong berarti tanpa efek. */
	effects?: Record<string, number>;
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
		PATTERNS[design.pattern],
		EFFECTS.filter((m) => (design.effects?.[m.id] ?? 0) > 0).map((m) => ({
			module: m,
			strength: design.effects![m.id]
		}))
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
	const fx = EFFECTS.filter((m) => (design.effects?.[m.id] ?? 0) > 0)
		.map((m) => `${m.id}:${design.effects![m.id]}`)
		.join(',');
	if (fx) q.set('fx', fx);
	return `#${q.toString()}`;
}
