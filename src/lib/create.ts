import { hexToOklab, oklabToHex, oklchToHex } from './engine/color';
import { resolveColors } from './engine/palette';
import type { Mode } from './design';
import type { Params, Variant } from './engine/types';

/**
 * Preset perangkat Create: 5 pilihan tiap kategori mewakili ukuran nyata
 * yang beredar, tanpa duplikat ukuran. Deteksi layar dan Custom menutup
 * ukuran persis di luar daftar ini.
 */
export type DeviceCategory = 'phone' | 'tablet' | 'laptop' | 'desktop';
export interface DevicePreset {
	id: string;
	category: DeviceCategory;
	label: { id: string; en: string };
	width: number;
	height: number;
}
const preset = (
	id: string,
	category: DeviceCategory,
	label: string,
	width: number,
	height: number
): DevicePreset => ({ id, category, label: { id: label, en: label }, width, height });

export const DEVICE_PRESETS: DevicePreset[] = [
	// Ponsel: tiga ukuran iPhone yang beredar + Android 19,5:9 dan 20:9 yang lebih panjang.
	preset('ios-69', 'phone', 'iPhone 6,9″', 1320, 2868),
	preset('ios-63', 'phone', 'iPhone 6,3″', 1206, 2622),
	preset('ios-61', 'phone', 'iPhone 6,1″', 1170, 2532),
	preset('and-fhd', 'phone', 'Android FHD+', 1080, 2340),
	preset('and-fhd20', 'phone', 'Android FHD+ 20:9', 1080, 2400),
	// Tablet: tiga ukuran iPad dan Android 16:10 dua kelas resolusi.
	preset('ipad-pro-13', 'tablet', 'iPad Pro 13″', 2064, 2752),
	preset('ipad-11', 'tablet', 'iPad 11″', 1640, 2360),
	preset('ipad-mini', 'tablet', 'iPad mini', 1488, 2266),
	preset('tab-wqxga', 'tablet', 'Tablet WQXGA', 1600, 2560),
	preset('tab-fhd', 'tablet', 'Tablet FHD', 1200, 1920),
	// Laptop: tiga MacBook dan Windows 16:10 dua kelas resolusi.
	preset('mbp-16', 'laptop', 'MacBook 16″', 3456, 2234),
	preset('mbp-14', 'laptop', 'MacBook 14″', 3024, 1964),
	preset('mba-13', 'laptop', 'MacBook 13″', 2560, 1664),
	preset('lap-wqxga', 'laptop', 'Laptop WQXGA', 2560, 1600),
	preset('lap-wuxga', 'laptop', 'Laptop WUXGA', 1920, 1200),
	// Desktop: 5K sampai FHD 16:9, plus ultrawide 21:9.
	preset('desk-5k', 'desktop', 'Desktop 5K', 5120, 2880),
	preset('desk-4k', 'desktop', 'Desktop 4K', 3840, 2160),
	preset('desk-qhd', 'desktop', 'Desktop QHD', 2560, 1440),
	preset('desk-fhd', 'desktop', 'Desktop FHD', 1920, 1080),
	preset('desk-uw', 'desktop', 'Desktop Ultrawide', 3440, 1440)
];
/** Id preset lama yang diganti saat optimalisasi, dipetakan ke pengganti terdekat agar hash lama tetap bekerja. */
const LEGACY_DEVICE_IDS: Record<string, string> = {
	'and-qhd': 'and-fhd'
};
export const DEVICE_CATEGORIES: (DeviceCategory | 'custom')[] = [
	'phone',
	'tablet',
	'laptop',
	'desktop',
	'custom'
];

export const MIN_SIDE = 320;
export const MAX_SIDE = 7680;
export function clampSide(value: number): number {
	if (!Number.isFinite(value)) return MIN_SIDE;
	return Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(value)));
}

