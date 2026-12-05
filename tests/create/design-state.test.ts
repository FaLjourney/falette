import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createDesignState,
	LIVE_WRITE_INTERVAL,
	type DesignEnvironment
} from '../../src/lib/components/create/design.svelte';
import type { PatternModule } from '../../src/lib/engine/types';
import { loadPatterns } from '../../src/lib/patterns/index';
import { normalizeParams } from '../../src/lib/share/link';

type ScreenInfo = ReturnType<DesignEnvironment['screen']>;

/** 1536 x 864 CSS px at 1.25 is 1920 x 1080: the desk-fhd preset (plan, device table). */
const LAPTOP: ScreenInfo = {
	size: { width: 1536, height: 864 },
	devicePixelRatio: 1.25,
	coarsePointer: false
};
/** 402 x 874 at 3 on touch is 1206 x 2622: the ios-63 preset. */
const IPHONE: ScreenInfo = {
	size: { width: 402, height: 874 },
	devicePixelRatio: 3,
	coarsePointer: true
};
/** 412 x 915 at 2.75 on touch is 1133 x 2516, close to no preset: "This screen" (DEV-03). */
const ODD_PHONE: ScreenInfo = {
	size: { width: 412, height: 915 },
	devicePixelRatio: 2.75,
	coarsePointer: true
};
/** 1470 x 956 at 2 is 2940 x 1912, no preset: "This screen". */
const MAC_DEFAULT: ScreenInfo = {
	size: { width: 1470, height: 956 },
	devicePixelRatio: 2,
	coarsePointer: false
};

/** The largest double below 1, the highest value `Math.random()` can return. */
const JUST_BELOW_ONE = 1 - Number.EPSILON / 2;

const SENJA = '81b29a.f2cc8f.e07a5f.3d405b';
const ARCS_PARAMS = 'layers:5,curve:0.6,focus:0.5';
/** The PRD Appendix B example: a complete link with a preset. */
const APPENDIX_B = `v=1&p=arcs&s=42&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&d=ios-69&x=${ARCS_PARAMS}`;
/** The same design with a custom size in place of the preset. */
const APPENDIX_B_CUSTOM = `v=1&p=arcs&s=42&pal=e07a5f.3d405b.81b29a&bg=f4efe6&m=pair&w=3000&h=2000&x=${ARCS_PARAMS}`;
/** A link that names a Hills design but leaves out most keys. */
const HILLS_LINK = '#p=hills&s=11&pal=112233.445566&m=dark&d=ios-69';

const PRESET_KEYS = ['bg', 'd', 'm', 'p', 'pal', 's', 'v', 'x'];
const CUSTOM_KEYS = ['bg', 'h', 'm', 'p', 'pal', 's', 'v', 'w', 'x'];

interface FakeOptions {
	hash?: string;
	screen?: ScreenInfo;
	random?: number;
	loadPatterns?: () => Promise<PatternModule[]>;
	/** Writes reach the address bar only when the test calls `land()`, as with `goto`. */
	landLater?: boolean;
}

/**
 * The browser as the design state sees it. `write` records the hash and updates the fake address
 * bar the way `replaceState` does: without firing `hashchange`. A test changes the address bar
 * with `setHash` and fires the event itself with `fire`.
 */
function fakeEnvironment(options: FakeOptions = {}) {
	let hash = options.hash ?? '';
	let random = options.random ?? 0.5;
	let listener: (() => void) | null = null;
	const writes: string[] = [];
	const waiting: string[] = [];
	const unsubscribe = vi.fn(() => {
		listener = null;
	});
	const onHashChange = vi.fn((callback: () => void) => {
		listener = callback;
		return unsubscribe;
	});
	const env: DesignEnvironment = {
		hash: () => hash,
		screen: () => options.screen ?? LAPTOP,
		write(written) {
			writes.push(written);
			if (options.landLater) waiting.push(written);
			else hash = `#${written}`;
		},
		writeNow(written) {
			writes.push(written);
			hash = `#${written}`;
		},
		onHashChange,
		loadPatterns: options.loadPatterns ?? (() => loadPatterns()),
		random: () => random
	};
	return {
		env,
		writes,
		unsubscribe,
		onHashChange,
		hash: () => hash,
		setHash(next: string) {
			hash = next;
		},
		setRandom(next: number) {
			random = next;
		},
		/** Lets the writes that were handed over reach the address bar, oldest first. */
		land() {
			for (const written of waiting.splice(0)) hash = `#${written}`;
		},
		isListening: () => listener !== null,
		fire() {
			listener?.();
		}
	};
}

/** A state that has finished `init()` on a fake browser. */
async function readyState(options: FakeOptions = {}) {
	const fake = fakeEnvironment(options);
	const state = createDesignState(fake.env);
	await state.init();
	return { fake, state };
}

/** Keys and values of a hash, with or without `#`. */
function parse(hash: string): Record<string, string> {
	const fields: Record<string, string> = {};
	for (const part of hash.replace(/^#/, '').split('&')) {
		const eq = part.indexOf('=');
		fields[part.slice(0, eq)] = part.slice(eq + 1);
	}
	return fields;
}

function lastWrite(writes: string[]): Record<string, string> {
	return parse(writes[writes.length - 1]);
}

function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}

