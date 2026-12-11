import type { PatternId, WallpaperMode } from './generator';

export type StudioMode = WallpaperMode | 'bandingkan';
export type DeviceKind = 'ponsel' | 'tablet' | 'desktop';

interface StudioState {
	pattern: PatternId;
	paletteId: string;
	seed: string;
	mode: StudioMode;
	layers: number;
	zoom: number;
	device: DeviceKind;
}

/** State Studio bersama (dipakai Galeri untuk memuat pola ke Studio). */
export const studio = $state<StudioState>({
	pattern: 'arcs',
	paletteId: 'prd',
	seed: 'falette-1',
	mode: 'bandingkan',
	layers: 6,
	zoom: 100,
	device: 'ponsel'
});

export function loadIntoStudio(item: {
	pattern: PatternId;
	paletteId: string;
	seed: string;
	mode: WallpaperMode;
}): void {
	studio.pattern = item.pattern;
	studio.paletteId = item.paletteId;
	studio.seed = item.seed;
	studio.mode = item.mode;
	document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
}
