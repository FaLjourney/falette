import type { Category, Params } from './engine/types';

/** Metadata pola yang dibutuhkan pemilih; modul pola baru cukup menyediakan ini. */
export interface PatternMeta {
	id: string;
	name: string;
	category: Category;
	thumbParams?: Params;
}

export interface PatternGroup<T extends PatternMeta> {
	category: Category;
	patterns: T[];
}

/** Kategori yang benar-benar ada di daftar, urutan kemunculan pertama. */
export function patternCategories<T extends PatternMeta>(patterns: readonly T[]): Category[] {
	return [...new Set(patterns.map((p) => p.category))];
}

/**
 * Alias bahasa Indonesia untuk pencarian: nama tampil pola tetap Inggris,
 * tetapi kata umum Indonesia (bulan, bintang, laut, hutan, …) harus
 * menemukan pola yang dimaksud. Kunci pertama kata Inggris pada nama/id
 * pola, kunci kedua id pola tertentu yang namanya tidak memuat kata
 * Indonesianya (mis. Coral Reef -> laut), ketiga nama kategori.
 */
const TOKEN_ALIASES: Record<string, string> = {
	arcs: 'lengkung busur',
	hills: 'bukit',
	waves: 'ombak gelombang laut air',
	wave: 'ombak gelombang',
	gradient: 'gradasi warna',
	blobs: 'gumpalan',
	dots: 'titik bintik',
	stripes: 'garis belang',
	circles: 'lingkaran',
	circle: 'lingkaran',
	radial: 'memancar sinar',
	burst: 'ledakan pancaran',
	ridge: 'punggungan gunung',
	lines: 'garis',
	topography: 'topografi peta kontur',
	shapes: 'bentuk',
	hexagon: 'segi enam heksagon',
	papercut: 'kertas potong gunting',
	wavy: 'bergelombang ombak',
	forest: 'hutan pohon',
	pine: 'pinus pohon hutan',
	clouds: 'awan langit',
	cloud: 'awan langit',
	fractal: 'fraktal',
	chevron: 'zigzag',
	cubes: 'kubus kotak',
	scales: 'sisik ikan',
	rose: 'mawar bunga',
	curves: 'kurva lengkung',
	ripple: 'riak air gelombang',
	maze: 'labirin',
	starfield: 'bintang langit malam',
	kaleidoscope: 'kaleidoskop',
	overlapping: 'tumpang tindih',
	ribbons: 'pita',
	terrain: 'medan daratan gunung',
	origami: 'kertas lipat',
	crackle: 'retak retakan',
	agate: 'akik batu',
	string: 'benang tali',
	waveform: 'gelombang suara audio',
	spiral: 'spiral pusaran',
	golden: 'emas',
	tunnel: 'terowongan',
	camouflage: 'kamuflase loreng tentara',
	wood: 'kayu',
	grain: 'serat biji',
	brick: 'bata batu dinding',
	knit: 'rajut rajutan benang',
	lightning: 'petir kilat',
	rain: 'hujan',
	snow: 'salju',
	skyline: 'kota gedung bangunan',
	fantasy: 'fantasi',
	map: 'peta',
	street: 'jalan kota',
	graph: 'grafik kertas kotak',
	paper: 'kertas',
	radar: 'radar',
	marbling: 'marmer ebru',
	dithering: 'dither titik',
	glitch: 'glitch gangguan digital',
	plasma: 'plasma',
	watercolor: 'cat air lukisan',
	pixel: 'piksel',
	flame: 'api nyala',
	moon: 'bulan',
	phases: 'fase',
	rice: 'padi sawah beras',
	terraces: 'terasering bertingkat sawah',
	bamboo: 'bambu hutan',
	grove: 'rumpun hutan pohon',
	volcano: 'gunung berapi',
	leaves: 'daun tanaman',
	coral: 'karang laut terumbu',
	reef: 'terumbu karang laut',
	waterfall: 'air terjun',
	desert: 'gurun pasir',
	dunes: 'bukit pasir gurun',
	window: 'jendela',
	staircase: 'tangga',
	gates: 'gerbang pintu',
	bridge: 'jembatan',
	pagoda: 'pagoda kuil',
	orbits: 'orbit planet antariksa',
	eclipse: 'gerhana matahari bulan',
	comets: 'komet bintang antariksa',
	zodiac: 'zodiak bintang',
	wheel: 'roda',
	globe: 'bola dunia bumi',
	glyph: 'huruf glif',
	alphabet: 'alfabet huruf',
	grid: 'kisi kotak',
	code: 'kode sandi',
	ampersand: 'dan simbol',
	calligraphy: 'kaligrafi huruf',
	strokes: 'goresan',
	gears: 'roda gigi gir mesin',
	piano: 'piano musik',
	keys: 'tuts kunci',
	hot: 'panas',
	air: 'udara',
	balloons: 'balon udara',
	planes: 'pesawat',
	knight: 'kuda catur',
	fingerprint: 'sidik jari',
	house: 'rumah',
	pond: 'kolam ikan',
	peacock: 'merak burung',
	feathers: 'bulu burung',
	jellyfish: 'ubur-ubur laut',
	helix: 'heliks spiral',
	subway: 'kereta bawah tanah',
	greek: 'yunani',
	vinyl: 'vinil piringan hitam musik',
	grooves: 'alur',
	sheet: 'lembaran',
	music: 'musik lagu',
	cassette: 'kaset musik',
	tape: 'pita kaset',
	guitar: 'gitar musik',
	strings: 'senar gitar musik',
	drum: 'drum musik',
	running: 'lari olahraga',
	track: 'lintasan rel jalur',
	climbing: 'panjat tebing olahraga',
	tennis: 'tenis olahraga lapangan',
	court: 'lapangan',
	swimming: 'renang kolam olahraga',
	lanes: 'jalur lintasan',
	archery: 'panahan olahraga',
	target: 'sasaran target',
	skate: 'skateboard papan luncur olahraga',
	ramp: 'tanjakan',
	coffee: 'kopi',
	beans: 'biji kopi',
	citrus: 'jeruk buah',
	slices: 'irisan potongan',
	bowl: 'mangkuk makanan',
	rolls: 'gulungan makanan',
	chili: 'cabai pedas',
	peppers: 'cabai lada',
	mushroom: 'jamur',
	caps: 'tudung topi',
	train: 'kereta api',
	tracks: 'rel kereta jalur',
	sailboats: 'perahu layar laut kapal',
	airplane: 'pesawat terbang',
	windows: 'jendela pesawat',
	rocket: 'roket antariksa',
	launch: 'peluncuran roket',
	tram: 'trem kereta kota',
	boats: 'perahu kapal laut',
	southern: 'selatan',
	cross: 'salib silang bintang',
	milky: 'bima sakti galaksi bintang',
	way: 'jalan',
	core: 'inti pusat galaksi',
	aurora: 'aurora langit cahaya',
	nebula: 'nebula bintang antariksa',
	dominoes: 'domino kartu permainan',
	kites: 'layang-layang',
	snowflakes: 'salju kepingan',
	spider: 'laba-laba',
	web: 'jaring laba-laba',
	abacus: 'sempoa hitung',
	library: 'perpustakaan buku',
	shelves: 'rak buku',
	playing: 'bermain permainan',
	cards: 'kartu permainan',
	lanterns: 'lampion lentera lampu',
	fireflies: 'kunang-kunang serangga cahaya',
	hourglass: 'jam pasir waktu',
	chess: 'catur bidak permainan',
	pieces: 'bidak catur',
	umbrellas: 'payung hujan',
	keyholes: 'lubang kunci',
	diamonds: 'berlian belah ketupat',
	koi: 'ikan koi kolam',
	monstera: 'daun tanaman',
	murmuration: 'kawanan burung',
	metronome: 'metronom musik tempo',
	holographic: 'hologram pelangi',
	mosaic: 'mosaik ubin',
	circuit: 'sirkuit rangkaian elektronik',
	halftone: 'titik cetak',
	flow: 'aliran arus',
	field: 'ladang medan',
	isometric: 'isometrik kubus',
	plaid: 'kotak-kotak kain',
	terrazzo: 'teraso batu',
	moiré: 'moire gelombang',
	spirograph: 'spirograf spiral',
	packing: 'kemasan rapat',
	cell: 'sel',
	cellular: 'sel',
	penrose: 'penrose ubin',
	metaballs: 'bola gumpalan',
	stippling: 'titik-titik',
	crosshatch: 'arsiran silang garis',
	synthwave: 'synthwave retro matahari',
	wireframe: 'kerangka kawat',
	tie: 'ikat',
	dye: 'celup jumputan warna',
	sort: 'urut urutan',
	ascii: 'ascii huruf teks',
	batik: 'batik kain motif',
	tenun: 'tenun kain',
	anyaman: 'anyaman pandan tikar',
	ukiran: 'ukiran kayu motif',
	motif: 'motif pola',
	rumah: 'rumah gadang',
	stupa: 'stupa candi',
	wayang: 'wayang kulit',
	torii: 'torii gerbang jepang',
	zellige: 'zellige ubin maroko',
	sashiko: 'sashiko sulam jepang',
	kilim: 'kilim karpet kain',
	kente: 'kente kain',
	songket: 'songket kain emas',
	ulos: 'ulos kain batak',
	argyle: 'argyle belah ketupat',
	houndstooth: 'houndstooth kain',
	herringbone: 'herringbone tulang ikan',
	truchet: 'truchet ubin',
	voronoi: 'voronoi sel',
	bauhaus: 'bauhaus bentuk',
	phyllotaxis: 'filotaksis daun spiral',
	mondrian: 'mondrian kotak warna',
	conic: 'kerucut gradasi',
	twill: 'twill kain miring',
	hud: 'hud layar radar',
	reaction: 'reaksi',
	diffusion: 'difusi penyebaran',
	domain: 'domain',
	warp: 'lengkung distorsi',
	strange: 'aneh',
	attractor: 'penarik',
	newton: 'newton fraktal',
	kawung: 'kawung batik',
	parang: 'parang batik',
	ikat: 'ikat tenun',
	mendung: 'mendung awan batik',
	mega: 'mega besar',
	gadang: 'gadang rumah minang',
	kulit: 'kulit wayang',
	pandan: 'pandan anyaman',
	toraja: 'toraja ukiran',
	dayak: 'dayak motif kalimantan',
	tapis: 'tapis lampung kain',
	lampung: 'lampung tapis',
	sasirangan: 'sasirangan kain banjar',
	gringsing: 'gringsing tenun bali',
	sumba: 'sumba tenun',
	truntum: 'truntum batik bintang',
	magellanic: 'magellan awan galaksi',
	carina: 'carina nebula bintang',
	australis: 'selatan aurora',
	dla: 'dla kristal cabang',
	plexus: 'pleksus jaringan titik',
	memphis: 'memphis bentuk retro',
	automata: 'automata sel aturan',
	op: 'op optik ilusi',
	art: 'seni',
	duotone: 'dua warna',
	low: 'rendah',
	poly: 'poli segitiga',
	mesh: 'jaring mesh gradasi',
	attractors: 'penarik'
};