describe('createDesignState: a visit without a link (SHR-01, DEV-03, Appendix B)', () => {
	it('becomes ready and writes one complete link', async () => {
		const fake = fakeEnvironment();
		const state = createDesignState(fake.env);
		expect(state.status).toBe('loading');
		expect(state.design).toBeNull();
		await state.init();
		expect(state.status).toBe('ready');
		expect(fake.writes).toHaveLength(1);
		const link = parse(fake.writes[0]);
		expect(Object.keys(link).sort()).toEqual(PRESET_KEYS);
		expect(link).toMatchObject({
			v: '1',
			p: 'arcs',
			pal: SENJA,
			bg: 'auto',
			m: 'pair',
			d: 'desk-fhd',
			x: ARCS_PARAMS
		});
		expect(link.s).toMatch(/^[1-9]\d{0,4}$/);
		expect(fake.hash()).toBe(`#${fake.writes[0]}`);
	});

	it('holds the Appendix B defaults: Arcs, Senja, Auto background, pair, default params', async () => {
		const { state } = await readyState();
		expect(state.design).toEqual({
			pattern: 'arcs',
			seed: state.design?.seed,
			palette: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'],
			background: 'auto',
			mode: 'pair',
			device: { preset: 'desk-fhd' },
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
		expect(state.pattern?.id).toBe('arcs');
		expect(state.notices).toEqual([]);
	});

	it('sets detected to the detected device', async () => {
		const { state } = await readyState();
		expect(state.detected).toEqual({ preset: 'desk-fhd' });
	});

	it('takes the seed from env.random: 0 gives 1 and just below 1 gives 99999', async () => {
		const low = await readyState({ random: 0 });
		expect(low.state.design?.seed).toBe('1');
		expect(lastWrite(low.fake.writes).s).toBe('1');
		const high = await readyState({ random: JUST_BELOW_ONE });
		expect(high.state.design?.seed).toBe('99999');
		expect(lastWrite(high.fake.writes).s).toBe('99999');
	});

	it('draws a whole-number seed in 1 to 99999 from the middle of the random range', async () => {
		const { state, fake } = await readyState({ random: 0.5 });
		const seed = state.design?.seed ?? '';
		expect(seed).toMatch(/^[1-9]\d{0,4}$/);
		expect(Number(seed)).toBeGreaterThanOrEqual(1);
		expect(Number(seed)).toBeLessThanOrEqual(99999);
		expect(lastWrite(fake.writes).s).toBe(seed);
	});

	it('gives different seeds for different random values (Random changes the wallpaper)', async () => {
		const a = await readyState({ random: 0.1 });
		const b = await readyState({ random: 0.9 });
		expect(a.state.design?.seed).not.toBe(b.state.design?.seed);
	});

	it('writes a preset as d for a phone on a touch screen', async () => {
		const { state, fake } = await readyState({ screen: IPHONE });
		expect(state.detected).toEqual({ preset: 'ios-63' });
		expect(state.design?.device).toEqual({ preset: 'ios-63' });
		const link = lastWrite(fake.writes);
		expect(link.d).toBe('ios-63');
		expect(link).not.toHaveProperty('w');
		expect(link).not.toHaveProperty('h');
	});

	it('writes a size that matches no preset as w and h, without d', async () => {
		const { state, fake } = await readyState({ screen: ODD_PHONE });
		expect(state.detected).toEqual({ width: 1133, height: 2516 });
		expect(state.design?.device).toEqual({ width: 1133, height: 2516 });
		const link = lastWrite(fake.writes);
		expect(Object.keys(link).sort()).toEqual(CUSTOM_KEYS);
		expect(link.w).toBe('1133');
		expect(link.h).toBe('2516');
	});

	it('uses the screen size as it is for a laptop with a scaled display', async () => {
		const { state, fake } = await readyState({ screen: MAC_DEFAULT });
		expect(state.detected).toEqual({ width: 2940, height: 1912 });
		expect(lastWrite(fake.writes)).toMatchObject({ w: '2940', h: '1912' });
	});

	it('writes the hash only once, and starts listening for hash changes once', async () => {
		const { fake } = await readyState();
		expect(fake.writes).toHaveLength(1);
		expect(fake.onHashChange).toHaveBeenCalledTimes(1);
		expect(fake.isListening()).toBe(true);
	});
});

describe('createDesignState: a visit with a design link (SHR-01, DEV-03)', () => {
	it('writes nothing when the hash already is the complete link', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		expect(state.status).toBe('ready');
		expect(fake.writes).toEqual([]);
		expect(fake.hash()).toBe(`#${APPENDIX_B}`);
	});

	it('holds the design of the link it read', async () => {
		const { state } = await readyState({ hash: `#${APPENDIX_B}` });
		expect(state.design).toEqual({
			pattern: 'arcs',
			seed: '42',
			palette: ['e07a5f', '3d405b', '81b29a'],
			background: 'f4efe6',
			mode: 'pair',
			device: { preset: 'ios-69' },
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
		expect(state.notices).toEqual([]);
	});

	it('has no detected device when the link carries d', async () => {
		const { state } = await readyState({ hash: `#${APPENDIX_B}`, screen: IPHONE });
		expect(state.detected).toBeNull();
		expect(state.design?.device).toEqual({ preset: 'ios-69' });
	});

	it('has no detected device when the link carries w and h, and writes nothing', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B_CUSTOM}`, screen: IPHONE });
		expect(state.detected).toBeNull();
		expect(state.design?.device).toEqual({ width: 3000, height: 2000 });
		expect(fake.writes).toEqual([]);
	});

	it('detects the device when the link carries neither d nor w and h', async () => {
		const { state, fake } = await readyState({ hash: '#p=arcs&s=42', screen: IPHONE });
		expect(state.detected).toEqual({ preset: 'ios-63' });
		expect(state.design?.device).toEqual({ preset: 'ios-63' });
		expect(lastWrite(fake.writes).d).toBe('ios-63');
	});

	it('detects the device when the link has only w, because a size needs w and h', async () => {
		const { state } = await readyState({ hash: '#s=42&w=1200', screen: IPHONE });
		expect(state.detected).toEqual({ preset: 'ios-63' });
	});

	it('detects the device when d is an unknown preset, without a notice', async () => {
		const { state } = await readyState({ hash: '#s=42&d=no-such-preset', screen: IPHONE });
		expect(state.detected).toEqual({ preset: 'ios-63' });
		expect(state.notices).toEqual([]);
	});

	it('fills the keys the link leaves out and keeps the ones it has', async () => {
		const { state, fake } = await readyState({ hash: HILLS_LINK });
		expect(state.design).toMatchObject({
			pattern: 'hills',
			seed: '11',
			palette: ['112233', '445566'],
			background: 'auto',
			mode: 'dark',
			device: { preset: 'ios-69' },
			params: { layers: 5, height: 0.5, softness: 0.6 }
		});
		expect(state.pattern?.id).toBe('hills');
		const link = lastWrite(fake.writes);
		expect(Object.keys(link).sort()).toEqual(PRESET_KEYS);
		expect(link).toMatchObject({
			v: '1',
			p: 'hills',
			s: '11',
			pal: '112233.445566',
			bg: 'auto',
			m: 'dark',
			d: 'ios-69',
			x: 'layers:5,height:0.5,softness:0.6'
		});
	});

	it('writes a complete link back when the link lacks some keys', async () => {
		const { fake } = await readyState({ hash: '#s=42' });
		expect(fake.writes).toHaveLength(1);
		expect(Object.keys(lastWrite(fake.writes)).sort()).toEqual(PRESET_KEYS);
		expect(lastWrite(fake.writes).s).toBe('42');
	});

	it('reading a link twice gives the same hash: the first write is the fixed point', async () => {
		const first = await readyState({ hash: '#s=42&p=waves' });
		const second = await readyState({ hash: first.fake.hash() });
		expect(second.fake.writes).toEqual([]);
		expect(second.state.design).toEqual(first.state.design);
	});
});

describe('createDesignState: link notices (SHR-03, Appendix B)', () => {
	it('shows an unknown-pattern notice and falls back to Arcs, writing p=arcs back', async () => {
		const { state, fake } = await readyState({ hash: '#v=1&p=asal&s=42' });
		expect(state.notices).toEqual(['unknown-pattern']);
		expect(state.design?.pattern).toBe('arcs');
		expect(state.pattern?.id).toBe('arcs');
		expect(lastWrite(fake.writes)).toMatchObject({ p: 'arcs', s: '42', v: '1' });
	});

	it('ignores x after the fallback, because its values belong to another pattern', async () => {
		const { state, fake } = await readyState({ hash: '#p=asal&s=42&x=layers:9,curve:0.1' });
		expect(state.design?.params).toEqual({ layers: 5, curve: 0.6, focus: 0.5 });
		expect(lastWrite(fake.writes).x).toBe(ARCS_PARAMS);
	});

	it('does not carry the unknown pattern ID anywhere in the notices or the hash', async () => {
		const { state, fake } = await readyState({ hash: '#p=asal&s=42' });
		expect(JSON.stringify(state.notices)).not.toContain('asal');
		expect(fake.hash()).not.toContain('asal');
	});

	it('shows a version notice for another engine version and writes v=1 back', async () => {
		const { state, fake } = await readyState({ hash: '#v=2&p=arcs&s=42' });
		expect(state.notices).toEqual(['version']);
		expect(state.design?.seed).toBe('42');
		expect(lastWrite(fake.writes).v).toBe('1');
	});

	it('shows both notices when the version and the pattern are both wrong', async () => {
		const { state, fake } = await readyState({ hash: '#v=2&p=asal&s=42' });
		expect([...state.notices].sort()).toEqual(['unknown-pattern', 'version']);
		expect(state.notices).toHaveLength(2);
		expect(lastWrite(fake.writes)).toMatchObject({ v: '1', p: 'arcs' });
	});

	it('shows no notice when v matches the engine version', async () => {
		const { state } = await readyState({ hash: '#v=1&p=hills&s=42' });
		expect(state.notices).toEqual([]);
	});

	it('shows no notice for a v that cannot be read, which counts as missing', async () => {
		const { state, fake } = await readyState({ hash: '#v=abc&s=42' });
		expect(state.notices).toEqual([]);
		expect(lastWrite(fake.writes).v).toBe('1');
	});

	it('dismissNotices clears the notices', async () => {
		const { state } = await readyState({ hash: '#v=2&p=asal&s=42' });
		expect(state.notices).toHaveLength(2);
		state.dismissNotices();
		expect(state.notices).toEqual([]);
	});

	it('dismissNotices does not change the design or write the hash', async () => {
		const { state, fake } = await readyState({ hash: '#v=2&p=asal&s=42' });
		const design = state.design;
		const writes = fake.writes.length;
		state.dismissNotices();
		expect(state.design).toBe(design);
		expect(fake.writes).toHaveLength(writes);
	});

	it('shows no notice when the rewritten hash is loaded again', async () => {
		const first = await readyState({ hash: '#v=2&p=asal&s=42' });
		expect(first.state.notices).toHaveLength(2);
		const reload = await readyState({ hash: first.fake.hash() });
		expect(reload.state.notices).toEqual([]);
		expect(reload.state.design?.pattern).toBe('arcs');
		expect(reload.fake.writes).toEqual([]);
	});

	it('keeps a notice until it is dismissed, also after the design is updated', async () => {
		const { state } = await readyState({ hash: '#p=asal&s=42' });
		state.update({ seed: '43' });
		expect(state.notices).toEqual(['unknown-pattern']);
	});

	it('holds only the notice kinds, never translated text', async () => {
		const links = ['#p=asal', '#v=2', '#v=2&p=asal', '#p=arcs'];
		const kinds = new Set<string>();
		for (const hash of links) {
			const { state } = await readyState({ hash });
			for (const notice of state.notices) {
				expect(typeof notice).toBe('string');
				kinds.add(notice);
			}
		}
		expect([...kinds].sort()).toEqual(['unknown-pattern', 'version']);
	});
});

describe('createDesignState: the hash changes while Create is open (SHR-01)', () => {
	it('does nothing for the hash its own write left', async () => {
		const { state, fake } = await readyState();
		const design = state.design;
		fake.fire();
		expect(fake.writes).toHaveLength(1);
		expect(state.design).toBe(design);
	});

	it('does nothing for the hash an update left', async () => {
		const { state, fake } = await readyState();
		state.update({ seed: '77' });
		const design = state.design;
		const writes = fake.writes.length;
		fake.fire();
		expect(fake.writes).toHaveLength(writes);
		expect(state.design).toBe(design);
		expect(state.design?.seed).toBe('77');
	});

	it.each(['#main', '#faq', ''])(
		'keeps the design and writes its hash back when the hash is %j, which has no design keys',
		async (anchor) => {
			const { state, fake } = await readyState({ hash: HILLS_LINK });
			const before = state.design;
			const firstLink = lastWrite(fake.writes);
			fake.setHash(anchor);
			fake.fire();
			expect(state.design).toEqual(before);
			expect(state.design).toBe(before);
			expect(state.design?.seed).toBe('11');
			expect(fake.writes).toHaveLength(2);
			expect(lastWrite(fake.writes)).toEqual(firstLink);
			expect(fake.hash()).toBe(`#${fake.writes[1]}`);
		}
	);

	it('keeps a random seed too when an anchor replaces the hash', async () => {
		const { state, fake } = await readyState({ random: 0.25 });
		const seed = state.design?.seed;
		fake.setRandom(0.75);
		fake.setHash('#main');
		fake.fire();
		expect(state.design?.seed).toBe(seed);
		expect(lastWrite(fake.writes).s).toBe(seed);
	});

	it('keeps the open notices when an anchor replaces the hash', async () => {
		const { state, fake } = await readyState({ hash: '#v=2&p=asal&s=42' });
		fake.setHash('#main');
		fake.fire();
		expect(state.notices).toHaveLength(2);
		expect(state.design?.seed).toBe('42');
	});

	it('loads the new design for a hash with design keys, and does not merge it with the old one', async () => {
		const { state, fake } = await readyState({ hash: HILLS_LINK });
		fake.setHash('#s=7');
		fake.fire();
		expect(state.design).toMatchObject({
			pattern: 'arcs',
			seed: '7',
			palette: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'],
			background: 'auto',
			mode: 'pair',
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
	});

	it('writes the normalized hash after loading a new design', async () => {
		const { fake } = await readyState({ hash: HILLS_LINK });
		fake.setHash('#s=7');
		fake.fire();
		expect(fake.writes).toHaveLength(2);
		const link = lastWrite(fake.writes);
		expect(Object.keys(link).sort()).toEqual(PRESET_KEYS);
		expect(link).toMatchObject({ v: '1', p: 'arcs', s: '7', pal: SENJA, bg: 'auto', m: 'pair' });
		expect(fake.hash()).toBe(`#${fake.writes[1]}`);
	});

	it('loads a different pattern from the hash', async () => {
		const { state, fake } = await readyState();
		fake.setHash('#p=waves&s=3');
		fake.fire();
		expect(state.design?.pattern).toBe('waves');
		expect(state.pattern?.id).toBe('waves');
		expect(state.design?.seed).toBe('3');
		expect(lastWrite(fake.writes)).toMatchObject({
			p: 'waves',
			s: '3',
			x: 'layers:6,amplitude:0.4,frequency:2'
		});
	});

	it('loads the size a pasted link carries and clears detected', async () => {
		const { state, fake } = await readyState({ screen: IPHONE });
		expect(state.detected).toEqual({ preset: 'ios-63' });
		fake.setHash(`#${APPENDIX_B}`);
		fake.fire();
		expect(state.detected).toBeNull();
		expect(state.design?.device).toEqual({ preset: 'ios-69' });
		expect(state.design?.seed).toBe('42');
		expect(fake.writes).toHaveLength(1);
	});

	it('detects the device again when the pasted link carries no size', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}`, screen: IPHONE });
		expect(state.detected).toBeNull();
		fake.setHash('#s=7');
		fake.fire();
		expect(state.detected).toEqual({ preset: 'ios-63' });
		expect(state.design?.device).toEqual({ preset: 'ios-63' });
	});

	it('replaces the notices instead of adding to them', async () => {
		const { state, fake } = await readyState({ hash: '#p=asal&s=42' });
		expect(state.notices).toEqual(['unknown-pattern']);
		fake.setHash('#v=2&s=7');
		fake.fire();
		expect(state.notices).toEqual(['version']);
		fake.setHash('#s=8');
		fake.fire();
		expect(state.notices).toEqual([]);
	});

	it('shows the notices of a pasted link with a wrong pattern, and writes p=arcs back', async () => {
		const { state, fake } = await readyState();
		fake.setHash('#p=asal&s=9');
		fake.fire();
		expect(state.notices).toEqual(['unknown-pattern']);
		expect(state.design?.pattern).toBe('arcs');
		expect(lastWrite(fake.writes)).toMatchObject({ p: 'arcs', s: '9' });
	});

	it('treats a pasted #v=2 alone as a design link with a version notice', async () => {
		const { state, fake } = await readyState({ hash: HILLS_LINK });
		fake.setRandom(0.25);
		fake.setHash('#v=2');
		fake.fire();
		expect(state.notices).toEqual(['version']);
		expect(state.design).toMatchObject({
			pattern: 'arcs',
			palette: ['81b29a', 'f2cc8f', 'e07a5f', '3d405b'],
			background: 'auto',
			mode: 'pair'
		});
		// A key the link leaves out gets a fresh starting value, not the seed of the design before.
		expect(state.design?.seed).toBe('25000');
		expect(lastWrite(fake.writes).v).toBe('1');
		expect(lastWrite(fake.writes).p).toBe('arcs');
	});

	it('loads the design again when the user goes back to an earlier hash', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		fake.setHash('#s=7&p=waves');
		fake.fire();
		expect(state.design?.pattern).toBe('waves');
		fake.setHash(`#${APPENDIX_B}`);
		fake.fire();
		expect(state.design).toMatchObject({ pattern: 'arcs', seed: '42', mode: 'pair' });
		expect(state.design?.palette).toEqual(['e07a5f', '3d405b', '81b29a']);
	});
});

describe('createDesignState: update(patch) (SHR-01)', () => {
	it('writes the hash once for one call', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		expect(fake.writes).toHaveLength(0);
		state.update({ seed: '99' });
		expect(fake.writes).toHaveLength(1);
		state.update({ seed: '100' });
		expect(fake.writes).toHaveLength(2);
		state.update({ mode: 'dark' });
		expect(fake.writes).toHaveLength(3);
	});

	it('changes the given fields and keeps the others', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		state.update({ seed: '99' });
		expect(state.design).toEqual({
			pattern: 'arcs',
			seed: '99',
			palette: ['e07a5f', '3d405b', '81b29a'],
			background: 'f4efe6',
			mode: 'pair',
			device: { preset: 'ios-69' },
			params: { layers: 5, curve: 0.6, focus: 0.5 }
		});
		expect(lastWrite(fake.writes)).toEqual(parse(APPENDIX_B.replace('s=42', 's=99')));
	});

	it('writes every changed field of one patch in a single write', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		state.update({ palette: ['111111', '222222'], background: 'auto', mode: 'light' });
		expect(fake.writes).toHaveLength(1);
		expect(lastWrite(fake.writes)).toMatchObject({
			pal: '111111.222222',
			bg: 'auto',
			m: 'light',
			s: '42',
			d: 'ios-69'
		});
	});

	it('writes changed params as x', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		state.update({ params: { layers: 8, curve: 0.3, focus: 0.5 } });
		expect(state.design?.params).toEqual({ layers: 8, curve: 0.3, focus: 0.5 });
		expect(lastWrite(fake.writes).x).toBe('layers:8,curve:0.3,focus:0.5');
	});

	it('switches pattern when given the new pattern and its params', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		const hills = (await loadPatterns()).find(({ id }) => id === 'hills');
		expect(hills).toBeDefined();
		state.update({ pattern: 'hills', params: normalizeParams(hills!.params, {}) });
		expect(fake.writes).toHaveLength(1);
		expect(state.pattern?.id).toBe('hills');
		expect(lastWrite(fake.writes)).toMatchObject({
			p: 'hills',
			s: '42',
			x: 'layers:5,height:0.5,softness:0.6'
		});
	});

	it('does not reload the design from the hash', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		fake.setHash('#p=waves&s=5&m=dark');
		state.update({ seed: '99' });
		expect(state.design?.pattern).toBe('arcs');
		expect(state.design?.mode).toBe('pair');
		expect(state.design?.seed).toBe('99');
		expect(state.design?.palette).toEqual(['e07a5f', '3d405b', '81b29a']);
		expect(fake.writes).toHaveLength(1);
		expect(lastWrite(fake.writes)).toMatchObject({ p: 'arcs', s: '99', m: 'pair' });
	});

	it('does not draw a new seed or detect the device again', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}`, screen: IPHONE });
		fake.setRandom(0.9);
		state.update({ mode: 'dark' });
		expect(state.design?.seed).toBe('42');
		expect(state.design?.device).toEqual({ preset: 'ios-69' });
		expect(state.detected).toBeNull();
	});

	it('leaves the detected device as it was', async () => {
		const { state } = await readyState({ screen: IPHONE });
		state.update({ seed: '5' });
		expect(state.detected).toEqual({ preset: 'ios-63' });
	});

	it('keeps the hash it wrote as its own, so the hash change check ignores it', async () => {
		const { state, fake } = await readyState();
		state.update({ seed: '5' });
		const writes = fake.writes.length;
		fake.fire();
		expect(fake.writes).toHaveLength(writes);
		expect(state.design?.seed).toBe('5');
	});

	it('does nothing before init has started', () => {
		const fake = fakeEnvironment();
		const state = createDesignState(fake.env);
		state.update({ seed: '5' });
		expect(state.design).toBeNull();
		expect(state.status).toBe('loading');
		expect(fake.writes).toEqual([]);
	});

	it('does nothing while the pattern modules are still loading', async () => {
		const modules = await loadPatterns();
		const pending = deferred<PatternModule[]>();
		const fake = fakeEnvironment({ loadPatterns: () => pending.promise });
		const state = createDesignState(fake.env);
		const init = state.init();
		state.update({ seed: '5' });
		expect(state.design).toBeNull();
		expect(fake.writes).toEqual([]);
		pending.resolve(modules);
		await init;
		expect(state.status).toBe('ready');
		expect(fake.writes).toHaveLength(1);
		expect(state.design?.seed).not.toBe('5');
	});

	it('does nothing after the pattern modules failed to load', async () => {
		const fake = fakeEnvironment({ loadPatterns: () => Promise.reject(new Error('offline')) });
		const state = createDesignState(fake.env);
		await state.init();
		state.update({ seed: '5' });
		expect(state.design).toBeNull();
		expect(fake.writes).toEqual([]);
	});
});

describe('createDesignState: destroy and failure', () => {
	it('stops listening for hash changes', async () => {
		const { state, fake } = await readyState();
		expect(fake.isListening()).toBe(true);
		expect(fake.unsubscribe).not.toHaveBeenCalled();
		state.destroy();
		expect(fake.unsubscribe).toHaveBeenCalledTimes(1);
		expect(fake.isListening()).toBe(false);
	});

	it('does not react to a hash change after destroy', async () => {
		const { state, fake } = await readyState();
		const design = state.design;
		state.destroy();
		fake.setHash('#s=7&p=waves');
		fake.fire();
		expect(state.design).toBe(design);
		expect(fake.writes).toHaveLength(1);
	});

	it('changes nothing and writes nothing when the pattern modules arrive after destroy', async () => {
		const modules = await loadPatterns();
		const pending = deferred<PatternModule[]>();
		const fake = fakeEnvironment({ hash: '#p=hills&s=3', loadPatterns: () => pending.promise });
		const state = createDesignState(fake.env);
		const init = state.init();
		state.destroy();
		pending.resolve(modules);
		await init;
		expect(state.status).toBe('loading');
		expect(state.design).toBeNull();
		expect(state.notices).toEqual([]);
		expect(state.detected).toBeNull();
		expect(fake.writes).toEqual([]);
		expect(fake.hash()).toBe('#p=hills&s=3');
	});

	it('does not start listening when destroy ran before init finished', async () => {
		const modules = await loadPatterns();
		const pending = deferred<PatternModule[]>();
		const fake = fakeEnvironment({ loadPatterns: () => pending.promise });
		const state = createDesignState(fake.env);
		const init = state.init();
		state.destroy();
		pending.resolve(modules);
		await init;
		expect(fake.onHashChange).not.toHaveBeenCalled();
		expect(fake.isListening()).toBe(false);
	});

	it('can be destroyed before init without throwing', () => {
		const fake = fakeEnvironment();
		const state = createDesignState(fake.env);
		expect(() => state.destroy()).not.toThrow();
		expect(fake.unsubscribe).not.toHaveBeenCalled();
	});

	it('gives status failed, writes nothing, and does not throw when the modules fail to load', async () => {
		const fake = fakeEnvironment({
			hash: '#p=arcs&s=42',
			loadPatterns: () => Promise.reject(new Error('network down'))
		});
		const state = createDesignState(fake.env);
		await expect(state.init()).resolves.toBeUndefined();
		expect(state.status).toBe('failed');
		expect(state.design).toBeNull();
		expect(state.pattern).toBeNull();
		expect(state.notices).toEqual([]);
		expect(fake.writes).toEqual([]);
		expect(fake.hash()).toBe('#p=arcs&s=42');
	});

	it('shows no message of its own when loading fails: the state has no text', async () => {
		const fake = fakeEnvironment({ loadPatterns: () => Promise.reject(new Error('network down')) });
		const state = createDesignState(fake.env);
		await state.init();
		expect(state.notices).toEqual([]);
	});
});

describe('createDesignState: separate visits share nothing', () => {
	it('keeps the seed and the writes of each instance apart', async () => {
		const a = await readyState({ random: 0.1 });
		const b = await readyState({ random: 0.9 });
		expect(a.state.design?.seed).not.toBe(b.state.design?.seed);
		expect(a.fake.writes).toHaveLength(1);
		expect(b.fake.writes).toHaveLength(1);
		expect(lastWrite(a.fake.writes).s).toBe(a.state.design?.seed);
		expect(lastWrite(b.fake.writes).s).toBe(b.state.design?.seed);
	});

	it('keeps the notices of each instance apart', async () => {
		const a = await readyState({ hash: '#p=asal&s=1' });
		const b = await readyState({ hash: '#v=2&s=2' });
		const c = await readyState();
		expect(a.state.notices).toEqual(['unknown-pattern']);
		expect(b.state.notices).toEqual(['version']);
		expect(c.state.notices).toEqual([]);
		a.state.dismissNotices();
		expect(a.state.notices).toEqual([]);
		expect(b.state.notices).toEqual(['version']);
		expect(c.state.notices).toEqual([]);
	});

	it('updates one instance without changing the other', async () => {
		const a = await readyState({ hash: `#${APPENDIX_B}` });
		const b = await readyState({ hash: `#${APPENDIX_B}` });
		a.state.update({ seed: '99', mode: 'dark' });
		expect(a.state.design?.seed).toBe('99');
		expect(b.state.design?.seed).toBe('42');
		expect(b.state.design?.mode).toBe('pair');
		expect(b.fake.writes).toEqual([]);
	});

	it('reacts to the hash change of its own browser only', async () => {
		const a = await readyState({ hash: `#${APPENDIX_B}` });
		const b = await readyState({ hash: `#${APPENDIX_B}` });
		a.fake.setHash('#s=7&p=waves');
		a.fake.fire();
		expect(a.state.design?.pattern).toBe('waves');
		expect(b.state.design?.pattern).toBe('arcs');
		expect(b.state.design?.seed).toBe('42');
	});

	it('destroys one instance without stopping the other', async () => {
		const a = await readyState();
		const b = await readyState();
		a.state.destroy();
		expect(a.fake.isListening()).toBe(false);
		expect(b.fake.isListening()).toBe(true);
		expect(b.fake.unsubscribe).not.toHaveBeenCalled();
	});

	it('does not carry a design from an earlier visit into a new one', async () => {
		const first = await readyState({ hash: '#p=hills&s=11&m=dark', random: 0.1 });
		first.state.destroy();
		const second = await readyState({ random: 0.9 });
		expect(second.state.design?.pattern).toBe('arcs');
		expect(second.state.design?.mode).toBe('pair');
		expect(second.state.design?.seed).not.toBe('11');
		expect(second.state.notices).toEqual([]);
	});
});

