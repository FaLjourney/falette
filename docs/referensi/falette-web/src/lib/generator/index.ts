export type PatternId = 'arcs' | 'hills' | 'waves' | 'gradient';
export type WallpaperMode = 'terang' | 'gelap';

export interface Palette {
	id: string;
	name: string;
	/** Warna bentuk, urutan dari aksen utama ke pendukung. */
	colors: string[];
	/** Latar mode terang. */
	light: string;
	/** Latar mode gelap. */
	dark: string;
}

export interface GenerateOptions {
	seed: string;
	pattern: PatternId;
	palette: Palette;
	mode: WallpaperMode;
	layers?: number;
	width?: number;
	height?: number;
}

export const PATTERNS: { id: PatternId; name: string }[] = [
	{ id: 'arcs', name: 'Arcs' },
	{ id: 'hills', name: 'Hills' },
	{ id: 'waves', name: 'Waves' },
	{ id: 'gradient', name: 'Gradient' }
];

export const PALETTES: Palette[] = [
	{
		id: 'prd',
		name: 'PRD Pop',
		colors: ['#5B2BE0', '#FF6B6B', '#3ECFEA', '#FF9CE0', '#FFC94A'],
		light: '#FFF6DC',
		dark: '#17102E'
	},
	{
		id: 'senja',
		name: 'Senja',
		colors: ['#FF6B6B', '#FFC94A', '#FF9CE0', '#5B2BE0'],
		light: '#FFF1E6',
		dark: '#241016'
	},
	{
		id: 'laut',
		name: 'Laut',
		colors: ['#3ECFEA', '#5B2BE0', '#7BE0C3', '#FFC94A'],
		light: '#EAFBFF',
		dark: '#071E2B'
	},
	{
		id: 'permen',
		name: 'Permen',
		colors: ['#FF9CE0', '#FFC94A', '#3ECFEA', '#FF6B6B'],
		light: '#FFF0F8',
		dark: '#2B1024'
	},
	{
		id: 'ungu',
		name: 'Ungu Malam',
		colors: ['#5B2BE0', '#FF9CE0', '#3ECFEA', '#FFC94A'],
		light: '#F1EAFF',
		dark: '#120826'
	},
	{
		id: 'kuning',
		name: 'Kuning Pagi',
		colors: ['#FFC94A', '#FF6B6B', '#5B2BE0', '#3ECFEA'],
		light: '#FFF9E0',
		dark: '#2A2008'
	},
	{
		id: 'karang',
		name: 'Karang',
		colors: ['#FF6B6B', '#FF9CE0', '#FFC94A', '#3ECFEA'],
		light: '#FFEFEA',
		dark: '#2B1214'
	},
	{
		id: 'langit',
		name: 'Langit',
		colors: ['#3ECFEA', '#FF9CE0', '#5B2BE0', '#FFF6DC'],
		light: '#EFFAFF',
		dark: '#0A1B33'
	},
	{
		id: 'taman',
		name: 'Taman',
		colors: ['#7BE0C3', '#FFC94A', '#FF6B6B', '#5B2BE0'],
		light: '#EFFBF2',
		dark: '#0C2418'
	},
	{
		id: 'kopi',
		name: 'Kopi Susu',
		colors: ['#B07D4F', '#FFC94A', '#FF6B6B', '#5B2BE0'],
		light: '#FBF3E7',
		dark: '#211510'
	},
	{
		id: 'neon',
		name: 'Neon',
		colors: ['#3ECFEA', '#FF9CE0', '#FFC94A', '#5B2BE0'],
		light: '#F4F7FF',
		dark: '#05060F'
	},
	{
		id: 'pastel',
		name: 'Pastel',
		colors: ['#FFC7E3', '#A8E6F5', '#FFE29A', '#C4B5FD'],
		light: '#FFFBF2',
		dark: '#1D1B2E'
	}
];

