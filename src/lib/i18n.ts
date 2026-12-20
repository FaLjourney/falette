export type Lang = 'id' | 'en';

// Copy mengikuti prototipe Galeri (acuan visual resmi 2026-12-14),
// dengan kejujuran audit: 100 variasi, tanpa Undo, tanpa salin kode SVG.
const id = {
	skip: 'Lewati ke konten',
	meta: {
		title: 'Valchora — Wallpaper minimalis dari algoritma',
		description:
			'Valchora — generator wallpaper algoritmik gratis tanpa akun di browser: 200 pola, 36 palet, varian terang dan gelap, unduh SVG atau PNG sesuai ukuran layar.'
	},
	notFound: {
		title: 'Halaman tidak ditemukan',
		lead: 'Alamat ini tidak ada di Valchora. Mungkin tautannya salah ketik, atau halamannya sudah pindah.',
		home: 'Kembali ke Beranda'
	},
	nav: {
		home: 'Beranda',
		studio: 'Studio',
		preview: 'Pratinjau',
		explore: 'Jelajahi',
		patterns: 'Pola',
		gallery: 'Galeri',
		features: 'Fitur',
		how: 'Cara Kerja',
		faq: 'FAQ',
		language: 'Bahasa',
		moreSections: 'Section lain',
		create: 'Mulai Create',
		menu: 'Buka menu',
		closeMenu: 'Tutup menu',
		themeDark: 'Ganti ke mode gelap',
		themeLight: 'Ganti ke mode terang',
		main: 'Navigasi utama'
	},
	hero: {
		titleA: 'Wallpaper',
		titleB: 'minimalis, lahir dari',
		titleC: 'algoritma.',
		leadA: 'Gratis, tanpa akun. Satu',
		leadSeed: 'seed',
		leadB: 'menentukan satu desain. Hasilnya menyesuaikan ukuran',
		leadC: 'ponsel, tablet, atau desktop-mu',
		tryStudio: 'Coba studionya',
		exploreGallery: 'Jelajahi 100 variasi',
		stats: [
			['100', 'Variasi di galeri'],
			['36', 'Palet warna'],
			['200', 'Pola'],
			['0', 'Akun dibutuhkan']
		]
	},
	studio: {
		title: 'Valchora Studio — Live',
		pattern: 'Pola',
		palette: 'Palet warna',
		modeLabel: 'Mode wallpaper: terang, gelap, atau bandingkan',
		light: 'Terang',
		dark: 'Gelap',
		compare: 'Bandingkan',
		deviceLabel: 'Pilih perangkat',
		devices: { phone: 'Ponsel', tablet: 'Tablet', desktop: 'Desktop' },
		exportLabel: 'Ekspor',
		exportNote:
			'SVG vektor, tajam di semua ukuran. Geser Zoom dan Lapisan untuk mengubah desainnya. Untuk wallpaper ponsel, unduh PNG di halaman Create.',
		seedLabel: 'Seed desain ini',
		copySeed: 'Salin seed',
		seedCopied: 'Seed tersalin',
		layers: 'Lapisan pola',
		layersAll: 'Semua',
		layersAria: 'Jumlah lapisan pola',
		zoom: 'Zoom pola',
		zoomAria: 'Zoom pola di dalam perangkat',
		random: 'Acak',
		download: 'Unduh SVG',
		downloadError: 'SVG gagal dibuat. Coba lagi, atau pilih pola lain.',
		palettePicker: {
			seeAll: 'Lihat semua palet',
			title: 'Pilih palet',
			close: 'Tutup pemilih palet',
			searchLabel: 'Cari nama palet',
			searchPlaceholder: 'Cari palet…',
			count: 'palet',
			countOne: 'palet',
			empty: 'Tidak ada palet yang cocok. Coba kata lain.'
		},
		picker: {
			seeAll: 'Lihat semua pola',
			title: 'Pilih pola',
			close: 'Tutup pemilih pola',
			searchLabel: 'Cari nama pola',
			searchPlaceholder: 'Cari pola…',
			familyLabel: 'Saring keluarga pola',
			all: 'Semua',
			count: 'pola',
			countOne: 'pola',
			empty: 'Tidak ada pola yang cocok. Coba kata atau keluarga lain.',
			active: 'Dipakai',
			categories: {
				landscape: 'Lanskap',
				gradient: 'Gradien',
				geometry: 'Geometri',
				'tiles-textiles': 'Ubin & tekstil',
				organic: 'Organik',
				math: 'Matematika',
				'lines-flow': 'Garis & aliran',
				'retro-digital': 'Retro digital',
				'sky-weather': 'Langit & cuaca'
			}
		}
	},
	preview: {
		title: 'Satu desain, dua suasana.',
		lead: 'Geser garis di tengah untuk membandingkan varian terang dan gelap dari palet yang sama.',
		slider: 'Perbandingan terang dan gelap',
		autoPlay: 'Putar geser otomatis',
		autoPause: 'Jeda geser otomatis',
		prevPattern: 'Pola sebelumnya',
		nextPattern: 'Pola berikutnya'
	},
	explore: {
		titleDesktopA: 'Terus scroll ke bawah,',
		titleDesktopB: 'polanya jalan ke samping.',
		titleTouchA: 'Geser ke samping,',
		titleTouchB: 'jelajahi variasi pilihan.',
		leadDesktop:
			'Lanjutkan scroll ke bawah dan deretan pola ini bergerak menyamping. Klik satu kartu untuk memuatnya ke Studio.',
		leadTouch:
			'Geser deretan ini ke kiri untuk melihat semua 12 variasi pilihan. Ketuk satu kartu untuk memuatnya ke Studio.',
		region: 'Deretan 12 variasi pilihan',
		pick: 'PILIHAN',
		use: 'Pakai di Studio',
		meta: '12 variasi pilihan · dari katalog 100',
		prev: 'Geser pola ke kiri',
		next: 'Geser pola ke kanan'
	},
	gallery: {
		title: '100 variasi',
		lead: 'Saring menurut pola, ganti semua kartu ke terang atau gelap, lalu klik satu variasi untuk membukanya di Studio.',
		patternLabel: 'Saring menurut pola',
		allPatterns: 'Semua pola',
		resetPattern: 'Tampilkan semua pola',
		filterActive: 'Disaring',
		modeLabel: 'Tampilkan semua variasi terang atau gelap',
		showLight: 'Tampilkan semua variasi terang',
		showDark: 'Tampilkan semua variasi gelap',
		showingA: 'Menampilkan',
		showingB: 'dari',
		showingC: 'variasi',
		showingCOne: 'variasi',
		empty: 'Tidak ada pola yang cocok dengan saringan ini.',
		more: 'Muat lagi'
	},
	features: {
		title: 'Yang bisa kamu lakukan di sini',
		cards: [
			{
				title: 'Studio langsung di halaman ini',
				body: 'Ganti pola, palet, dan perangkat, lalu unduh hasilnya. Semua dari halaman ini, tanpa pindah ke Create dulu.'
			},
			{
				title: 'Terang, Gelap & Bandingkan',
				body: 'Setiap desain dibuat dalam varian terang dan gelap. Mode Bandingkan menampilkan keduanya berdampingan supaya kamu bisa memilih sebelum mengunduh.'
			},
			{
				title: 'Acak, seed-nya tercatat',
				body: 'Setiap hasil acak punya seed yang tampil di Studio. Salin seed itu kalau mau memunculkan desain yang sama lagi nanti.'
			},
			{
				title: 'Galeri 100 variasi',
				body: 'Saring menurut keluarga bentuk atau mode terang dan gelap. Klik satu kartu dan variasi itu terbuka di Studio.'
			},
			{
				title: 'Pintasan Keyboard',
				body: 'R untuk mengacak, L untuk berpindah terang dan gelap, D untuk mengunduh SVG.'
			},
			{
				title: 'Slider Lapisan dan Zoom',
				body: 'Lapisan mengatur jumlah tumpukan bentuk. Zoom memperbesar pola di dalam frame perangkat, dari 100% sampai 170%.'
			}
		]
	},
	how: {
		title: 'Tiga langkah, di bawah semenit.',
		lead: 'Tidak perlu akun. Semuanya berjalan di browser.',
		items: [
			{
				title: 'Pilih pola',
				body: 'Saring galeri, lalu klik satu kartu. Variasi itu terbuka di Studio.'
			},
			{
				title: 'Atur',
				body: 'Geser Lapisan dan Zoom, ganti palet atau mode terang dan gelap. Atau tekan Acak untuk seed baru.'
			},
			{
				title: 'Unduh',
				body: 'Untuk desktop atau tablet, tekan Unduh SVG (atau D di keyboard). Untuk ponsel, unduh PNG dari halaman Create, bukan SVG dari Studio di halaman ini.'
			}
		]
	},
	faq: {
		title: 'Sering ditanyakan',
		lead: 'Pertanyaan yang sering muncul sebelum unduhan pertama.',
		items: [
			[
				'Apakah Valchora gratis dan tanpa akun?',
				'Ya. Gratis, tanpa akun, dan tidak ada batas unduhan. Wallpaper dibuat di browser-mu.'
			],
			[
				'PNG atau SVG, pilih yang mana?',
				'Studio di halaman ini mengunduh SVG, file vektor yang tajam di ukuran apa pun. Kalau butuh PNG, buka halaman Create. Di sana ada pilihan ukuran dan mode terang dan gelap.'
			],
			[
				'Ukuran layar saya tidak ada di daftar?',
				'Studio di halaman ini memakai preset Ponsel, Tablet, dan Desktop. Untuk ukuran persis layarmu, pakai ukuran Custom di halaman Create: lebar dan tinggi dari 320 sampai 7.680 px per sisi.'
			],
			[
				'Bagaimana memasangnya di ponsel?',
				'Untuk ponsel, unduh PNG dari halaman Create, bukan SVG dari Studio di halaman ini. Buka PNG itu dari Foto/Galeri, lalu pilih Jadikan wallpaper (Android) atau Simpan Gambar dan atur lewat Pengaturan → Wallpaper (iPhone).'
			],
			[
				'Apa itu seed?',
				'Angka yang menentukan hasil acak generator. Seed yang sama selalu menghasilkan desain yang sama, jadi kamu bisa kembali ke variasi favoritmu.'
			],
			[
				'Apakah data saya dikirim ke server?',
				'Tidak. Generator berjalan sepenuhnya di browser; tidak ada akun, cookie, atau pelacak pihak ketiga.'
			]
		],
		note: 'Hasil karyamu bebas dipakai, termasuk untuk keperluan komersial, tanpa atribusi. Kode Valchora dirilis dengan lisensi AGPL-3.0.'
	},
	cta: {
		title: 'Siap membuat wallpapermu?',
		lead: 'Pilih pola dan palet, acak seed-nya, lalu unduh. Gratis, tanpa akun.',
		button: 'Create — gratis'
	},
	createPage: {
		title: 'Create — Buat wallpaper algoritmik | Valchora',
		description:
			'Buat wallpaper algoritmik di Create: pilih perangkat, pola, dan warna, lalu unduh sebagai PNG atau SVG, varian terang, gelap, atau keduanya. Gratis, tanpa akun.',
		home: 'Beranda',
		device: 'Perangkat',
		pattern: 'Pola',
		color: 'Warna',
		export: 'Ekspor',
		custom: 'Custom',
		width: 'Lebar',
		height: 'Tinggi',
		px: 'px',
		harmony: 'Harmoni',
		harmonies: {
			analogous: 'Analog',
			complementary: 'Komplementer',
			triadic: 'Triadik'
		},
		randomPalette: 'Acak palet',
		customPalette: 'Palet kustom',
		slots: 'Slot warna',
		slot: 'Slot',
		hex: 'Kode HEX',
		format: 'Format',
		both: 'Keduanya',
		variant: 'Varian',
		random: 'Acak',
		download: 'Unduh',
		zoomIn: 'Perbesar',
		zoomOut: 'Perkecil',
		zoomReset: 'Atur ulang zoom',
		panHint: 'Geser untuk melihat',
		params: {
			layers: 'Lapisan',
			curve: 'Kelengkungan',
			focus: 'Titik fokus',
			height: 'Tinggi',
			softness: 'Kelembutan',
			amplitude: 'Amplitudo',
			frequency: 'Frekuensi',
			type: 'Jenis',
			angle: 'Sudut',
			spread: 'Sebaran',
			thickness: 'Ketebalan',
			density: 'Kerapatan',
			size: 'Ukuran',
			drift: 'Geser',
			stretch: 'Regangan',
			bands: 'Pita',
			count: 'Jumlah',
			depth: 'Kedalaman',
			gap: 'Celah',
			irregularity: 'Ketidakteraturan',
			land: 'Daratan',
			petals: 'Kelopak',
			ripples: 'Riak',
			scale: 'Skala',
			shape: 'Bentuk',
			sheen: 'Kilau',
			style: 'Gaya',
			twist: 'Pilinan',
			variation: 'Variasi',
			water: 'Air',
			complexity: 'Kompleksitas',
			levels: 'Tingkatan',
			fill: 'Isian',
			divergence: 'Divergensi',
			shadow: 'Bayangan',
			fog: 'Kabut'
		},
		choices: {
			linear: 'Linear',
			radial: 'Radial',
			curve: 'Lengkung',
			diagonal: 'Diagonal',
			agate: 'Agate',
			arcs: 'Busur',
			arms: 'Lengan',
			basket: 'Keranjang',
			bokeh: 'Bokeh',
			burst: 'Ledakan',
			carpet: 'Karpet',
			circle: 'Lingkaran',
			clouds: 'Awan',
			diagonals: 'Diagonal',
			digital: 'Digital',
			dots: 'Titik',
			facets: 'Faset',
			fairisle: 'Fair Isle',
			fern: 'Pakis',
			flow: 'Aliran',
			geode: 'Geode',
			grid: 'Kotak-kotak',
			herringbone: 'Herringbone',
			hexagon: 'Segi enam',
			life: 'Kehidupan',
			mixed: 'Campuran',
			mountains: 'Pegunungan',
			none: 'Tanpa',
			orbs: 'Bola',
			pebbles: 'Kerikil',
			petals: 'Kelopak',
			plain: 'Polos',
			rings: 'Cincin',
			river: 'Sungai',
			rose: 'Mawar',
			rule: 'Aturan',
			scatter: 'Sebaran',
			shards: 'Pecahan',
			soft: 'Lembut',
			solid: 'Penuh',
			spiral: 'Spiral',
			square: 'Kotak',
			star: 'Bintang',
			stars: 'Bintang-bintang',
			stripes: 'Garis',
			tree: 'Pohon',
			triangle: 'Segitiga',
			weed: 'Rumput liar',
			woodland: 'Hutan'
		},
		effects: {
			title: 'Efek lapisan',
			strength: 'Kekuatan',
			names: {
				grain: 'Grain',
				scanlines: 'Scanlines',
				'reeded-glass': 'Kaca bergaris',
				'light-leaks': 'Bocoran cahaya'
			}
		},
		categories: { phone: 'Ponsel', tablet: 'Tablet', laptop: 'Laptop', desktop: 'Desktop' },
		detected: 'Terdeteksi',
		thisScreen: 'Layar ini',
		detectedHint: 'perkiraan',
		swapOrientation: 'Tukar orientasi',
		customSizeHint: 'Minimal 320 px, maksimal 7.680 px per sisi.',
		customSizeWarning:
			'Lebar dan tinggi harus antara 320 dan 7.680 px. Selama belum diperbaiki, pratinjau memakai ukuran valid terakhir dan ekspor belum bisa jalan.',
		background: 'Latar',
		bgAuto: 'Otomatis',
		bgManual: 'Manual',
		bgWarning: 'Warna latar terlalu dekat dengan warna pola. Polanya bisa sulit terlihat.',
		addSlot: 'Tambah slot',
		removeSlot: 'Hapus slot',
		copied: 'Disalin',
		svgCode: 'Kode SVG',
		copyCode: 'Salin kode',
		processing: 'Membuat berkas…',
		pngTooLarge: 'PNG {w} × {h} px terlalu besar',
		pngTooLargeBody: 'Ukurannya melewati batas PNG browser ini.',
		exportFailed: 'PNG gagal dibuat',
		exportFailedBody:
			'Browser kehabisan memori atau tidak sanggup membuat ukuran ini. Coba ukuran yang lebih kecil, atau unduh SVG-nya.',
		downloadSmaller: 'Unduh lebih kecil',
		downloadSvg: 'Unduh SVG',
		done: 'Selesai',
		close: 'Tutup'
	},
	footer: {
		made: 'Dibuat oleh FaL.',
		license: 'Lisensi AGPL-3.0'
	}
};