describe('createDesignState: the screen reaches the detection (DEV-03)', () => {
	it('reads a phone held sideways as portrait, as the touch screen it reports', async () => {
		const { state } = await readyState({
			screen: { size: { width: 874, height: 402 }, devicePixelRatio: 3, coarsePointer: true }
		});
		expect(state.design?.device).toEqual({ preset: 'ios-63' });
		expect(state.detected).toEqual({ preset: 'ios-63' });
	});

	it('reads the same screen without touch as landscape, a size no preset has', async () => {
		const { state } = await readyState({
			screen: { size: { width: 874, height: 402 }, devicePixelRatio: 3, coarsePointer: false }
		});
		expect(state.design?.device).toEqual({ width: 2622, height: 1206 });
	});
});

describe('createDesignState: update(patch) changes everything or nothing (SHR-01)', () => {
	it('throws for a pattern that is not loaded and leaves the design and the hash as they were', async () => {
		const { fake, state } = await readyState();
		const before = state.design;
		const hash = fake.hash();
		const written = fake.writes.length;
		expect(() => state.update({ pattern: 'nope' })).toThrow(RangeError);
		expect(state.design).toBe(before);
		expect(state.pattern?.id).toBe('arcs');
		expect(fake.hash()).toBe(hash);
		expect(fake.writes).toHaveLength(written);
	});

	it('throws for an empty seed and leaves the design and the hash as they were', async () => {
		const { fake, state } = await readyState();
		const before = state.design;
		const hash = fake.hash();
		expect(() => state.update({ seed: '' })).toThrow(RangeError);
		expect(state.design).toBe(before);
		expect(fake.hash()).toBe(hash);
	});

	it('does nothing once the state is destroyed, so a late change cannot write onto the next page', async () => {
		const { fake, state } = await readyState();
		const before = state.design;
		const written = fake.writes.length;
		state.destroy();
		state.update({ seed: '31337' });
		expect(state.design).toBe(before);
		expect(fake.writes).toHaveLength(written);
	});
});