/** Deteksi layar pengunjung (DEV-03): screen × DPR; ponsel/tablet dibaca potret. */
export function detectScreen(
	screenW: number,
	screenH: number,
	dpr: number
): { width: number; height: number; presetId?: string; category: DeviceCategory } {
	let width = Math.round(screenW * dpr);
	let height = Math.round(screenH * dpr);
	const short = Math.min(screenW, screenH);
	if (short <= 1024 && width > height) [width, height] = [height, width];
	width = clampSide(width);
	height = clampSide(height);
	const match = DEVICE_PRESETS.find(
		(p) =>
			Math.abs(p.width - width) <= p.width * 0.01 && Math.abs(p.height - height) <= p.height * 0.01
	);
	const category: DeviceCategory =
		match?.category ??
		(short <= 600 ? 'phone' : short <= 1024 ? 'tablet' : width >= 2560 ? 'desktop' : 'laptop');
	return {
		width: match?.width ?? width,
		height: match?.height ?? height,
		presetId: match?.id,
		category
	};
}

/** Kategori templat overlay dari rasio ukuran Custom (PRV-02). */
export function overlayCategory(width: number, height: number): DeviceCategory {
	if (width > height) return 'desktop';
	return height >= width * 1.8 ? 'phone' : 'tablet';
}

export type Harmony = 'analogous' | 'complementary' | 'triadic';
export const HARMONIES: Harmony[] = ['analogous', 'complementary', 'triadic'];

/** Warna harmonis OKLCH; jumlah slot yang sedang dipakai dipertahankan (COL-02). */
export function harmonyColors(harmony: Harmony, baseHue: number, count = 5): string[] {
	const offsets: Record<Harmony, number[]> = {
		analogous: [0, 30, 60, -30, -60],
		complementary: [0, 180, 20, 200, -20],
		triadic: [0, 120, 240, 60, 180]
	};
	const lightness = [0.62, 0.72, 0.52, 0.8, 0.42];
	const chroma = [0.15, 0.13, 0.16, 0.11, 0.14];
	return offsets[harmony]
		.slice(0, Math.min(5, Math.max(1, count)))
		.map((offset, i) =>
			oklchToHex({ l: lightness[i], c: chroma[i], h: (baseHue + offset + 360) % 360 })
		);
}

/** Versi gelap satu slot untuk tampilan terbelah (COL-03), dari engine yang sama. */
export function slotPair(hex: string): { light: string; dark: string } {
	const resolved = resolveColors([hex], 'auto', 'dark', 1);
	return { light: `#${hex}`, dark: resolved.colors[0] };
}
/** Latar ter-resolusi + peringatan kontras COL-05 untuk satu varian. */
export function backgroundInfo(colors: string[], background: string, variant: Variant) {
	const r = resolveColors(colors, background, variant, Math.max(1, colors.length));
	return { background: r.background, tooSimilar: r.tooSimilar };
}
export function oklchShift(hex: string, dL: number): string {
	const lab = hexToOklab(hex);
	return oklabToHex({ ...lab, L: Math.min(1, Math.max(0, lab.L + dL)) });
}

export const PNG_MAX_PIXELS = 16_700_000;
export function pngTooLarge(width: number, height: number): boolean {
	return width * height > PNG_MAX_PIXELS;
}
/** Ukuran lebih kecil: muat batas PNG, atau setengah luas untuk tawaran gagal (EXP-06/07). */
export function smallerSize(width: number, height: number, halfArea = false) {
	const scale = halfArea
		? Math.sqrt(0.5)
		: Math.min(1, Math.sqrt(PNG_MAX_PIXELS / (width * height)));
	return {
		width: Math.max(1, Math.floor(width * scale)),
		height: Math.max(1, Math.floor(height * scale))
	};
}
/** Kode SVG rapi (indentasi) untuk panel kode (EXP-03). */
export function svgCode(svg: string): string {
	return svg.replace(/></g, '>\n<');
}

export interface CreateState {
	pattern: string;
	paletteId: string;
	seed: string;
	params: Params;
	effects?: Record<string, number>;
	colors?: string[];
	background?: string;
	mode: Mode;
	deviceId: string;
	width: number;
	height: number;
}