export type Dict = typeof id;

const en: Dict = {
	skip: 'Skip to content',
	meta: {
		title: 'Valchora — Minimalist wallpapers from an algorithm',
		description:
			'Valchora — free algorithmic wallpaper generator, no account, entirely in your browser: 200 patterns, 36 palettes, light and dark variants, SVG and PNG downloads.'
	},
	notFound: {
		title: 'Page not found',
		lead: 'This address does not exist on Valchora. The link may be mistyped, or the page has moved.',
		home: 'Back to Home'
	},
	nav: {
		home: 'Home',
		studio: 'Studio',
		preview: 'Preview',
		explore: 'Explore',
		patterns: 'Patterns',
		gallery: 'Gallery',
		features: 'Features',
		how: 'How it works',
		faq: 'FAQ',
		language: 'Language',
		moreSections: 'More sections',
		create: 'Start Create',
		menu: 'Open menu',
		closeMenu: 'Close menu',
		themeDark: 'Switch to dark mode',
		themeLight: 'Switch to light mode',
		main: 'Main navigation'
	},
	hero: {
		titleA: 'Wallpaper',
		titleB: '— minimalist, born from an',
		titleC: 'algorithm.',
		leadA: 'Free, no account. One',
		leadSeed: 'seed',
		leadB: 'determines one design. The result fits your',
		leadC: 'phone, tablet, or desktop',
		tryStudio: 'Try the studio',
		exploreGallery: 'Explore 100 variations',
		stats: [
			['100', 'Variations in the gallery'],
			['36', 'Color palettes'],
			['200', 'Patterns'],
			['0', 'Accounts needed']
		]
	},
	studio: {
		title: 'Valchora Studio — Live',
		pattern: 'Pattern',
		palette: 'Color palettes',
		modeLabel: 'Wallpaper mode: light, dark, or compare',
		light: 'Light',
		dark: 'Dark',
		compare: 'Compare',
		deviceLabel: 'Choose a device',
		devices: { phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop' },
		exportLabel: 'Export',
		exportNote:
			'Vector SVG, crisp at any size. Drag Zoom and Layers to change the design. For a phone wallpaper, download a PNG on the Create page.',
		seedLabel: "This design's seed",
		copySeed: 'Copy seed',
		seedCopied: 'Seed copied',
		layers: 'Pattern layers',
		layersAll: 'All',
		layersAria: 'Number of pattern layers',
		zoom: 'Pattern zoom',
		zoomAria: 'Pattern zoom inside the device',
		random: 'Shuffle',
		download: 'Download SVG',
		downloadError: "Couldn't create the SVG. Try again, or pick another pattern.",
		palettePicker: {
			seeAll: 'See all palettes',
			title: 'Choose a palette',
			close: 'Close palette picker',
			searchLabel: 'Search palette names',
			searchPlaceholder: 'Search palettes…',
			count: 'palettes',
			countOne: 'palette',
			empty: 'No palettes match. Try another word.'
		},
		picker: {
			seeAll: 'See all patterns',
			title: 'Choose a pattern',
			close: 'Close pattern picker',
			searchLabel: 'Search pattern names',
			searchPlaceholder: 'Search patterns…',
			familyLabel: 'Filter by pattern family',
			all: 'All',
			count: 'patterns',
			countOne: 'pattern',
			empty: 'No patterns match. Try another word or family.',
			active: 'In use',
			categories: {
				landscape: 'Landscape',
				gradient: 'Gradient',
				geometry: 'Geometry',
				'tiles-textiles': 'Tiles & textiles',
				organic: 'Organic',
				math: 'Math',
				'lines-flow': 'Lines & flow',
				'retro-digital': 'Retro digital',
				'sky-weather': 'Sky & weather'
			}
		}
	},
	preview: {
		title: 'One design, two moods.',
		lead: 'Drag the line in the middle to compare the light and dark variants of the same palette.',
		slider: 'Light and dark comparison',
		autoPlay: 'Play automatic slide',
		autoPause: 'Pause automatic slide',
		prevPattern: 'Previous pattern',
		nextPattern: 'Next pattern'
	},
	explore: {
		titleDesktopA: 'Keep scrolling down,',
		titleDesktopB: 'the patterns move sideways.',
		titleTouchA: 'Swipe sideways,',
		titleTouchB: 'explore the selected variations.',
		leadDesktop:
			'Keep scrolling down and this row of patterns moves sideways. Click a card to load it into Studio.',
		leadTouch:
			'Swipe this row left to see all 12 selected variations. Tap a card to load it into Studio.',
		region: 'Row of 12 selected variations',
		pick: 'PICK',
		use: 'Use in Studio',
		meta: '12 selected variations · from the catalog of 100',
		prev: 'Slide patterns left',
		next: 'Slide patterns right'
	},
	gallery: {
		title: '100 variations',
		lead: 'Filter by pattern, switch every card to light or dark, then click a variation to open it in Studio.',
		patternLabel: 'Filter by pattern',
		allPatterns: 'All patterns',
		resetPattern: 'Show all patterns',
		filterActive: 'Filtered',
		modeLabel: 'Show all variations in light or dark',
		showLight: 'Show all variations in light',
		showDark: 'Show all variations in dark',
		showingA: 'Showing',
		showingB: 'of',
		showingC: 'variations',
		showingCOne: 'variation',
		empty: 'No variations match this filter.',
		more: 'Load more'
	},
	features: {
		title: 'What you can do here',
		cards: [
			{
				title: 'A studio on this page',
				body: 'Change the pattern, palette, and device, then download the result. It all happens on this page, before you ever open Create.'
			},
			{
				title: 'Light, Dark & Compare',
				body: 'Every design comes in a light and a dark variant. Compare mode shows both side by side so you can choose before downloading.'
			},
			{
				title: 'Shuffle, seed recorded',
				body: 'Every shuffled result has a seed shown in Studio. Copy it if you want the same design back later.'
			},
			{
				title: 'A gallery of 100 variations',
				body: 'Filter by shape family or light and dark mode. Click a card and that variation opens in Studio.'
			},
			{
				title: 'Keyboard Shortcuts',
				body: 'R shuffles, L switches between light and dark, D downloads the SVG.'
			},
			{
				title: 'Layers and Zoom sliders',
				body: 'Layers sets how many shapes stack up. Zoom enlarges the pattern inside the device frame, from 100% to 170%.'
			}
		]
	},
	how: {
		title: 'Three steps, under a minute.',
		lead: 'No account needed. Everything runs in your browser.',
		items: [
			{
				title: 'Choose a pattern',
				body: 'Filter the gallery, then click a card. That variation opens in Studio.'
			},
			{
				title: 'Adjust',
				body: 'Drag Layers and Zoom, change the palette or the light and dark mode. Or hit Shuffle for a new seed.'
			},
			{
				title: 'Download',
				body: 'For a desktop or tablet, press Download SVG (or D on the keyboard). For a phone, download a PNG from the Create page, not the SVG from the Studio on this page.'
			}
		]
	},
	faq: {
		title: 'Frequently asked',
		lead: 'Questions that come up before the first download.',
		items: [
			[
				'Is Valchora free and account-free?',
				'Yes. Free, no account, and no download limits. Wallpapers are made in your browser.'
			],
			[
				'PNG or SVG, which one?',
				'The Studio on this page downloads an SVG, a vector file that stays crisp at any size. If you need a PNG, open the Create page. It has size options and light and dark modes.'
			],
			[
				'My screen size isn’t on the list?',
				'The Studio on this page uses Phone, Tablet, and Desktop presets. For your exact screen size, use the Custom size on the Create page: width and height from 320 to 7,680 px per side.'
			],
			[
				'How do I install it on my phone?',
				'For a phone, download a PNG from the Create page, not the SVG from the Studio on this page. Open that PNG from Photos/Gallery, then choose Set as wallpaper (Android) or Save Image and set it via Settings → Wallpaper (iPhone).'
			],
			[
				'What is a seed?',
				'The number that decides the generator’s random result. The same seed always produces the same design, so you can return to a favorite variation.'
			],
			[
				'Is my data sent to a server?',
				'No. The generator runs entirely in your browser; there is no account, cookie, or third-party tracker.'
			]
		],
		note: 'Your work is free to use, including commercially, with no attribution asked. The Valchora code is released under the AGPL-3.0 license.'
	},
	cta: {
		title: 'Ready to make your wallpaper?',
		lead: 'Pick a pattern and palette, shuffle the seed, then download. Free, no account.',
		button: 'Create — free'
	},
	createPage: {
		title: 'Create — Make algorithmic wallpapers | Valchora',
		description:
			'Make algorithmic wallpapers in Create: pick a device, pattern, and colors, then download a PNG or SVG in light, dark, or both variants. Free, no account.',
		home: 'Home',
		device: 'Device',
		pattern: 'Pattern',
		color: 'Color',
		export: 'Export',
		custom: 'Custom',
		width: 'Width',
		height: 'Height',
		px: 'px',
		harmony: 'Harmony',
		harmonies: {
			analogous: 'Analogous',
			complementary: 'Complementary',
			triadic: 'Triadic'
		},
		randomPalette: 'Shuffle palette',
		customPalette: 'Custom palette',
		slots: 'Color slots',
		slot: 'Slot',
		hex: 'HEX code',
		format: 'Format',
		both: 'Both',
		variant: 'Variant',
		random: 'Shuffle',
		download: 'Download',
		zoomIn: 'Zoom in',
		zoomOut: 'Zoom out',
		zoomReset: 'Reset zoom',
		panHint: 'Drag to look around',
		params: {
			layers: 'Layers',
			curve: 'Curvature',
			focus: 'Focal point',
			height: 'Height',
			softness: 'Softness',
			amplitude: 'Amplitude',
			frequency: 'Frequency',
			type: 'Type',
			angle: 'Angle',
			spread: 'Spread',
			thickness: 'Thickness',
			density: 'Density',
			size: 'Size',
			drift: 'Drift',
			stretch: 'Stretch',
			bands: 'Bands',
			count: 'Count',
			depth: 'Depth',
			gap: 'Gap',
			irregularity: 'Irregularity',
			land: 'Land',
			petals: 'Petals',
			ripples: 'Ripples',
			scale: 'Scale',
			shape: 'Shape',
			sheen: 'Sheen',
			style: 'Style',
			twist: 'Twist',
			variation: 'Variation',
			water: 'Water',
			complexity: 'Complexity',
			levels: 'Levels',
			fill: 'Fill',
			divergence: 'Divergence',
			shadow: 'Shadow',
			fog: 'Fog'
		},
		choices: {
			linear: 'Linear',
			radial: 'Radial',
			curve: 'Curve',
			diagonal: 'Diagonal',
			agate: 'Agate',
			arcs: 'Arcs',
			arms: 'Arms',
			basket: 'Basket',
			bokeh: 'Bokeh',
			burst: 'Burst',
			carpet: 'Carpet',
			circle: 'Circle',
			clouds: 'Clouds',
			diagonals: 'Diagonals',
			digital: 'Digital',
			dots: 'Dots',
			facets: 'Facets',
			fairisle: 'Fair Isle',
			fern: 'Fern',
			flow: 'Flow',
			geode: 'Geode',
			grid: 'Grid',
			herringbone: 'Herringbone',
			hexagon: 'Hexagon',
			life: 'Life',
			mixed: 'Mixed',
			mountains: 'Mountains',
			none: 'None',
			orbs: 'Orbs',
			pebbles: 'Pebbles',
			petals: 'Petals',
			plain: 'Plain',
			rings: 'Rings',
			river: 'River',
			rose: 'Rose',
			rule: 'Rule',
			scatter: 'Scatter',
			shards: 'Shards',
			soft: 'Soft',
			solid: 'Solid',
			spiral: 'Spiral',
			square: 'Square',
			star: 'Star',
			stars: 'Stars',
			stripes: 'Stripes',
			tree: 'Tree',
			triangle: 'Triangle',
			weed: 'Weed',
			woodland: 'Woodland'
		},
		effects: {
			title: 'Layer effects',
			strength: 'Strength',
			names: {
				grain: 'Grain',
				scanlines: 'Scanlines',
				'reeded-glass': 'Reeded glass',
				'light-leaks': 'Light leaks'
			}
		},
		categories: { phone: 'Phone', tablet: 'Tablet', laptop: 'Laptop', desktop: 'Desktop' },
		detected: 'Detected',
		thisScreen: 'This screen',
		detectedHint: 'estimate',
		swapOrientation: 'Swap orientation',
		customSizeHint: 'Minimum 320 px, maximum 7,680 px per side.',
		customSizeWarning:
			'Width and height need to be between 320 and 7,680 px. Until you fix them, the preview keeps the last valid size and export stays off.',
		background: 'Background',
		bgAuto: 'Automatic',
		bgManual: 'Manual',
		bgWarning:
			'The background color is too close to a pattern color. The pattern may be hard to see.',
		addSlot: 'Add slot',
		removeSlot: 'Remove slot',
		copied: 'Copied',
		svgCode: 'SVG code',
		copyCode: 'Copy code',
		processing: 'Creating file…',
		pngTooLarge: 'PNG {w} × {h} px is too large',
		pngTooLargeBody: "It's over this browser's PNG limit.",
		exportFailed: "Couldn't create the PNG",
		exportFailedBody:
			"The browser ran out of memory or couldn't make a PNG this size. Try a smaller size, or download the SVG instead.",
		downloadSmaller: 'Download smaller',
		downloadSvg: 'Download SVG',
		done: 'Done',
		close: 'Close'
	},
	footer: {
		made: 'Made by FaL.',
		license: 'AGPL-3.0 license'
	}
};

export const DICT: Record<Lang, Dict> = { id, en };