const CATEGORY_ALIASES: Record<Category, string> = {
	landscape: 'alam lanskap pemandangan daratan',
	gradient: 'gradasi warna',
	geometry: 'geometri bentuk',
	'tiles-textiles': 'ubin tekstil kain motif',
	organic: 'organik alami hidup',
	math: 'matematika hitung',
	'lines-flow': 'garis aliran arus',
	'retro-digital': 'retro digital elektronik',
	'sky-weather': 'langit cuaca antariksa'
};

/** Huruf kecil tanpa diakritik, tanda hubung jadi spasi. */
function normalize(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[-_]/g, ' ');
}

/** Kata-kata yang bisa dicari dari satu pola: nama, id, alias ID, kategori. */
function searchWords<T extends PatternMeta>(pattern: T): string[] {
	const base = normalize(`${pattern.name} ${pattern.id}`);
	const words = new Set(base.split(/\s+/).filter(Boolean));
	for (const word of [...words]) {
		const alias = TOKEN_ALIASES[word];
		if (alias) for (const a of normalize(alias).split(/\s+/)) words.add(a);
	}
	for (const a of normalize(CATEGORY_ALIASES[pattern.category]).split(/\s+/)) words.add(a);
	return [...words];
}

/**
 * Saring menurut kategori dan pencarian nama/alias Indonesia.
 * Setiap kata pencarian harus cocok (AND), jadi "fase bulan" menemukan
 * Moon Phases dan "hutan pinus" menemukan Pine Forest. Kata cocok bila
 * menjadi bagian kata pola atau diawali kata pola (bulanan -> bulan).
 */