describe('createDesignState: a write that has not landed yet (SHR-01)', () => {
	it('writes the first hash again when a change is undone before it landed', async () => {
		const { fake, state } = await readyState({ landLater: true });
		fake.land();
		const original = state.design!.seed;
		const changed = original === '1' ? '2' : '1';
		state.update({ seed: changed });
		// The bar still shows the original hash, but the change is on its way and would win.
		state.update({ seed: original });
		fake.land();
		expect(parse(fake.hash()).s).toBe(original);
		expect(state.design?.seed).toBe(original);
		expect(fake.writes).toHaveLength(3);
	});

	it('still writes nothing for a change that leaves the hash as it is', async () => {
		const { fake, state } = await readyState({ landLater: true });
		fake.land();
		const written = fake.writes.length;
		state.update({ seed: state.design!.seed });
		expect(fake.writes).toHaveLength(written);
	});

	it('writes nothing for a pasted link that is already complete, after an earlier change', async () => {
		const { fake, state } = await readyState();
		state.update({ seed: '5' });
		const written = fake.writes.length;
		fake.setHash(fake.hash().replace('s=5&', 's=6&'));
		fake.fire();
		expect(state.design?.seed).toBe('6');
		expect(fake.writes).toHaveLength(written);
	});
});

describe('createDesignState: a navigation to another URL is on its way (SHR-01)', () => {
	it('holds writes back and writes the last design when the navigation has landed', async () => {
		const { fake, state } = await readyState();
		const written = fake.writes.length;
		const release = state.hold();
		state.update({ seed: '7' });
		state.update({ seed: '8' });
		expect(fake.writes).toHaveLength(written);
		release();
		expect(fake.writes).toHaveLength(written + 1);
		expect(parse(fake.hash()).s).toBe('8');
	});

	it('holds back the first write of a visit that was still loading its patterns', async () => {
		const fake = fakeEnvironment();
		const state = createDesignState(fake.env);
		const release = state.hold();
		await state.init();
		expect(fake.writes).toEqual([]);
		expect(state.design).not.toBeNull();
		release();
		expect(fake.writes).toHaveLength(1);
		expect(parse(fake.hash()).v).toBe('1');
	});

	it('writes normally when the navigation ended before the patterns finished loading', async () => {
		const gate = deferred<PatternModule[]>();
		const fake = fakeEnvironment({ loadPatterns: () => gate.promise });
		const state = createDesignState(fake.env);
		const release = state.hold();
		const started = state.init();
		release();
		gate.resolve(await loadPatterns());
		await started;
		expect(fake.writes).toHaveLength(1);
	});

	it('puts the design hash back when a link to the page without a hash landed', async () => {
		const { fake, state } = await readyState();
		const design = state.design;
		const hash = fake.hash();
		const written = fake.writes.length;
		const release = state.hold();
		// A client-side navigation to /create/ replaces the URL and fires no hashchange.
		fake.setHash('');
		release();
		expect(state.design).toBe(design);
		expect(fake.hash()).toBe(hash);
		expect(fake.writes).toHaveLength(written + 1);
	});

	it('loads the design of a link it landed on, as a pasted hash does', async () => {
		const { fake, state } = await readyState();
		const release = state.hold();
		fake.setHash(HILLS_LINK);
		release();
		expect(state.design?.pattern).toBe('hills');
		expect(state.design?.seed).toBe('11');
		expect(parse(fake.hash()).p).toBe('hills');
	});

	it('writes nothing when the navigation landed on the hash that is already in the bar', async () => {
		const { fake, state } = await readyState();
		const written = fake.writes.length;
		state.hold()();
		expect(fake.writes).toHaveLength(written);
	});

	it('keeps holding until every navigation is over, and counts a release once', async () => {
		const { fake, state } = await readyState();
		const written = fake.writes.length;
		const first = state.hold();
		const second = state.hold();
		state.update({ seed: '9' });
		first();
		first();
		expect(fake.writes).toHaveLength(written);
		second();
		expect(fake.writes).toHaveLength(written + 1);
	});

	it('does nothing when the page is already gone, as after a navigation that left Create', async () => {
		const { fake, state } = await readyState();
		const written = fake.writes.length;
		const release = state.hold();
		state.destroy();
		fake.setHash('');
		release();
		expect(fake.writes).toHaveLength(written);
	});
});