export function paletteById(id: string): Palette {
	return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** Hash string deterministik (FNV-1a 32-bit). */
export function hashSeed(seed: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < seed.length; i++) {
		h ^= seed.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/** RNG deterministik mulberry32 dari seed teks. */
export function createRng(seed: string): () => number {
	let a = hashSeed(seed) || 1;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const r2 = (n: number) => Math.round(n * 100) / 100;

function shapes(opts: Required<GenerateOptions>): string {
	const { pattern, palette, layers, width: w, height: h } = opts;
	const rng = createRng(`${opts.seed}:${pattern}:${layers}`);
	const color = (i: number) => palette.colors[i % palette.colors.length];
	const out: string[] = [];

	if (pattern === 'arcs') {
		const cx = w * (0.25 + rng() * 0.5);
		const cy = h * (0.3 + rng() * 0.4);
		for (let i = layers; i >= 1; i--) {
			const radius = (Math.max(w, h) / layers) * i * (0.75 + rng() * 0.2);
			out.push(
				`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(radius)}" fill="${color(i)}" opacity="0.92"/>`
			);
		}
	} else if (pattern === 'hills') {
		for (let i = 0; i < layers; i++) {
			const base = h * (0.35 + (0.65 * i) / Math.max(1, layers - 1 || 1));
			const amp = h * (0.05 + rng() * 0.09);
			const p1 = rng() * w;
			const p2 = rng() * w;
			out.push(
				`<path d="M0 ${r2(base)} C ${r2(p1)} ${r2(base - amp)}, ${r2(p2)} ${r2(base + amp)}, ${w} ${r2(base - amp / 2)} L${w} ${h} L0 ${h} Z" fill="${color(i)}" opacity="0.95"/>`
			);
		}
	} else if (pattern === 'waves') {
		for (let i = 0; i < layers; i++) {
			const y = h * (0.15 + (0.85 * i) / Math.max(1, layers - 1 || 1));
			const amp = h * (0.03 + rng() * 0.05);
			const phase = rng() * Math.PI * 2;
			let d = `M0 ${r2(y + Math.sin(phase) * amp)}`;
			for (let x = 0; x <= w; x += w / 8) {
				d += ` L${r2(x)} ${r2(y + Math.sin(phase + (x / w) * Math.PI * 3) * amp)}`;
			}
			d += ` L${w} ${h} L0 ${h} Z`;
			out.push(`<path d="${d}" fill="${color(i)}" opacity="0.9"/>`);
		}
	} else {
		const stops = palette.colors
			.map(
				(c, i) =>
					`<stop offset="${r2(i / Math.max(1, palette.colors.length - 1))}" stop-color="${c}"/>`
			)
			.join('');
		out.push(
			`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs>`,
			`<rect width="${w}" height="${h}" fill="url(#g)"/>`
		);
		for (let i = 0; i < layers; i++) {
			out.push(
				`<circle cx="${r2(rng() * w)}" cy="${r2(rng() * h)}" r="${r2(w * (0.08 + rng() * 0.22))}" fill="${color(i)}" opacity="0.35"/>`
			);
		}
	}
	return out.join('');
}

/**
 * Hasilkan SVG wallpaper deterministik: seed + pola + palet + mode + layers
 * yang sama selalu menghasilkan string yang sama persis.
 */
export function generateSvg(options: GenerateOptions): string {
	const opts: Required<GenerateOptions> = {
		layers: 6,
		width: 450,
		height: 800,
		...options
	};
	opts.layers = Math.min(12, Math.max(2, Math.round(opts.layers)));
	const bg = opts.mode === 'gelap' ? opts.palette.dark : opts.palette.light;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${opts.width} ${opts.height}" width="${opts.width}" height="${opts.height}" role="img"><rect width="${opts.width}" height="${opts.height}" fill="${bg}"/>${shapes(opts)}</svg>`;
}

export function randomSeed(rng: () => number = Math.random): string {
	const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
	let s = '';
	for (let i = 0; i < 8; i++) s += chars[Math.floor(rng() * chars.length)];
	return s;
}

export interface GalleryItem {
	seed: string;
	pattern: PatternId;
	patternName: string;
	palette: Palette;
	mode: WallpaperMode;
}

/** Katalog galeri deterministik 100 pola (dirender bertahap di UI). */
export function galleryCatalog(count = 100): GalleryItem[] {
	const items: GalleryItem[] = [];
	for (let i = 0; i < count; i++) {
		const pattern = PATTERNS[i % PATTERNS.length];
		items.push({
			seed: `falette-${i + 1}`,
			pattern: pattern.id,
			patternName: pattern.name,
			palette: PALETTES[(i * 5 + Math.floor(i / 4)) % PALETTES.length],
			mode: i % 3 === 2 ? 'gelap' : 'terang'
		});
	}
	return items;
}
