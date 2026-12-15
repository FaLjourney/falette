import { oklchToHex } from './engine/color';
import type { Mode } from './design';
import type { Params } from './engine/types';

/** Preset perangkat Create. Ukuran custom dibatasi 320–7680 px per sisi (PRD). */
export interface DevicePreset {
	id: string;
	label: { id: string; en: string };
	width: number;
	height: number;
}

export const DEVICE_PRESETS: DevicePreset[] = [
	{ id: 'phone', label: { id: 'Ponsel', en: 'Phone' }, width: 720, height: 1560 },
	{ id: 'iphone', label: { id: 'iPhone', en: 'iPhone' }, width: 1170, height: 2532 },
	{ id: 'android', label: { id: 'Android', en: 'Android' }, width: 1080, height: 2400 },
	{ id: 'tablet', label: { id: 'Tablet', en: 'Tablet' }, width: 1200, height: 1600 },
	{ id: 'ipad', label: { id: 'iPad', en: 'iPad' }, width: 1640, height: 2360 },
	{ id: 'desktop-fhd', label: { id: 'Desktop FHD', en: 'Desktop FHD' }, width: 1920, height: 1080 },
	{ id: 'desktop', label: { id: 'Desktop', en: 'Desktop' }, width: 1920, height: 1200 }
];

export const MIN_SIDE = 320;
export const MAX_SIDE = 7680;

export function clampSide(value: number): number {
	if (!Number.isFinite(value)) return MIN_SIDE;
	return Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(value)));
}

export type Harmony = 'analogous' | 'complementary' | 'triadic' | 'split' | 'monochrome';

export const HARMONIES: Harmony[] = [
	'analogous',
	'complementary',
	'triadic',
	'split',
	'monochrome'
];

/**
 * Lima warna dari satu hue dasar mengikuti harmoni terpilih, dihitung di
 * OKLCH supaya terang dan kejenuhannya merata. Deterministik untuk hue yang
 * sama; tombol Acak palet hanya memilih hue baru.
 */
export function harmonyColors(harmony: Harmony, baseHue: number): string[] {
	const offsets: Record<Harmony, number[]> = {
		analogous: [0, 30, 60, -30, -60],
		complementary: [0, 180, 20, 200, -20],
		triadic: [0, 120, 240, 60, 180],
		split: [0, 150, 210, 30, 180],
		monochrome: [0, 0, 0, 0, 0]
	};
	const lightness = [0.62, 0.72, 0.52, 0.8, 0.42];
	const chroma =
		harmony === 'monochrome' ? [0.14, 0.1, 0.16, 0.06, 0.12] : [0.15, 0.13, 0.16, 0.11, 0.14];
	return offsets[harmony].map((offset, i) =>
		oklchToHex({ l: lightness[i], c: chroma[i], h: (baseHue + offset + 360) % 360 })
	);
}

export interface CreateState {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
	colors?: string[];
	mode: Mode;
	deviceId: string;
	width: number;
	height: number;
}

/** Keadaan Create → hash URL, supaya tautan bisa dibagikan dan Studio bisa membawa desain. */
export function createStateHash(state: CreateState): string {
	const q = new URLSearchParams({
		pattern: state.pattern,
		palette: state.paletteId,
		seed: state.seed,
		mode: state.mode,
		device: state.deviceId
	});
	if (state.deviceId === 'custom') {
		q.set('w', String(state.width));
		q.set('h', String(state.height));
	}
	for (const [key, value] of Object.entries(state.params)) q.set(`p.${key}`, String(value));
	if (state.colors?.length) q.set('colors', state.colors.join('.'));
	return `#${q.toString()}`;
}

const HEX = /^[0-9a-f]{6}$/i;

/** Hash URL → keadaan Create sebagian; nilai tidak valid diabaikan, bukan ditebak. */
export function parseCreateHash(hash: string): Partial<CreateState> {
	const q = new URLSearchParams(hash.replace(/^#/, ''));
	const out: Partial<CreateState> = {};
	if (q.get('pattern')) out.pattern = q.get('pattern')!;
	if (q.get('palette')) out.paletteId = q.get('palette')!;
	if (q.get('seed')) out.seed = q.get('seed')!;
	const mode = q.get('mode');
	if (mode === 'light' || mode === 'dark' || mode === 'compare') out.mode = mode;
	const device = q.get('device');
	if (device && (device === 'custom' || DEVICE_PRESETS.some((d) => d.id === device)))
		out.deviceId = device;
	if (q.get('w')) out.width = clampSide(Number(q.get('w')));
	if (q.get('h')) out.height = clampSide(Number(q.get('h')));
	const colors = q
		.get('colors')
		?.split('.')
		.filter((c) => HEX.test(c));
	if (colors?.length) out.colors = colors.map((c) => c.toLowerCase());
	const params: Params = {};
	for (const [key, value] of q.entries()) {
		if (!key.startsWith('p.')) continue;
		const num = Number(value);
		params[key.slice(2)] = value.trim() !== '' && Number.isFinite(num) ? num : value;
	}
	if (Object.keys(params).length) out.params = params;
	return out;
}