describe('createDesignState: shuffle() (PAT-04)', () => {
	it('changes only the seed and writes one hash', async () => {
		const { state, fake } = await readyState({ hash: `#${APPENDIX_B}` });
		const before = { ...state.design };
		const writes = fake.writes.length;
		fake.setRandom(0.1);
		state.shuffle();
		expect(state.design).toEqual({ ...before, seed: '10000' });
		expect(fake.writes).toHaveLength(writes + 1);
		const link = lastWrite(fake.writes);
		expect(link).toEqual({ ...parse(APPENDIX_B), s: '10000' });
	});

	it('never gives the seed it already has', async () => {
		// init() draws a default seed it does not use, since the link has one.
		const draws = [0.5, 0.000415, 0.2];
		let call = 0;
		const fake = fakeEnvironment({ hash: `#${APPENDIX_B}` });
		fake.env.random = () => draws[Math.min(call++, draws.length - 1)];
		const state = createDesignState(fake.env);
		await state.init();
		expect(state.design?.seed).toBe('42');
		// 0.000415 draws seed 42, the seed of the link, so the next draw is used.
		state.shuffle();
		expect(state.design?.seed).toBe('20000');
		expect(call).toBe(3);
	});

	it('does nothing once the state is destroyed', async () => {
		const { state, fake } = await readyState();
		const writes = fake.writes.length;
		state.destroy();
		fake.setRandom(0.3);
		state.shuffle();
		expect(fake.writes).toHaveLength(writes);
	});
});

