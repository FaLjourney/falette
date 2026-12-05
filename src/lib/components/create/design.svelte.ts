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

	/** Writes the design to the hash, unless the address bar already has exactly that. */
	function write() {
		const hash = writeLink(design!, pattern!);
		lastWritten = hash;
		if (env.hash() !== `#${hash}`) env.write(hash);
	}

	function onHashChange() {
		const hash = env.hash();
		if (hash === `#${lastWritten}`) return;
		// An anchor such as #main is not a design: keep ours and put its hash back (SHR-01).
		if (hasDesignKeys(hash)) load(hash);
		write();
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
			stopListening = env.onHashChange(onHashChange);
		},

		/** Changes the design and writes the new hash. A new `pattern` needs its `params` too. */
		update(patch: Partial<CompleteDesign>) {
			if (design === null) return;
			design = { ...design, ...patch };
			write();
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

export type DesignState = ReturnType<typeof createDesignState>;
