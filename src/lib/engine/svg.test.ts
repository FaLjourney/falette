import { describe, expect, it } from 'vitest';
import { el, escapeText, num, scopeSvgIds } from './svg';

describe('svg engine', () => {
	it('num: 2 desimal, 4 desimal di bawah 1, tanpa -0', () => {
		expect(num(12.3456)).toBe('12.35');
		expect(num(720)).toBe('720');
		expect(num(-0.001)).toBe('-0.001');
		expect(num(0.004)).toBe('0.004');
		expect(num(0.33333)).toBe('0.3333');
		expect(num(-0.00001)).toBe('0');
		expect(() => num(Number.NaN)).toThrow(RangeError);
		expect(() => num(Number.POSITIVE_INFINITY)).toThrow(RangeError);
	});

	it('el: allowlist tag menolak script/style/a/image/foreignObject', () => {
		for (const tag of ['script', 'style', 'a', 'image', 'foreignObject', 'animate', 'set']) {
			expect(() => el(tag, {}), tag).toThrow();
		}
		expect(el('rect', { x: 0, y: 0, width: 10, height: 10, fill: '#fff' })).toBe(
			'<rect x="0" y="0" width="10" height="10" fill="#fff"/>'
		);
		expect(el('use', { href: '#motif', transform: 'rotate(60)' })).toContain('href="#motif"');
	});

	it('el: allowlist atribut menolak on*/style/atribut asing', () => {
		expect(() => el('rect', { onclick: 'alert(1)' })).toThrow();
		expect(() => el('rect', { onload: 'alert(1)' })).toThrow();
		expect(() => el('rect', { style: 'fill:red' })).toThrow();
		expect(() => el('rect', { 'data-x': '1' })).toThrow();
	});

	it('el: href dan url() hanya fragmen dokumen yang sama', () => {
		expect(() => el('use', { href: 'https://example.com/x.svg#a' })).toThrow();
		expect(() => el('use', { href: 'javascript:alert(1)' })).toThrow();
		expect(() => el('rect', { fill: 'url(https://example.com/x)' })).toThrow();
		expect(el('rect', { fill: 'url(#grad)' })).toContain('fill="url(#grad)"');
		expect(() => el('svg', { xmlns: 'https://example.com' })).toThrow();
	});

	it('el: nilai atribut di-escape', () => {
		expect(el('text', { 'font-family': 'A"B<C>&D' })).toContain(
			'font-family="A&quot;B&lt;C&gt;&amp;D"'
		);
	});

	it('escapeText: &, <, > aman sebagai isi elemen teks', () => {
		expect(escapeText('a & b <c> "d"')).toBe('a &amp; b &lt;c&gt; "d"');
		expect(el('text', { x: 0, y: 0 }, escapeText('<script>&'))).toBe(
			'<text x="0" y="0">&lt;script&gt;&amp;</text>'
		);
	});

	it('scopeSvgIds: id, url(#id), href dan xlink:href ikut akhiran', () => {
		const svg =
			'<svg><defs><linearGradient id="g1"/><g id="motif"><rect fill="url(#g1)"/></g></defs>' +
			'<use href="#motif"/><use xlink:href="#motif"/><rect fill="url(#g1)"/></svg>';
		const scoped = scopeSvgIds(svg, 'abc');
		expect(scoped).toContain('id="g1-abc"');
		expect(scoped).toContain('id="motif-abc"');
		expect(scoped).toContain('href="#motif-abc"');
		expect(scoped).toContain('xlink:href="#motif-abc"');
		expect(scoped.match(/url\(#g1-abc\)/g)).toHaveLength(2);
		expect(scoped).not.toContain('"#motif"');
		expect(scoped).not.toContain('url(#g1)');
		expect(() => scopeSvgIds(svg, 'a b')).toThrow();
		expect(() => scopeSvgIds(svg, '')).toThrow();
	});
});
