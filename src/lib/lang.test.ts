import { describe, expect, it } from 'vitest';
import { langFromPath, localizedPath } from './lang';

describe('langFromPath', () => {
	it('URL tanpa prefiks selalu Indonesia', () => {
		expect(langFromPath('/')).toBe('id');
		expect(langFromPath('/create/')).toBe('id');
	});

	it('URL berprefiks /en selalu Inggris', () => {
		expect(langFromPath('/en/')).toBe('en');
		expect(langFromPath('/en/create/')).toBe('en');
		expect(langFromPath('/en')).toBe('en');
	});

	it('segmen mirip prefiks bukan bahasa Inggris', () => {
		expect(langFromPath('/english/')).toBe('id');
		expect(langFromPath('/en-create/')).toBe('id');
	});
});

describe('localizedPath', () => {
	it('memetakan Home dan Create ke padanannya', () => {
		expect(localizedPath('/', 'en')).toBe('/en/');
		expect(localizedPath('/en/', 'id')).toBe('/');
		expect(localizedPath('/create/', 'en')).toBe('/en/create/');
		expect(localizedPath('/en/create/', 'id')).toBe('/create/');
	});

	it('bahasa yang sama menghasilkan alamat yang sama', () => {
		expect(localizedPath('/', 'id')).toBe('/');
		expect(localizedPath('/en/create/', 'en')).toBe('/en/create/');
	});

	it('mempertahankan hash desain Create dan jangkar Home', () => {
		expect(localizedPath('/create/', 'en', '#p=hills&seed=42137')).toBe(
			'/en/create/#p=hills&seed=42137'
		);
		expect(localizedPath('/en/create/', 'id', '#p=hills')).toBe('/create/#p=hills');
		expect(localizedPath('/', 'en', '#studio')).toBe('/en/#studio');
	});
});
