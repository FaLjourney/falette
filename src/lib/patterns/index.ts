import type { Category, PatternModule } from '../engine/types';

/** What the pattern list needs to know about a pattern without loading its module (ENG-03). */
export interface PatternInfo {
	id: string;
	name: string;
	category: Category;
}

/** Light list of the MVP patterns, in the order Create shows them. IDs are permanent (PAT-09). */
export const PATTERN_LIST: readonly PatternInfo[] = [
	{ id: 'arcs', name: 'Arcs', category: 'landscape' },
	{ id: 'hills', name: 'Hills', category: 'landscape' },
	{ id: 'waves', name: 'Waves', category: 'landscape' },
	{ id: 'gradient', name: 'Gradient', category: 'gradient' },
	{ id: 'rings', name: 'Rings', category: 'geometry' },
	{ id: 'dots', name: 'Dots', category: 'tiles-textiles' },
	{ id: 'diagonals', name: 'Diagonals', category: 'lines-flow' },
	{ id: 'diamonds', name: 'Diamonds', category: 'tiles-textiles' }
];

// One chunk per pattern module (ENG-10). Create loads all eight after mount until lazy loading
// per pattern arrives in phase 2.
const modules: Record<string, () => Promise<{ default: PatternModule }>> = {
	arcs: () => import('./arcs'),
	hills: () => import('./hills'),
	waves: () => import('./waves'),
	gradient: () => import('./gradient'),
	rings: () => import('./rings'),
	dots: () => import('./dots'),
	diagonals: () => import('./diagonals'),
	diamonds: () => import('./diamonds')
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
