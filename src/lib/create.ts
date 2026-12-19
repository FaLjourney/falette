import { hexToOklab, oklabToHex, oklchToHex } from './engine/color';
import { resolveColors } from './engine/palette';
import { ENGINE_VERSION } from './engine/render';
import { PALETTES } from './palettes';
import { patternMeta } from './patterns/meta';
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

/** Pointer utama perangkat; laptop sentuh tetap pointer halus (fine). */
export interface ScreenPointer {
	coarsePointer?: boolean;
	touch?: boolean;
}

/**
 * Deteksi layar pengunjung (DEV-03): screen × DPR.
 * Landscape hanya diputar jadi potret untuk perangkat sentuh berpointer
 * kasar (ponsel/tablet) dengan rasio khasnya; laptop landscape tidak
 * pernah diputar hanya karena sisi pendeknya kecil. Tanpa argumen
 * pointer, dibaca dari matchMedia/navigator browser.
 */
export function detectScreen(
	screenW: number,
	screenH: number,
	dpr: number,
	pointer: ScreenPointer = {}
): { width: number; height: number; presetId?: string; category: DeviceCategory } {
	const coarse =
		pointer.coarsePointer ??
		(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
			? window.matchMedia('(pointer: coarse)').matches
			: false);
	const touch =
		pointer.touch ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints > 0 : false);
	const scale = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
	let width = Math.round(screenW * scale);
	let height = Math.round(screenH * scale);
	const short = Math.min(screenW, screenH);
	const ratio = short > 0 ? Math.max(screenW, screenH) / short : 1;
	// Ponsel landscape rasionya panjang (≥1,6); tablet landscape 4:3–16:10
	// (≤1,65). Laptop/convertible 16:9 sisi pendek >600 tidak ikut diputar.
	const phoneLandscape = short <= 600 && ratio >= 1.6;
	const tabletLandscape = short > 600 && short <= 1100 && ratio <= 1.65;
	if (width > height && coarse && touch && (phoneLandscape || tabletLandscape))
		[width, height] = [height, width];
	width = clampSide(width);
	height = clampSide(height);
	const match = DEVICE_PRESETS.find(
		(p) =>
			Math.abs(p.width - width) <= p.width * 0.01 && Math.abs(p.height - height) <= p.height * 0.01
	);
	const category: DeviceCategory =
		match?.category ??
		(coarse && touch && short <= 600
			? 'phone'
			: coarse && touch && short <= 1100 && ratio <= 1.65
				? 'tablet'
				: width > height
					? width >= 2560
						? 'desktop'
						: 'laptop'
					: short <= 600
						? 'phone'
						: short <= 1100
							? 'tablet'
							: Math.max(width, height) >= 2560
								? 'desktop'
								: 'laptop');
	return {
		width: match?.width ?? width,
		height: match?.height ?? height,
		presetId: match?.id,
		category
	};
}

/** Jepit indeks slot warna terpilih ke jumlah slot yang ada (0 bila kosong). */
export function clampSelectedSlot(selectedSlot: number, slotCount: number): number {
	if (!Number.isFinite(selectedSlot) || slotCount <= 0) return 0;
	return Math.min(slotCount - 1, Math.max(0, Math.trunc(selectedSlot)));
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
	/** Versi engine yang menulis hash (ev); hash lama tanpa ev = versi kini. */
	engineVersion?: number;
}

/**
 * Default desain Create (sama dengan keadaan awal aplikasi). Hash parsial
 * dilengkapi dari sini, jadi field yang tak hadir membersihkan desain lama
 * alih-alih mencampurnya. Device/ukuran tidak berdefault tetap: defaultnya
 * layar terdeteksi, jadi parse membiarkannya kosong bila hash tak menyebut.
 */
export const CREATE_STATE_DEFAULTS = {
	pattern: 'hills',
	paletteId: 'senja',
	seed: '42137',
	mode: 'light' as Mode,
	background: 'auto',
	customWidth: 1170,
	customHeight: 2532
};

