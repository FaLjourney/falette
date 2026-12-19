import { render, ENGINE_VERSION } from './engine/render';
import type { Params, Variant } from './engine/types';
import grain from './effects/grain';
import scanlines from './effects/scanlines';
import reededGlass from './effects/reeded-glass';
import lightLeaks from './effects/light-leaks';
import type { EffectModule } from './effects/types';
import { PALETTES } from './palettes';
import { getLoadedPattern } from './pattern-store.svelte';

export { PATTERN_LIST } from './patterns/index';
export { ensurePattern, getLoadedPattern, isKnownPattern } from './pattern-store.svelte';
export { patternMeta, type PatternMeta } from './patterns/meta';

/** Efek lapisan opsional di atas pola apa pun, urutan katalog. */
export const EFFECTS: readonly EffectModule[] = [grain, scanlines, reededGlass, lightLeaks];

export type Mode = Variant | 'compare';

export interface Design {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
	/** Warna kustom (harmoni/slot Create); bila ada, mengalahkan palet kurasi. */
	colors?: string[];
	/** Latar manual HEX tanpa # (COL-05); kosong berarti Otomatis. */
	background?: string;
	/** Efek lapisan aktif: id efek -> kekuatan 0–1. Kosong berarti tanpa efek. */
	effects?: Record<string, number>;
}

export function paletteColors(paletteId: string): string[] {
	return (PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0]).colors;
}

export function designColors(design: Design): string[] {
	return design.colors?.length ? design.colors : paletteColors(design.paletteId);
}

/**
 * Render satu varian desain sebagai string SVG mandiri dari engine resmi.
 * Modul polanya harus sudah termuat (lihat ensurePattern); pemanggil yang
 * belum tentu termuat memeriksa getLoadedPattern() dulu atau menunggu
 * ensurePattern() — mis. Wallpaper menampilkan placeholder sampai tiba,
 * unduhan menunggu modulnya sebelum render.
 */
export function renderDesign(
	design: Design,
	variant: Variant,
	width: number,
	height: number
): string {
	const module = getLoadedPattern(design.pattern);
	if (!module) throw new Error(`Pattern not loaded yet: ${design.pattern}`);
	return render(
		{
			version: ENGINE_VERSION,
			pattern: design.pattern,
			seed: design.seed,
			palette: designColors(design),
			background: design.background ?? 'auto',
			size: { width, height },
			params: design.params,
			variant
		},
		module,
		EFFECTS.filter((m) => (design.effects?.[m.id] ?? 0) > 0).map((m) => ({
			module: m,
			strength: design.effects![m.id]
		}))
	);
}

/** Nama berkas unduhan mengikuti PRD EXP-05; seed disanitasi untuk nama berkas. */
export function downloadName(
	design: Design,
	variant: Variant,
	width: number,
	height: number,
	ext: 'svg' | 'png' = 'svg'
): string {
	const seed =
		design.seed
			.replace(/[^A-Za-z0-9_-]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 32) || 'seed';
	return `valchora-${design.pattern}-${variant}-${width}x${height}-${seed}.${ext}`;
}

/** Hash untuk tautan Studio → Create: desain ikut, ukuran dan mode tidak (Q17). */
export function createHash(design: Design): string {
	const q = new URLSearchParams({
		v: '1',
		ev: String(ENGINE_VERSION),
		p: design.pattern,
		s: design.seed
	});
	if (design.colors?.length) q.set('pal', design.colors.join('.'));
	else q.set('palette', design.paletteId);
	q.set('bg', design.background ?? 'auto');
	const x = Object.entries(design.params)
		.map(([k, v]) => `${k}:${v}`)
		.join(',');
	if (x) q.set('x', x);
	const fx = EFFECTS.filter((m) => (design.effects?.[m.id] ?? 0) > 0)
		.map((m) => `${m.id}:${design.effects![m.id]}`)
		.join(',');
	if (fx) q.set('fx', fx);
	return `#${q.toString()}`;
}