export function filterPatterns<T extends PatternMeta>(
	patterns: readonly T[],
	query: string,
	category: Category | 'all'
): T[] {
	const tokens = normalize(query).split(/\s+/).filter(Boolean);
	return patterns.filter((p) => {
		if (category !== 'all' && p.category !== category) return false;
		if (tokens.length === 0) return true;
		const words = searchWords(p);
		return tokens.every((token) =>
			words.some((word) => word.includes(token) || (word.length >= 3 && token.startsWith(word)))
		);
	});
}

/** Kelompokkan per kategori, urutan kategori dan pola mengikuti daftar asal. */
export function groupPatterns<T extends PatternMeta>(patterns: readonly T[]): PatternGroup<T>[] {
	return patternCategories(patterns).map((category) => ({
		category,
		patterns: patterns.filter((p) => p.category === category)
	}));
}

/**
 * Pola yang tampil di panel: sejumlah tetap pola unggulan, dengan pola
 * terpilih selalu ikut walau bukan unggulan (menggantikan unggulan
 * terakhir), jadi tinggi panel tidak berubah saat pola bertambah.
 * Tanpa `baseIds` unggulannya pola pertama; dengan `baseIds` (hasil
 * acakan sesi) unggulannya mengikuti daftar itu.
 */
export function featuredPatterns<T extends PatternMeta>(
	patterns: readonly T[],
	selectedId: string,
	limit = 4,
	baseIds?: readonly string[]
): T[] {
	let featured: T[];
	if (baseIds) {
		featured = [];
		for (const id of baseIds) {
			const pattern = patterns.find((p) => p.id === id);
			if (pattern && !featured.some((p) => p.id === id)) featured.push(pattern);
			if (featured.length === limit) break;
		}
		// Daftar acakan kurang/berisi id tak dikenal: lengkapi dari awal daftar.
		for (const pattern of patterns) {
			if (featured.length === limit) break;
			if (!featured.some((p) => p.id === pattern.id)) featured.push(pattern);
		}
	} else {
		featured = patterns.slice(0, limit);
	}
	const selected = patterns.find((p) => p.id === selectedId);
	if (selected && featured.length > 0 && !featured.some((p) => p.id === selectedId)) {
		featured[featured.length - 1] = selected;
	}
	return featured;
}

/** Ambil `limit` id pola secara acak tanpa pengulangan (acak sebagian). */
export function pickRandomPatternIds<T extends PatternMeta>(
	patterns: readonly T[],
	limit = 4,
	random: () => number = Math.random
): string[] {
	const pool = patterns.map((p) => p.id);
	const count = Math.min(limit, pool.length);
	for (let i = 0; i < count; i++) {
		const j = i + Math.min(pool.length - i - 1, Math.floor(random() * (pool.length - i)));
		[pool[i], pool[j]] = [pool[j], pool[i]];
	}
	return pool.slice(0, count);
}

// Unggulan acak satu sesi halaman: diundi sekali, dipakai bersama Studio
// dan Create, jadi tidak berubah-ubah saat berpindah halaman atau memilih
// pola. Kunjungan berikutnya (muat ulang) mengundi lagi.
let sessionFeaturedIds: string[] | null = null;

export function featuredIdsForSession<T extends PatternMeta>(
	patterns: readonly T[],
	limit = 4
): string[] {
	sessionFeaturedIds ??= pickRandomPatternIds(patterns, limit);
	return sessionFeaturedIds;
}
