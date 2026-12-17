import { describe, expect, it } from 'vitest';
import { render, ENGINE_VERSION } from './render';
import type { RenderConfig } from './types';
import arcs, { layout } from '../patterns/arcs';
import { createRng } from './prng';
import hills from '../patterns/hills';
import waves from '../patterns/waves';
import gradient from '../patterns/gradient';
import meshGradient from '../patterns/mesh-gradient';
import blobs from '../patterns/blobs';
import dots from '../patterns/dots';
import stripes from '../patterns/stripes';
import circles from '../patterns/circles';
import lowPoly from '../patterns/low-poly';
import truchet from '../patterns/truchet';
import radialBurst from '../patterns/radial-burst';
import ridgeLines from '../patterns/ridge-lines';
import topography from '../patterns/topography';
import duotoneShapes from '../patterns/duotone-shapes';
import voronoi from '../patterns/voronoi';
import hexagon from '../patterns/hexagon';
import bauhaus from '../patterns/bauhaus';
import phyllotaxis from '../patterns/phyllotaxis';
import papercut from '../patterns/papercut';
import wavyStripes from '../patterns/wavy-stripes';
import mondrian from '../patterns/mondrian';
import conicGradient from '../patterns/conic-gradient';
import pineForest from '../patterns/pine-forest';
import halftone from '../patterns/halftone';
import flowField from '../patterns/flow-field';
import clouds from '../patterns/clouds';
import fractal from '../patterns/fractal';
import chevron from '../patterns/chevron';
import isometricCubes from '../patterns/isometric-cubes';
import argyle from '../patterns/argyle';
import plaid from '../patterns/plaid';
import scales from '../patterns/scales';
import memphis from '../patterns/memphis';
import terrazzo from '../patterns/terrazzo';
import moire from '../patterns/moire';
import spirograph from '../patterns/spirograph';
import roseCurves from '../patterns/rose-curves';
import circlePacking from '../patterns/circle-packing';
import ripple from '../patterns/ripple';
import plexus from '../patterns/plexus';
import maze from '../patterns/maze';
import cellularAutomata from '../patterns/cellular-automata';
import starfield from '../patterns/starfield';
import penrose from '../patterns/penrose';
import kaleidoscope from '../patterns/kaleidoscope';
import opArt from '../patterns/op-art';
import houndstooth from '../patterns/houndstooth';
import herringbone from '../patterns/herringbone';
import overlappingCircles from '../patterns/overlapping-circles';
import metaballs from '../patterns/metaballs';
import lSystem from '../patterns/l-system';
import stippling from '../patterns/stippling';
import crosshatch from '../patterns/crosshatch';
import mosaic from '../patterns/mosaic';
import circuit from '../patterns/circuit';
import ribbons from '../patterns/ribbons';
import synthwave from '../patterns/synthwave';
import wireframeTerrain from '../patterns/wireframe-terrain';
import origami from '../patterns/origami';
import crackle from '../patterns/crackle';
import agate from '../patterns/agate';
import stringArt from '../patterns/string-art';
import waveform from '../patterns/waveform';
import holographic from '../patterns/holographic';
import goldenSpiral from '../patterns/golden-spiral';
import hyperbolic from '../patterns/hyperbolic';
import chladni from '../patterns/chladni';
import tunnel from '../patterns/tunnel';
import camouflage from '../patterns/camouflage';
import woodGrain from '../patterns/wood-grain';
import brick from '../patterns/brick';
import knit from '../patterns/knit';
import twill from '../patterns/twill';
import lightning from '../patterns/lightning';
import rainSnow from '../patterns/rain-snow';
import skyline from '../patterns/skyline';
import fantasyMap from '../patterns/fantasy-map';
import streetMap from '../patterns/street-map';
import graphPaper from '../patterns/graph-paper';
import hudRadar from '../patterns/hud-radar';
import marbling from '../patterns/marbling';
import reactionDiffusion from '../patterns/reaction-diffusion';
import dithering from '../patterns/dithering';
import glitch from '../patterns/glitch';
import mandelbrot from '../patterns/mandelbrot';
import domainWarp from '../patterns/domain-warp';
import dla from '../patterns/dla';
import digitalRain from '../patterns/digital-rain';
import strangeAttractor from '../patterns/strange-attractor';
import plasma from '../patterns/plasma';
import tieDye from '../patterns/tie-dye';
import watercolor from '../patterns/watercolor';
import pixelSort from '../patterns/pixel-sort';
import ascii from '../patterns/ascii';
import fractalFlame from '../patterns/fractal-flame';
import newtonFractal from '../patterns/newton-fractal';
import batikKawung from '../patterns/batik-kawung';
import moonPhases from '../patterns/moon-phases';
import riceTerraces from '../patterns/rice-terraces';
import bambooGrove from '../patterns/bamboo-grove';
import volcano from '../patterns/volcano';
import monsteraLeaves from '../patterns/monstera-leaves';
import coralReef from '../patterns/coral-reef';
import waterfall from '../patterns/waterfall';
import desertDunes from '../patterns/desert-dunes';
import roseWindow from '../patterns/rose-window';
import zellige from '../patterns/zellige';
import spiralStaircase from '../patterns/spiral-staircase';
import toriiGates from '../patterns/torii-gates';
import bridgeTruss from '../patterns/bridge-truss';
import pagoda from '../patterns/pagoda';
import megaMendung from '../patterns/mega-mendung';
import batikParang from '../patterns/batik-parang';
import tenunIkat from '../patterns/tenun-ikat';
import songket from '../patterns/songket';
import ulos from '../patterns/ulos';
import kente from '../patterns/kente';
import sashiko from '../patterns/sashiko';
import kilim from '../patterns/kilim';
import orbits from '../patterns/orbits';
import eclipse from '../patterns/eclipse';
import comets from '../patterns/comets';
import zodiacWheel from '../patterns/zodiac-wheel';
import globeGraticule from '../patterns/globe-graticule';
import bigGlyph from '../patterns/big-glyph';
import alphabetGrid from '../patterns/alphabet-grid';
import morseCode from '../patterns/morse-code';
import ampersand from '../patterns/ampersand';
import calligraphyStrokes from '../patterns/calligraphy-strokes';
import tangram from '../patterns/tangram';
import gears from '../patterns/gears';
import pianoKeys from '../patterns/piano-keys';
import hotAirBalloons from '../patterns/hot-air-balloons';
import paperPlanes from '../patterns/paper-planes';
import knightTour from '../patterns/knight-tour';
import fingerprint from '../patterns/fingerprint';
import rumahGadang from '../patterns/rumah-gadang';
import stupaTerraces from '../patterns/stupa-terraces';
import wayangKulit from '../patterns/wayang-kulit';
import koiPond from '../patterns/koi-pond';
import peacockFeathers from '../patterns/peacock-feathers';
import murmuration from '../patterns/murmuration';
import jellyfish from '../patterns/jellyfish';
import dnaHelix from '../patterns/dna-helix';
import subwayMap from '../patterns/subway-map';
import greekKey from '../patterns/greek-key';
import paisley from '../patterns/paisley';
import braille from '../patterns/braille';
import apollonianGasket from '../patterns/apollonian-gasket';
import grain from '../effects/grain';
import scanlines from '../effects/scanlines';
import reededGlass from '../effects/reeded-glass';
import lightLeaks from '../effects/light-leaks';