describe('createDesignState: live writes while a control is dragged (SHR-01, answer 3)', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	/** A ready state whose last write is long past, so the next live write may go at once. */
	async function idleState(options: FakeOptions = {}) {
		const ready = await readyState(options);
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		return ready;
	}

	const curve = (value: number) => ({ params: { layers: 5, curve: value, focus: 0.5 } });

	it('writes the first live step at once', async () => {
		const { fake, state } = await idleState();
		const written = fake.writes.length;
		state.update(curve(0.65), { live: true });
		expect(fake.writes).toHaveLength(written + 1);
		expect(lastWrite(fake.writes).x).toBe('layers:5,curve:0.65,focus:0.5');
	});

	it('changes the design at once but writes a burst of steps once, with the last value, 500 ms after the write before', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		const written = fake.writes.length;
		for (const value of [0.7, 0.75, 0.8]) state.update(curve(value), { live: true });
		expect(state.design?.params.curve).toBe(0.8);
		expect(fake.writes).toHaveLength(written);
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL - 1);
		expect(fake.writes).toHaveLength(written);
		vi.advanceTimersByTime(1);
		expect(fake.writes).toHaveLength(written + 1);
		expect(lastWrite(fake.writes).x).toBe('layers:5,curve:0.8,focus:0.5');
	});

	it('writes at most ⌊T / 500⌋ + 1 times during a drag of T ms, and the last value always', async () => {
		const { fake, state } = await idleState();
		const written = fake.writes.length;
		const drag = 2000;
		// A step every 16 ms, as a pointer drag or a held arrow key gives.
		for (let at = 0; at < drag; at += 16) {
			state.update(curve(Math.round((at / drag) * 100) / 100), { live: true });
			vi.advanceTimersByTime(16);
		}
		state.update(curve(1), { live: true });
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		const writes = fake.writes.length - written;
		expect(writes).toBeGreaterThan(1);
		expect(writes).toBeLessThanOrEqual(Math.floor((drag + LIVE_WRITE_INTERVAL) / 500) + 1);
		expect(parse(fake.hash()).x).toBe('layers:5,curve:1,focus:0.5');
	});

	it('flush() writes a held-back step now, and nothing when nothing is held back', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		const written = fake.writes.length;
		state.flush();
		expect(fake.writes).toHaveLength(written + 1);
		expect(parse(fake.hash()).x).toBe('layers:5,curve:0.9,focus:0.5');
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		state.flush();
		expect(fake.writes).toHaveLength(written + 1);
	});

	it('flush({ now: true }) writes before it returns, even while writes land later (pagehide)', async () => {
		const { fake, state } = await idleState({ landLater: true });
		fake.land();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		state.flush({ now: true });
		expect(parse(fake.hash()).x).toBe('layers:5,curve:0.9,focus:0.5');
	});

	it('a change that is not live writes at once and drops the held-back step', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		const written = fake.writes.length;
		state.update({ seed: '777' });
		expect(fake.writes).toHaveLength(written + 1);
		expect(lastWrite(fake.writes)).toMatchObject({ s: '777', x: 'layers:5,curve:0.9,focus:0.5' });
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		expect(fake.writes).toHaveLength(written + 1);
	});

	it('a link pasted while a step is held back is loaded, and the step is dropped', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		const written = fake.writes.length;
		fake.setHash(`#${APPENDIX_B}`);
		fake.fire();
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		expect(state.design?.seed).toBe('42');
		expect(state.design?.params.curve).toBe(0.6);
		expect(fake.writes).toHaveLength(written);
		expect(fake.hash()).toBe(`#${APPENDIX_B}`);
	});

	it('a held-back step that comes due during a navigation is written when the navigation lands', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		const release = state.hold();
		const written = fake.writes.length;
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		expect(fake.writes).toHaveLength(written);
		release();
		expect(fake.writes).toHaveLength(written + 1);
		expect(parse(fake.hash()).x).toBe('layers:5,curve:0.9,focus:0.5');
	});

	it('destroy() drops a held-back step', async () => {
		const { fake, state } = await idleState();
		state.update(curve(0.65), { live: true });
		state.update(curve(0.9), { live: true });
		const written = fake.writes.length;
		state.destroy();
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		state.flush();
		expect(fake.writes).toHaveLength(written);
	});
});

