import { goto } from '$app/navigation';
import type { PatternModule, Size } from '../../engine/types';
import { loadPatterns } from '../../patterns/index';
import { detectDevice } from '../../presets/detect';
import {
	FALLBACK_PATTERN,
	readLink,
	writeLink,
	type Device,
	type LinkNotice
} from '../../share/link';
import { completeDesign, hasDesignKeys, type CompleteDesign } from './complete';
import { randomSeed } from './seed';

/** Kind of a link notice; Create shows the text of the active language (PRD Appendix B). */
export type NoticeKind = LinkNotice['type'];

/** Where the design state meets the browser, so tests can stand in for it. */
export interface DesignEnvironment {
	/** `location.hash`, with the `#`. */
	hash(): string;
	/** The screen as the browser reports it, for device detection (DEV-03). */
	screen(): { size: Size; devicePixelRatio: number; coarsePointer: boolean };
	/** Puts the hash in the address bar without a new history entry (SHR-01). */
	write(hash: string): void;
	/** Calls back when someone else changes the hash; returns the way to stop listening. */
	onHashChange(callback: () => void): () => void;
	loadPatterns(): Promise<PatternModule[]>;
	random(): number;
}

export function browserEnvironment(): DesignEnvironment {
	return {
		hash: () => location.hash,
		screen: () => ({
			size: { width: screen.width, height: screen.height },
			devicePixelRatio: window.devicePixelRatio,
			coarsePointer: matchMedia('(pointer: coarse)').matches
		}),
		write(hash) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- writes the hash of the page we are on (SHR-01); it is not a route navigation, and the rule rejects any goto with a hash
			void goto(`#${hash}`, { shallow: true, replace: true, reset: false });
		},
		onHashChange(callback) {
			addEventListener('hashchange', callback);
			return () => removeEventListener('hashchange', callback);
		},
		loadPatterns,
		random: Math.random
	};
}

export type DesignStatus = 'loading' | 'ready' | 'failed';

/**
 * State of one visit to Create: the design, its link notices, and the device that was detected.
 * Made per page, not shared, so coming back to Create starts from the address bar again. It holds
 * no text: notices are kinds, so the page can show them in the language it has now.
 */
export function createDesignState(env: DesignEnvironment) {
	let status = $state<DesignStatus>('loading');
	let design = $state.raw<CompleteDesign | null>(null);
	let notices = $state.raw<NoticeKind[]>([]);
	let detected = $state.raw<Device | null>(null);
	let patterns: PatternModule[] = [];
	let lastWritten: string | null = null;
	let stopListening: (() => void) | null = null;
	let destroyed = false;
	// Navigations to another URL that are on their way, and whether a write was held back meanwhile.
	let holds = 0;
	let waiting = false;

	const pattern = $derived(
		design === null ? null : (patterns.find(({ id }) => id === design!.pattern) ?? null)
	);

	/** Reads a design from a hash (SHR-01, Appendix B) and fills in what it leaves out. */
	function load(hash: string) {
		const { design: read, notices: found } = readLink(hash, patterns);
		const { size, devicePixelRatio, coarsePointer } = env.screen();
		const device = detectDevice(size, devicePixelRatio, coarsePointer);
		const arcs = patterns.find(({ id }) => id === FALLBACK_PATTERN)!;
		design = completeDesign(read, {
			pattern: arcs,
			seed: randomSeed(undefined, env.random),
			device
		});
		detected = read.device === undefined ? device : null;
		notices = found.map(({ type }) => type);
	}

	/**
	 * Puts a hash in the address bar, unless it is there already. A write handed over earlier may
	 * still be on its way (`goto` lands later), so a different hash is written even when the bar
	 * shows this one right now.
	 */
	function publish(hash: string) {
		if (holds > 0) {
			waiting = true;
			return;
		}
		const earlierOnItsWay = lastWritten !== null && lastWritten !== hash;
		lastWritten = hash;
		if (earlierOnItsWay || env.hash() !== `#${hash}`) env.write(hash);
	}

	function write() {
		publish(writeLink(design!, pattern!));
	}

	/** The hash changed without Create writing it: take its design, or put ours back (SHR-01). */
	function sync() {
		if (destroyed) return;
		const hash = env.hash();
		if (hash === `#${lastWritten}`) return;
		// An anchor such as #main is not a design: keep ours and put its hash back.
		if (hasDesignKeys(hash)) load(hash);
		// Whatever is in the bar now was left by someone else, so none of our writes is on its way.
		lastWritten = null;
		write();
	}

	/**
	 * Changes the design and writes the new hash. A new `pattern` needs its `params` too.
	 * Throws, and changes nothing, when the result cannot be written as a link.
	 */
	function update(patch: Partial<CompleteDesign>) {
		if (design === null || destroyed) return;
		const next = { ...design, ...patch };
		const nextPattern = patterns.find(({ id }) => id === next.pattern);
		if (nextPattern === undefined) throw new RangeError(`Unknown pattern: ${next.pattern}`);
		const hash = writeLink(next, nextPattern);
		design = next;
		publish(hash);
	}

	return {
		get status() {
			return status;
		},
		get design() {
			return design;
		},
		get pattern() {
			return pattern;
		},
		get notices() {
			return notices;
		},
		get detected() {
			return detected;
		},

		/** Loads the pattern modules, then reads the hash and writes the finished design back. */
		async init() {
			try {
				patterns = await env.loadPatterns();
			} catch {
				// No message yet: the PRD has no text for it, so Create stays an empty frame.
				if (!destroyed) status = 'failed';
				return;
			}
			if (destroyed) return;
			load(env.hash());
			status = 'ready';
			write();
			stopListening = env.onHashChange(sync);
		},

		update,

		/** A new seed for the same design, never the current one (PAT-04); nothing else changes. */
		shuffle() {
			if (design === null || destroyed) return;
			update({ seed: randomSeed(design.seed, env.random) });
		},

		/**
		 * Holds back writing while a navigation to another URL is on its way: a write now would take
		 * its place, and SvelteKit would load the target as a new page instead. The returned function
		 * ends the hold. When the last one ends the hash is checked, because a link to this page
		 * without a hash lands without a `hashchange` (SHR-01).
		 */
		hold() {
			holds += 1;
			let released = false;
			return () => {
				if (released) return;
				released = true;
				holds -= 1;
				if (holds > 0 || destroyed || status !== 'ready') return;
				if (waiting) {
					waiting = false;
					write();
				} else {
					sync();
				}
			};
		},

		dismissNotices() {
			notices = [];
		},

		destroy() {
			destroyed = true;
			stopListening?.();
		}
	};
}