const PATTERNS = [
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
];

function config(pattern: string, overrides: Partial<RenderConfig> = {}): RenderConfig {
	return {
		version: ENGINE_VERSION,
		pattern,
		seed: '42137',
		palette: ['ff6b6b', 'ff9ce0', '5b2be0', '3ecfea', 'ffc94a'],
		background: 'auto',
		size: { width: 720, height: 1560 },
		params: {},
		variant: 'light',
		...overrides
	};
}

describe('engine Falette', () => {
	it('deterministik: seed sama menghasilkan SVG identik', () => {
		for (const pattern of PATTERNS) {
			const a = render(config(pattern.id), pattern);
			const b = render(config(pattern.id), pattern);
			expect(a).toBe(b);
		}
	});

	it('seed berbeda menghasilkan SVG berbeda', () => {
		for (const pattern of PATTERNS) {
			const a = render(config(pattern.id), pattern);
			const b = render(config(pattern.id, { seed: '99999' }), pattern);
			expect(a).not.toBe(b);
		}
	});

	it('ke-150 pola render SVG mandiri yang valid bentuknya', () => {
		for (const pattern of PATTERNS) {
			const svg = render(config(pattern.id), pattern);
			expect(svg.startsWith('<svg ')).toBe(true);
			expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
			expect(svg).toContain('viewBox="0 0 720 1560"');
			expect(svg.endsWith('</svg>')).toBe(true);
			expect(svg).not.toContain('<style');
			expect(svg).not.toContain('style=');
		}
	});

	it('varian terang dan gelap berbeda untuk desain yang sama', () => {
		for (const pattern of PATTERNS) {
			const light = render(config(pattern.id, { variant: 'light' }), pattern);
			const dark = render(config(pattern.id, { variant: 'dark' }), pattern);
			expect(light).not.toBe(dark);
		}
	});

	it('ukuran mengikuti permintaan persis', () => {
		const svg = render(config('hills', { size: { width: 1920, height: 1200 } }), hills);
		expect(svg).toContain('width="1920"');
		expect(svg).toContain('height="1200"');
		expect(svg).toContain('viewBox="0 0 1920 1200"');
	});

	it('Arcs sebagian seed berjarak, sebagian rapat, tanpa rongga tengah', () => {
		const params = { layers: 5, curve: 0.6, focus: 0.5 };
		let spaced = 0;
		let tight = 0;
		for (let seed = 1; seed <= 40; seed++) {
			const discs = layout(5120, 2880, params, createRng(String(seed)));
			const gaps = discs.filter((d) => d.band < 0);
			if (gaps.length > 0) {
				spaced++;
				// Celah latar di antara setiap pita, bukan rongga di tengah.
				expect(gaps.length).toBe(params.layers - 1);
				// Celah tidak pernah lebih lebar dari pita warna di atasnya.
				for (let i = 0; i < discs.length - 2; i += 2) {
					const colored = discs[i].r - discs[i + 1].r;
					const gapWidth = discs[i + 1].r - discs[i + 2].r;
					expect(gapWidth).toBeLessThanOrEqual(colored + 1e-9);
				}
			} else {
				tight++;
			}
			// Pita terbawah selalu inti solid terakhir: tidak ada bukaan latar sesudahnya,
			// jadi warna terbawah sampai ke dasar wallpaper.
			expect(discs.at(-1)?.band).toBe(params.layers - 1);
			const svg = render(
				config('arcs', { seed: String(seed), size: { width: 5120, height: 2880 } }),
				arcs
			);
			const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
			// Setiap cakram, termasuk inti terbawah, berdiri di tepi bawah (2880):
			// tidak ada rongga berdasar rata yang berhenti di atas dasar.
			for (const d of paths) expect(d).toContain(' 2880');
		}
		expect(spaced).toBeGreaterThan(0);
		expect(tight).toBeGreaterThan(0);
	});

	it('semua pola: parameter mengubah keluaran dan id unik', () => {
		const ids = PATTERNS.map((p) => p.id);
		expect(new Set(ids).size).toBe(150);
		for (const pattern of PATTERNS) {
			const base = render(config(pattern.id), pattern);
			for (const [key, def] of Object.entries(pattern.params)) {
				const value = def.type === 'number' ? def.max : def.options[def.options.length - 1];
				const changed = render(config(pattern.id, { params: { [key]: value } }), pattern);
				expect(changed, `${pattern.id}.${key}`).not.toBe(base);
			}
		}
	});

	it('efek lapisan: deterministik, mengubah keluaran, kekuatan 0 tanpa efek', () => {
		const base = render(config('hills'), hills);
		for (const module of [grain, scanlines, reededGlass, lightLeaks]) {
			const a = render(config('hills'), hills, [{ module, strength: 0.5 }]);
			const b = render(config('hills'), hills, [{ module, strength: 0.5 }]);
			expect(a, module.id).toBe(b);
			expect(a, module.id).not.toBe(base);
			expect(render(config('hills'), hills, [{ module, strength: 0 }])).toBe(base);
			const dark = render(config('hills', { variant: 'dark' }), hills, [{ module, strength: 0.5 }]);
			expect(dark, module.id).not.toBe(a);
		}
		const all = render(config('hills'), hills, [
			{ module: grain, strength: 0.4 },
			{ module: scanlines, strength: 0.4 },
			{ module: reededGlass, strength: 0.4 },
			{ module: lightLeaks, strength: 0.4 }
		]);
		expect(all).not.toBe(base);
	});

	it('menolak modul pola yang tidak cocok dengan config', () => {
		expect(() => render(config('arcs'), hills)).toThrow();
	});
});
