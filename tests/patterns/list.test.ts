import { describe, expect, it } from 'vitest';
import arcs from '../../src/lib/patterns/arcs';
import gradient from '../../src/lib/patterns/gradient';
import hills from '../../src/lib/patterns/hills';
import { loadPattern, loadPatterns, PATTERN_LIST } from '../../src/lib/patterns/index';
import waves from '../../src/lib/patterns/waves';

/** The four MVP pattern modules in the order Create lists them (PAT-01). */
const modules = [arcs, hills, waves, gradient];

describe('PATTERN_LIST (ENG-03)', () => {
	it('equals the id, name and category of the four modules, in that order', () => {
		expect(PATTERN_LIST).toEqual(modules.map(({ id, name, category }) => ({ id, name, category })));
	});

	it('lists the four MVP patterns by their permanent IDs and names (PAT-09)', () => {
		expect(PATTERN_LIST.map(({ id, name }) => [id, name])).toEqual([
			['arcs', 'Arcs'],
			['hills', 'Hills'],
			['waves', 'Waves'],
			['gradient', 'Gradient']
		]);
	});

	it('puts Arcs, Hills and Waves in Landscape and Gradient in Gradient, as the catalog does', () => {
		expect(PATTERN_LIST.map(({ category }) => category)).toEqual([
			'landscape',
			'landscape',
			'landscape',
			'gradient'
		]);
	});

	it('has unique IDs', () => {
		const ids = PATTERN_LIST.map(({ id }) => id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('holds only what is needed without loading a module', () => {
		for (const info of PATTERN_LIST) {
			expect(Object.keys(info).sort()).toEqual(['category', 'id', 'name']);
		}
	});
});

describe('loadPattern', () => {
	it('returns the module of each pattern in the list', async () => {
		for (const module of modules) {
			expect(await loadPattern(module.id), module.id).toBe(module);
		}
	});

	it('returns a module whose ID is the one asked for', async () => {
		for (const { id } of PATTERN_LIST) {
			expect((await loadPattern(id)).id).toBe(id);
		}
	});

	it('rejects for an ID that is not in the list', async () => {
		for (const id of ['', 'does-not-exist', 'arcs ', 'arcs/hills']) {
			await expect(loadPattern(id), JSON.stringify(id)).rejects.toThrow();
		}
	});

	it('rejects for names that an object inherits from its prototype', async () => {
		const inherited = [
			'constructor',
			'__proto__',
			'toString',
			'valueOf',
			'hasOwnProperty',
			'isPrototypeOf',
			'__defineGetter__'
		];
		for (const id of inherited) {
			await expect(loadPattern(id), id).rejects.toThrow();
		}
	});
});

describe('loadPatterns', () => {
	it('returns all four modules in list order', async () => {
		const loaded = await loadPatterns();
		expect(loaded).toHaveLength(4);
		expect(loaded.map(({ id }) => id)).toEqual(PATTERN_LIST.map(({ id }) => id));
		expect(loaded[0]).toBe(arcs);
		expect(loaded[1]).toBe(hills);
		expect(loaded[2]).toBe(waves);
		expect(loaded[3]).toBe(gradient);
	});
});
