import type { Category, PatternModule } from '../engine/types';

/** What the pattern list needs to know about a pattern without loading its module (ENG-03). */
export interface PatternInfo {
	id: string;
	name: string;
	category: Category;
}

/** Light list of the MVP and phase 2 patterns, in the order Create shows them. IDs are permanent (PAT-09). */
export const PATTERN_LIST: readonly PatternInfo[] = [
	{ id: 'arcs', name: 'Arcs', category: 'landscape' },
	{ id: 'hills', name: 'Hills', category: 'landscape' },
	{ id: 'waves', name: 'Waves', category: 'landscape' },
	{ id: 'gradient', name: 'Gradient', category: 'gradient' },
	{ id: 'mesh-gradient', name: 'Mesh Gradient', category: 'gradient' },
	{ id: 'blobs', name: 'Blobs', category: 'organic' },
	{ id: 'dots', name: 'Dots', category: 'geometry' },
	{ id: 'stripes', name: 'Stripes', category: 'geometry' },
	{ id: 'circles', name: 'Circles', category: 'geometry' },
	{ id: 'low-poly', name: 'Low Poly', category: 'geometry' },
	{ id: 'truchet', name: 'Truchet', category: 'tiles-textiles' },
	{ id: 'radial-burst', name: 'Radial Burst', category: 'lines-flow' },
	{ id: 'ridge-lines', name: 'Ridge Lines', category: 'landscape' },
	{ id: 'topography', name: 'Topography', category: 'landscape' },
	{ id: 'duotone-shapes', name: 'Duotone Shapes', category: 'geometry' },
	{ id: 'voronoi', name: 'Voronoi', category: 'organic' },
	{ id: 'hexagon', name: 'Hexagon', category: 'tiles-textiles' },
	{ id: 'bauhaus', name: 'Bauhaus', category: 'geometry' },
	{ id: 'phyllotaxis', name: 'Phyllotaxis', category: 'math' },
	{ id: 'papercut', name: 'Papercut', category: 'landscape' },
	{ id: 'wavy-stripes', name: 'Wavy Stripes', category: 'lines-flow' },
	{ id: 'mondrian', name: 'Mondrian', category: 'geometry' },
	{ id: 'conic-gradient', name: 'Conic Gradient', category: 'gradient' },
	{ id: 'pine-forest', name: 'Pine Forest', category: 'landscape' }
];

// One chunk per pattern module (ENG-10). Create loads all of them after mount until lazy loading
// per pattern arrives in phase 2.
const modules: Record<string, () => Promise<{ default: PatternModule }>> = {
	arcs: () => import('./arcs'),
	hills: () => import('./hills'),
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
	'pine-forest': () => import('./pine-forest')
};

/** Loads the module of one pattern. Rejects for an ID that is not in `PATTERN_LIST`. */
export async function loadPattern(id: string): Promise<PatternModule> {
	if (!Object.hasOwn(modules, id)) {
		throw new Error(`Unknown pattern: ${id}`);
	}
	return (await modules[id]()).default;
}

/** Loads every pattern module, in `PATTERN_LIST` order. */
export function loadPatterns(): Promise<PatternModule[]> {
	return Promise.all(PATTERN_LIST.map(({ id }) => loadPattern(id)));
}
