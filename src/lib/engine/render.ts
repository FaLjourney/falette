import { resolveColors } from './palette';
import { createRng } from './prng';
import { el, num } from './svg';
import type { NumberParamDef, Params, PatternModule, RenderConfig } from './types';
import type { EffectModule } from '../effects/types';

// Naik dari 10: 29 pola diganti versi geometry/noise dengan skema parameter baru
// (argyle dan wood-grain tetap versi lama atas keputusan pemilik).
export const ENGINE_VERSION = 11;

/** Hash parameter that records the engine version a link was made with. */
export const ENGINE_VERSION_PARAM = 'ev';

export type EngineVersionStatus = 'current' | 'older' | 'newer' | 'missing' | 'invalid';

export interface EngineVersionInfo {
	/** Parsed `ev=` value, or null when missing/invalid. */
	version: number | null;
	status: EngineVersionStatus;
}

/**
 * Reads `ev=` from a hash (`#v=1&p=hills&ev=8`), a bare query string, or a
 * full URL. Migration policy: missing, older and invalid versions render
 * with the current engine (links made before `ev=` existed keep working);
 * a newer version also renders with the current engine, but the caller can
 * warn that the link was made by a newer Valchora. When a future engine
 * bump changes output, add the per-version migration here instead of
 * silently reinterpreting old links.
 */
export function parseEngineVersion(hash: string): EngineVersionInfo {
	const query = hash.includes('#') ? hash.slice(hash.indexOf('#') + 1) : hash.replace(/^\?/, '');
	const raw = new URLSearchParams(query).get(ENGINE_VERSION_PARAM);
	if (raw === null) return { version: null, status: 'missing' };
	if (!/^\d+$/.test(raw)) return { version: null, status: 'invalid' };
	const version = Number(raw);
	if (!Number.isSafeInteger(version) || version < 1) return { version: null, status: 'invalid' };
	const status =
		version === ENGINE_VERSION ? 'current' : version < ENGINE_VERSION ? 'older' : 'newer';
	return { version, status };
}

/** Returns the hash with `ev=` set to the current engine version, other parameters preserved. */
export function withEngineVersion(hash: string): string {
	const query = hash.includes('#') ? hash.slice(hash.indexOf('#') + 1) : hash.replace(/^\?/, '');
	const params = new URLSearchParams(query);
	params.set(ENGINE_VERSION_PARAM, String(ENGINE_VERSION));
	return `#${params.toString()}`;
}

/**
 * Snaps a numeric parameter onto its `min + k·step` grid. Hash values are
 * user-editable, so a fractional count (`layers:5.7`) must land on a grid
 * point instead of reaching pattern code that expects whole steps. The
 * default is snapped too: 21 catalogue defaults sit off-grid, and rendering
 * them unsnapped would make the default design unreachable from the slider.
 */
function snapNumber(def: NumberParamDef, value: number): number {
	const clamped = Math.min(def.max, Math.max(def.min, value));
	if (!Number.isFinite(def.step) || def.step <= 0) return clamped;
	let snapped = def.min + Math.round((clamped - def.min) / def.step) * def.step;
	// `max` itself may sit off-grid; never snap past it.
	if (snapped > def.max) snapped -= def.step;
	if (snapped < def.min) snapped = def.min;
	return Number(snapped.toFixed(10));
}

function withDefaults(pattern: PatternModule, params: Params): Params {
	const resolved: Params = {};
	for (const [key, def] of Object.entries(pattern.params)) {
		const value = params[key];
		if (def.type === 'number') {
			if (typeof value === 'string' && value.trim() === '') {
				// An emptied field (`x=layers:`) means the minimum, not the default.
				resolved[key] = snapNumber(def, def.min);
				continue;
			}
			const n = typeof value === 'number' || typeof value === 'string' ? Number(value) : Number.NaN;
			resolved[key] = snapNumber(def, Number.isFinite(n) ? n : def.default);
		} else {
			resolved[key] =
				typeof value === 'string' && def.options.includes(value) ? value : def.default;
		}
	}
	return resolved;
}

/** Largest side `render()` will produce; bigger requests are clamped, matching Create's custom-size limit. */
export const MAX_RENDER_SIDE = 7680;

function resolveSize(size: RenderConfig['size']): { width: number; height: number } {
	const width = size?.width;
	const height = size?.height;
	if (
		typeof width !== 'number' ||
		typeof height !== 'number' ||
		!Number.isFinite(width) ||
		!Number.isFinite(height) ||
		width <= 0 ||
		height <= 0
	) {
		throw new RangeError(
			`Render size must be positive and finite, got ${String(width)}x${String(height)}`
		);
	}
	return {
		width: Math.min(MAX_RENDER_SIDE, width),
		height: Math.min(MAX_RENDER_SIDE, height)
	};
}

/**
 * Renders one wallpaper variant as a self-contained SVG string (ENG-01).
 * Pure: the caller loads the pattern module (ENG-10) and passes it in.
 * `config.version` records the engine that made the design; output is
 * always produced by the current engine (see `parseEngineVersion`).
 */
/** Satu efek lapisan aktif beserta kekuatannya 0–1. */
export interface ActiveEffect {
	module: EffectModule;
	strength: number;
}

export function render(
	config: RenderConfig,
	pattern: PatternModule,
	effects: readonly ActiveEffect[] = []
): string {
	if (pattern.id !== config.pattern) {
		throw new Error(
			`Pattern module "${pattern.id}" does not match config pattern "${config.pattern}"`
		);
	}
	const { width, height } = resolveSize(config.size);
	const params = withDefaults(pattern, config.params);
	const { background, colors } = resolveColors(
		config.palette,
		config.background,
		config.variant,
		pattern.colorCount(params)
	);
	let body = pattern.generate({
		width,
		height,
		params,
		rng: createRng(config.seed),
		background,
		colors
	});
	const applied = new Set<string>();
	for (const { module, strength } of effects) {
		// NaN strength (e.g. from a hand-edited hash) and duplicate effects
		// must not reach effect code or stack the same layer twice.
		if (Number.isNaN(strength) || strength <= 0 || applied.has(module.id)) continue;
		applied.add(module.id);
		body += module.generate({
			width,
			height,
			strength: Math.min(1, strength),
			rng: createRng(`${config.seed}:${module.id}`),
			background,
			colors,
			variant: config.variant
		});
	}
	return el(
		'svg',
		{
			xmlns: 'http://www.w3.org/2000/svg',
			width,
			height,
			viewBox: `0 0 ${num(width)} ${num(height)}`
		},
		body
	);
}