/** Hash berversi gaya lama (Lampiran B): v,p,s,pal,bg,m,d/w+h,x. */
export function createStateHash(state: CreateState): string {
	const q = new URLSearchParams();
	q.set('v', '1');
	q.set('p', state.pattern);
	q.set('s', state.seed);
	if (state.colors?.length) q.set('pal', state.colors.join('.'));
	q.set('palette', state.paletteId);
	q.set('bg', state.background ?? 'auto');
	q.set('m', state.mode === 'compare' ? 'pair' : state.mode);
	if (state.deviceId === 'custom' || state.deviceId === 'this-screen') {
		q.set('w', String(state.width));
		q.set('h', String(state.height));
	} else q.set('d', state.deviceId);
	const x = Object.entries(state.params)
		.map(([k, v]) => `${k}:${v}`)
		.join(',');
	if (x) q.set('x', x);
	const fx = Object.entries(state.effects ?? {})
		.filter(([, v]) => v > 0)
		.map(([k, v]) => `${k}:${v}`)
		.join(',');
	if (fx) q.set('fx', fx);
	return `#${q.toString()}`;
}

/** Id pola lama sebelum daftar Fase 2; hash lama tetap terbaca. */
const LEGACY_PATTERN_IDS: Record<string, string> = { rings: 'circles', diagonals: 'stripes' };
const HEX = /^[0-9a-f]{6}$/i;
/** Baca hash gaya lama; format lama kita (pattern=…) tetap diterima agar tautan Studio lama bekerja. */
export function parseCreateHash(hash: string): Partial<CreateState> {
	const q = new URLSearchParams(hash.replace(/^#/, ''));
	const out: Partial<CreateState> = {};
	const rawPattern = q.get('p') ?? q.get('pattern');
	const pattern = rawPattern ? (LEGACY_PATTERN_IDS[rawPattern] ?? rawPattern) : rawPattern;
	if (pattern) out.pattern = pattern;
	if (q.get('palette')) out.paletteId = q.get('palette')!;
	const seed = q.get('s') ?? q.get('seed');
	if (seed) out.seed = seed;
	const mode = q.get('m') ?? q.get('mode');
	if (mode === 'pair' || mode === 'compare') out.mode = 'compare';
	else if (mode === 'light' || mode === 'dark') out.mode = mode;
	const device = q.get('d') ?? q.get('device');
	const deviceId = device ? (LEGACY_DEVICE_IDS[device] ?? device) : device;
	if (deviceId && DEVICE_PRESETS.some((d) => d.id === deviceId)) out.deviceId = deviceId;
	else if (device === 'custom') out.deviceId = 'custom';
	if (q.get('w')) out.width = clampSide(Number(q.get('w')));
	if (q.get('h')) out.height = clampSide(Number(q.get('h')));
	if (!out.deviceId && out.width && out.height) out.deviceId = 'custom';
	const bg = q.get('bg');
	if (bg === 'auto') out.background = 'auto';
	else if (bg && HEX.test(bg)) out.background = bg.toLowerCase();
	const pal = (q.get('pal') ?? q.get('colors'))?.split('.').filter((c) => HEX.test(c));
	if (pal?.length) out.colors = pal.slice(0, 5).map((c) => c.toLowerCase());
	const params: Params = {};
	const x = q.get('x');
	if (x)
		for (const pair of x.split(',')) {
			const [key, value] = pair.split(':');
			if (!key || value === undefined) continue;
			const num = Number(value);
			params[key] = value.trim() !== '' && Number.isFinite(num) ? num : value;
		}
	for (const [key, value] of q.entries()) {
		if (!key.startsWith('p.')) continue;
		const num = Number(value);
		params[key.slice(2)] = value.trim() !== '' && Number.isFinite(num) ? num : value;
	}
	if (Object.keys(params).length) out.params = params;
	const fx = q.get('fx');
	if (fx) {
		const effects: Record<string, number> = {};
		for (const pair of fx.split(',')) {
			const [key, value] = pair.split(':');
			const num = Number(value);
			if (key && Number.isFinite(num) && num > 0) effects[key] = Math.min(1, num);
		}
		if (Object.keys(effects).length) out.effects = effects;
	}
	return out;
}