/** Hash berversi gaya lama (Lampiran B): v,ev,p,s,pal,bg,m,d/w+h,x. */
export function createStateHash(state: CreateState): string {
	const q = new URLSearchParams();
	q.set('v', '1');
	// Selalu versi engine yang sedang merender, bukan ev lama dari hash masuk.
	q.set('ev', String(ENGINE_VERSION));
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
const SEED = /^[A-Za-z0-9_-]{1,32}$/;
const PARAM_KEY = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
/** Versi hash/engine yang wajar: bilangan bulat 1–999, selain itu diabaikan. */
function boundedVersion(raw: string | null): number | undefined {
	if (!raw || !/^\d{1,3}$/.test(raw)) return undefined;
	const n = Number(raw);
	return n >= 1 ? n : undefined;
}
function hashSide(raw: string | null): number | undefined {
	if (!raw) return undefined;
	const n = Number(raw);
	return Number.isFinite(n) && n > 0 ? clampSide(n) : undefined;
}

/**
 * Baca hash jadi state desain lengkap berdefault: field yang tak hadir
 * atau tak sah kembali ke CREATE_STATE_DEFAULTS (params/effects/colors
 * kosong, background 'auto'), bukan mempertahankan desain sebelumnya.
 * Format lama kita (pattern=…) dan hash v=1 tanpa ev tetap diterima.
 * Device/ukuran hanya terisi bila hash menyebutnya; kosong berarti
 * pemanggil memakai layar terdeteksi. Satu sisi w/h saja dilengkapi
 * sisi Custom default agar tidak hilang.
 */
export function parseCreateHash(hash: string): Partial<CreateState> {
	const q = new URLSearchParams(hash.replace(/^#/, ''));
	// v absen (format lama) atau tak wajar tidak menggagalkan field yang
	// dikenal; ev lama dipertahankan, ev tak sah = versi engine kini.
	const rawPattern = q.get('p') ?? q.get('pattern');
	const mapped = rawPattern ? (LEGACY_PATTERN_IDS[rawPattern] ?? rawPattern) : undefined;
	const paletteId = q.get('palette');
	const seed = q.get('s') ?? q.get('seed');
	const mode = q.get('m') ?? q.get('mode');
	const bg = q.get('bg');
	const pal = (q.get('pal') ?? q.get('colors'))?.split('.').filter((c) => HEX.test(c));
	const out: Partial<CreateState> = {
		pattern: mapped && patternMeta(mapped) ? mapped : CREATE_STATE_DEFAULTS.pattern,
		paletteId:
			paletteId && PALETTES.some((p) => p.id === paletteId)
				? paletteId
				: CREATE_STATE_DEFAULTS.paletteId,
		seed: seed && SEED.test(seed) ? seed : CREATE_STATE_DEFAULTS.seed,
		params: {},
		effects: {},
		colors: (pal ?? []).slice(0, 5).map((c) => c.toLowerCase()),
		background: bg && HEX.test(bg) ? bg.toLowerCase() : CREATE_STATE_DEFAULTS.background,
		mode:
			mode === 'pair' || mode === 'compare'
				? 'compare'
				: mode === 'dark'
					? 'dark'
					: CREATE_STATE_DEFAULTS.mode,
		engineVersion: boundedVersion(q.get('ev')) ?? ENGINE_VERSION
	};
	const device = q.get('d') ?? q.get('device');
	const deviceId = device ? (LEGACY_DEVICE_IDS[device] ?? device) : undefined;
	if (deviceId && DEVICE_PRESETS.some((d) => d.id === deviceId)) out.deviceId = deviceId;
	else if (device === 'custom') out.deviceId = 'custom';
	const width = hashSide(q.get('w'));
	const height = hashSide(q.get('h'));
	if (width !== undefined || height !== undefined) {
		out.width = width ?? CREATE_STATE_DEFAULTS.customWidth;
		out.height = height ?? CREATE_STATE_DEFAULTS.customHeight;
		if (!out.deviceId) out.deviceId = 'custom';
	}
	const params: Params = {};
	const addParam = (key: string, value: string) => {
		if (!PARAM_KEY.test(key) || Object.keys(params).length >= 32) return;
		const num = Number(value);
		params[key] = value.trim() !== '' && Number.isFinite(num) ? num : value.slice(0, 32);
	};
	const x = q.get('x');
	if (x)
		for (const pair of x.split(',')) {
			const [key, value] = pair.split(':');
			if (key && value !== undefined) addParam(key, value);
		}
	for (const [key, value] of q.entries()) if (key.startsWith('p.')) addParam(key.slice(2), value);
	out.params = params;
	const effects: Record<string, number> = {};
	const fx = q.get('fx');
	if (fx)
		for (const pair of fx.split(',')) {
			const [key, value] = pair.split(':');
			const num = Number(value);
			if (key && PARAM_KEY.test(key) && Number.isFinite(num) && num > 0)
				effects[key] = Math.min(1, num);
		}
	out.effects = effects;
	return out;
}