describe('createDesignState: the browser refuses a write (SHR-01, answer 3)', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	/**
	 * A ready state whose writes fail while `refuse` is set: thrown, as `replaceState` throws past
	 * Safari's limit, or rejected, as `goto` passes that on.
	 */
	async function refusingState(how: 'throw' | 'reject') {
		const { fake, state } = await readyState();
		vi.advanceTimersByTime(LIVE_WRITE_INTERVAL);
		const write = fake.env.write;
		const control = { refuse: true, attempts: [] as string[] };
		fake.env.write = (hash) => {
			if (!control.refuse) return write(hash);
			control.attempts.push(hash);
			const error = new DOMException('Too many calls', 'SecurityError');
			if (how === 'throw') throw error;
			return Promise.reject(error);
		};
		return { fake, state, control };
	}

	for (const how of ['throw', 'reject'] as const) {
		it(`${how}: keeps the design, raises nothing, and the next write carries the latest design`, async () => {
			const { fake, state, control } = await refusingState(how);
			const before = fake.hash();
			expect(() => state.update({ seed: '501' })).not.toThrow();
			await Promise.resolve();
			expect(control.attempts).toHaveLength(1);
			expect(state.design?.seed).toBe('501');
			expect(fake.hash()).toBe(before);
			control.refuse = false;
			state.update({ mode: 'dark' });
			expect(parse(fake.hash())).toMatchObject({ s: '501', m: 'dark' });
		});

		it(`${how}: the bar it could not change still counts as ours, so a hashchange keeps the design`, async () => {
			const { fake, state } = await refusingState(how);
			state.update({ seed: '502' });
			await Promise.resolve();
			fake.fire();
			expect(state.design?.seed).toBe('502');
		});

		it(`${how}: flush() tries the latest design again`, async () => {
			const { fake, state, control } = await refusingState(how);
			state.update({ seed: '503' });
			await Promise.resolve();
			control.refuse = false;
			state.flush();
			expect(parse(fake.hash()).s).toBe('503');
			const written = fake.writes.length;
			state.flush();
			expect(fake.writes).toHaveLength(written);
		});
	}

	it('a refusal that arrives after a newer write leaves that write alone', async () => {
		const { fake, state, control } = await refusingState('reject');
		state.update({ seed: '504' });
		control.refuse = false;
		state.update({ seed: '505' });
		await Promise.resolve();
		const written = fake.writes.length;
		state.flush();
		expect(fake.writes).toHaveLength(written);
		expect(parse(fake.hash()).s).toBe('505');
	});
});
