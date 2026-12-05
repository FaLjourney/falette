import { describe, expect, it } from 'vitest';
import type { PatternModule } from '../../src/lib/engine/types';
import { completeDesign, hasDesignKeys } from '../../src/lib/components/create/complete';
import { CURATED_PALETTES } from '../../src/lib/palettes/curated';
import arcs from '../../src/lib/patterns/arcs';
import gradient from '../../src/lib/patterns/gradient';
import hills from '../../src/lib/patterns/hills';
import waves from '../../src/lib/patterns/waves';
import { normalizeParams, readLink } from '../../src/lib/share/link';

const patterns: PatternModule[] = [arcs, hills, waves, gradient];

/** Palette Senja as the design chose it (plan answer 6): four colors, Auto background. */
const SENJA = ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'];

const DETECTED = { width: 1133, height: 2516 };
const defaults = { pattern: arcs, seed: '777', device: DETECTED };

const APPENDIX_B =
	'v=1&p=arcs&s=42&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-69&x=layers:5,curve:0.6,focus:0.5';

/** What Create does with a hash: read it, then fill in what it leaves out. */
const open = (hash: string) => completeDesign(readLink(hash, patterns).design, defaults);

describe('hasDesignKeys (SHR-01, Appendix B)', () => {
	it('is true when the hash carries a design key', () => {
		for (const hash of ['#p=arcs', '#v=1', '#v=2', '#s=42', '#x=layers:5']) {
			expect(hasDesignKeys(hash), hash).toBe(true);
		}
	});

	it('is true for every key of Appendix B that Phase 1b reads', () => {
		for (const key of ['v', 'p', 's', 'pal', 'bg', 'm', 'd', 'w', 'h', 'x']) {
			expect(hasDesignKeys(`#${key}=1`), key).toBe(true);
		}
	});

	it('does not need the leading #', () => {
		for (const hash of ['p=arcs', 'v=1', 'v=2', 's=42', 'x=layers:5', APPENDIX_B]) {
			expect(hasDesignKeys(hash), hash).toBe(true);
		}
		expect(hasDesignKeys('main')).toBe(false);
		expect(hasDesignKeys('')).toBe(false);
	});

	it('is true whatever the value, even an empty or unreadable one', () => {
		for (const hash of ['#s=', 'v=', '#p=%E0%A4%A', '#pal=zzz', '#m=sideways', '#bg=', '#w=abc']) {
			expect(hasDesignKeys(hash), hash).toBe(true);
		}
	});

	it('is true when the design key is not the first field', () => {
		expect(hasDesignKeys('#main&s=1')).toBe(true);
		expect(hasDesignKeys('#faq&main&v=1&p=hills')).toBe(true);
	});

	it('is true for a whole Appendix B link', () => {
		expect(hasDesignKeys(`#${APPENDIX_B}`)).toBe(true);
	});

	it('is false for an empty hash and for anchors such as #main and #faq', () => {
		for (const hash of ['', '#', '#main', '#faq', '#&&', 'main&faq']) {
			expect(hasDesignKeys(hash), hash).toBe(false);
		}
	});

	it('is false for a key without a value sign, with an empty name, or with a name that only starts like a key', () => {
		for (const hash of ['#v', '#p', '#s', '#=1', '#vv=1', '#pal2=1', '#ps=1', '#xx=layers:5']) {
			expect(hasDesignKeys(hash), hash).toBe(false);
		}
	});

	it('is false for a key name written with a different case', () => {
		for (const hash of ['#V=1', '#P=arcs', '#S=42', '#PAL=ffffff']) {
			expect(hasDesignKeys(hash), hash).toBe(false);
		}
	});

	it('is false for o and fx, which Phase 1b neither writes nor reads (Appendix B)', () => {
		for (const hash of ['#o=landscape', '#fx=grain.scanlines']) {
			expect(hasDesignKeys(hash), hash).toBe(false);
		}
	});

	it('is false for a design key that only appears inside a value or after a =', () => {
		expect(hasDesignKeys('#main=p=arcs')).toBe(false);
		expect(hasDesignKeys('#anchor=s')).toBe(false);
	});
});

