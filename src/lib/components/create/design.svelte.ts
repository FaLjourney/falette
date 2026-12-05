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
	/**
	 * Puts the hash in the address bar without a new history entry (SHR-01). May throw or reject
	 * when the browser refuses, e.g. Safari past its `replaceState` limit; the hash then counts as
	 * not written.
	 */
	write(hash: string): void | Promise<unknown>;
	/**
	 * The same, done before it returns, for a page that is being hidden (`pagehide`): `write` lands
	 * a few tasks later, after the page is gone. May throw, as `write`.
	 */
	writeNow(hash: string): void;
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
			return goto(`#${hash}`, { shallow: true, replace: true, reset: false });
		},
		writeNow(hash) {
			// Past SvelteKit, which is unloading too; its state stays on the entry (SHR-01, answer 3).
			history.replaceState(history.state, '', `#${hash}`);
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
 * Least time between hash writes while a control is dragged (`update(…, { live: true })`, plan,
 * answer 3). Safari allows 100 `replaceState` calls per 10 seconds, older versions per 30 seconds;
 * one write per 500 ms is at most 21 per 10 seconds and 61 per 30 seconds.
 */
export const LIVE_WRITE_INTERVAL = 500;

export interface UpdateOptions {
	/**
	 * One step of a gesture that sends many, such as dragging a slider: the design changes at once,
	 * the hash at most once per `LIVE_WRITE_INTERVAL`, and the last step is always written.
	 */
	live?: boolean;
}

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
	let patterns = $state.raw<PatternModule[]>([]);
	let lastWritten: string | null = null;
	let stopListening: (() => void) | null = null;
	let destroyed = false;
	// Navigations to another URL that are on their way, and whether a write was held back meanwhile.
	let holds = 0;
	let waiting = false;
	// Live writes (answer 3): when the last hash was handed over, the timer of a write held back, and
	// whether the bar may show an older design because the browser refused a write.
	let lastWriteAt = -Infinity;
	let liveTimer: ReturnType<typeof setTimeout> | null = null;
	let stale = false;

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

	function clearLive() {
		if (liveTimer !== null) {
			clearTimeout(liveTimer);
			liveTimer = null;
		}
	}

	/**
	 * The browser refused to write `hash` (answer 3). Unless a newer write has followed, the bar
	 * still shows what it showed before: that counts as ours, so `sync()` keeps the design, and the
	 * next write carries the latest design.
	 */
	function refused(hash: string) {
		if (destroyed || lastWritten !== hash) return;
		lastWritten = env.hash().replace(/^#/, '');
		stale = true;
	}

	/** Hands a hash to the browser, catching a refusal, thrown or rejected. */
	function hand(hash: string, now: boolean) {
		lastWriteAt = Date.now();
		stale = false;
		try {
			const written = now ? env.writeNow(hash) : env.write(hash);
			if (written instanceof Promise) written.catch(() => refused(hash));
		} catch {
			refused(hash);
		}
	}

	/**
	 * Puts a hash in the address bar, unless it is there already. A write handed over earlier may
	 * still be on its way (`goto` lands later), so a different hash is written even when the bar
	 * shows this one right now.
	 */
	function publish(hash: string, now = false) {
		if (holds > 0) {
			waiting = true;
			return;
		}
		const earlierOnItsWay = lastWritten !== null && lastWritten !== hash;
		lastWritten = hash;
		if (earlierOnItsWay || env.hash() !== `#${hash}`) hand(hash, now);
	}

	/**
	 * A live step: written now when the last write is `LIVE_WRITE_INTERVAL` old, otherwise once that
	 * time is up, with the design as it is then. Nothing else changes meanwhile, so `sync()` still
	 * sees the bar as ours.
	 */
	function publishLive(hash: string) {
		if (liveTimer !== null) return;
		const wait = lastWriteAt + LIVE_WRITE_INTERVAL - Date.now();
		if (wait <= 0) {
			publish(hash);
			return;
		}
		liveTimer = setTimeout(() => {
			liveTimer = null;
			if (!destroyed && design !== null) write();
		}, wait);
	}

	function write(now = false) {
		publish(writeLink(design!, pattern!), now);
	}

	/** The hash changed without Create writing it: take its design, or put ours back (SHR-01). */
	function sync() {
		if (destroyed) return;
		const hash = env.hash();
		if (hash === `#${lastWritten}`) return;
		// Someone else's hash wins over a live write still held back (SHR-01).
		clearLive();
		// An anchor such as #main is not a design: keep ours and put its hash back.
		if (hasDesignKeys(hash)) load(hash);
		// Whatever is in the bar now was left by someone else, so none of our writes is on its way.
		lastWritten = null;
		write();
	}

	/**
	 * Changes the design and writes the new hash. A new `pattern` needs its `params` too.
	 * Throws, and changes nothing, when the result cannot be written as a link. With `live`, the
	 * hash is written at most once per `LIVE_WRITE_INTERVAL`; without it, at once, together with a
	 * live write still held back.
	 */
	function update(patch: Partial<CompleteDesign>, options: UpdateOptions = {}) {
		if (design === null || destroyed) return;
		const next = { ...design, ...patch };
		const nextPattern = patterns.find(({ id }) => id === next.pattern);
		if (nextPattern === undefined) throw new RangeError(`Unknown pattern: ${next.pattern}`);
		const hash = writeLink(next, nextPattern);
		design = next;
		if (options.live) {
			publishLive(hash);
			return;
		}
		clearLive();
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
		/** The loaded pattern modules, in `PATTERN_LIST` order; empty until `init()` has them. */
		get patterns() {
			return patterns;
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

		/**
		 * Writes a live write held back, or the design after a refused write, now (answer 3): before
		 * a link is copied (session 10), and with `now` on `pagehide`, where the write must be done
		 * before the page is gone.
		 */
		flush(options: { now?: boolean } = {}) {
			if (design === null || destroyed || (liveTimer === null && !stale)) return;
			clearLive();
			stale = false;
			write(options.now);
		},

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
			clearLive();
			stopListening?.();
		}
	};
}
