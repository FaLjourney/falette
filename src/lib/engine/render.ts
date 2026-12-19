import { resolveColors } from './palette';
import { createRng } from './prng';
import { el, num } from './svg';
import type { Params, PatternModule, RenderConfig } from './types';
import type { EffectModule } from '../effects/types';

export const ENGINE_VERSION = 8;

function withDefaults(pattern: PatternModule, params: Params): Params {
	const resolved: Params = {};
	for (const [key, def] of Object.entries(pattern.params)) {
		const value = params[key];
		if (def.type === 'number') {
			const n = typeof value === 'number' ? value : Number(value);
			resolved[key] = Number.isFinite(n) ? Math.min(def.max, Math.max(def.min, n)) : def.default;
		} else {
			resolved[key] =
				typeof value === 'string' && def.options.includes(value) ? value : def.default;
		}
	}
	return resolved;
}

/**
 * Renders one wallpaper variant as a self-contained SVG string (ENG-01).
 * Pure: the caller loads the pattern module (ENG-10) and passes it in.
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
	const { width, height } = config.size;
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
	for (const { module, strength } of effects) {
		if (strength <= 0) continue;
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