describe('completeDesign (Appendix B defaults)', () => {
	it('fills every key of an empty read with the Appendix B default', () => {
		expect(completeDesign({}, defaults)).toEqual({
			pattern: 'arcs',
			seed: '777',
			palette: SENJA,
			background: 'auto',
			mode: 'pair',
			device: DETECTED,
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
	});

	it('uses the Arcs params that normalizeParams gives for no input', () => {
		expect(completeDesign({}, defaults).params).toEqual(normalizeParams(arcs.params, {}));
	});

	it('takes the palette from the curated Senja entry', () => {
		const senja = CURATED_PALETTES.find(({ id }) => id === 'senja')!;
		expect(completeDesign({}, defaults).palette).toEqual([...senja.colors]);
		expect(senja.background).toBe('auto');
	});

	it('uses the seed and the device it is given', () => {
		const preset = completeDesign({}, { ...defaults, seed: '99999', device: { preset: 'mba-13' } });
		expect(preset.seed).toBe('99999');
		expect(preset.device).toEqual({ preset: 'mba-13' });
	});

	it('gives the same design for an empty hash as for no design keys at all', () => {
		for (const hash of ['', '#', '#main', '#faq']) {
			expect(open(hash), hash).toEqual(completeDesign({}, defaults));
		}
	});

	it('never overwrites what a whole link carried', () => {
		const read = readLink(APPENDIX_B, patterns).design;
		const design = completeDesign(read, { ...defaults, seed: '1', device: { preset: 'and-qhd' } });
		expect(design).toEqual({
			pattern: 'arcs',
			seed: '42',
			palette: ['e07a5f', '3d405b', '81b29a'],
			background: 'f4efe6',
			mode: 'pair',
			device: { preset: 'ios-69' },
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
	});

	it('keeps each key a link carries alone and defaults the rest', () => {
		const base = completeDesign({}, defaults);
		expect(open('#s=abc')).toEqual({ ...base, seed: 'abc' });
		expect(open('#pal=111111.222222')).toEqual({ ...base, palette: ['111111', '222222'] });
		expect(open('#bg=f4efe6')).toEqual({ ...base, background: 'f4efe6' });
		expect(open('#m=dark')).toEqual({ ...base, mode: 'dark' });
		expect(open('#m=light')).toEqual({ ...base, mode: 'light' });
		expect(open('#d=mba-13')).toEqual({ ...base, device: { preset: 'mba-13' } });
		expect(open('#w=1000&h=2000')).toEqual({ ...base, device: { width: 1000, height: 2000 } });
	});

	it('keeps a pattern other than Arcs with its own params, not those of Arcs', () => {
		const design = open('#p=waves&s=5');
		expect(design.pattern).toBe('waves');
		expect(design.seed).toBe('5');
		expect(design.params).toEqual(normalizeParams(waves.params, {}));
		expect(Object.keys(design.params)).toEqual(Object.keys(waves.params));
		expect(design.palette).toEqual(SENJA);
	});

	it('keeps the params of the link, clamped and snapped by the reader', () => {
		const design = open('#p=arcs&x=layers:3.5,curve:2');
		expect(design.params).toEqual({ layers: 4, curve: 1, focus: 0.5 });
	});

	it('falls back to Arcs at its defaults when the link names an unknown pattern', () => {
		const design = open('#p=tidak-ada&x=layers:9&s=7');
		expect(design.pattern).toBe('arcs');
		expect(design.params).toEqual({ layers: 5, curve: 0.6, focus: 0.5 });
		expect(design.seed).toBe('7');
	});

	it('does not touch the read object it is given', () => {
		const read = readLink('#s=42&pal=e07a5f.3d405b', patterns).design;
		const before = structuredClone(read);
		completeDesign(read, defaults);
		expect(read).toEqual(before);
	});

	it('returns a copy of the curated palette, so mutating it leaves the curated one alone', () => {
		const senja = CURATED_PALETTES.find(({ id }) => id === 'senja')!;
		const before = [...senja.colors];
		const design = completeDesign({}, defaults);
		expect(design.palette).not.toBe(senja.colors);
		design.palette.push('000000');
		design.palette[0] = 'ffffff';
		expect([...senja.colors]).toEqual(before);
		expect(completeDesign({}, defaults).palette).toEqual(SENJA);
	});

	it('gives each call its own palette array', () => {
		const first = completeDesign({}, defaults);
		const second = completeDesign({}, defaults);
		expect(first.palette).not.toBe(second.palette);
		expect(first.palette).toEqual(second.palette);
	});
});
