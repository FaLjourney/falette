export type Lang = 'id' | 'en';

// Copy mengikuti prototipe Galeri (acuan visual resmi 2026-12-14),
// dengan kejujuran audit: 100 variasi, tanpa Undo, tanpa salin kode SVG.
const id = {
	skip: 'Lewati ke konten',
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
		create: 'Mulai Create →',
		menu: 'Buka menu',
		closeMenu: 'Tutup menu',
		themeDark: 'Ganti ke mode gelap',
		themeLight: 'Ganti ke mode terang',
		main: 'Navigasi utama'
	},
	hero: {
		eyebrow: 'Generator wallpaper algoritmik',
		eyebrowBadge: '100 variasi',
		titleA: 'Wallpaper',
		titleB: 'minimalis, lahir dari',
		titleC: 'algoritma.',
		leadA: 'Gratis, tanpa akun. Satu',
		leadSeed: 'seed',
		leadB:
			'melahirkan satu desain yang tidak akan sama dengan milik siapa pun — dan grafisnya otomatis menyesuaikan',
		leadC: 'ponsel, tablet, atau desktop-mu',
		tryStudio: 'Coba studionya ↓',
		exploreGallery: 'Jelajahi 100 variasi',
		stats: [
			['100', 'Variasi di galeri'],
			['12', 'Palet warna'],
			['3', 'Preset perangkat'],
			['0', 'Akun dibutuhkan']
		]
	},
	studio: {
		title: 'Falette Studio — Live',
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
			'SVG vektor tajam di semua ukuran — geser Zoom & Lapisan untuk mengubah desain langsung',
		seedLabel: 'Seed desain ini',
		copySeed: 'Salin seed',
		seedCopied: 'Seed tersalin',
		layers: 'Lapisan pola',
		layersAll: 'Semua',
		layersAria: 'Jumlah lapisan pola',
		zoom: 'Zoom pola',
		zoomAria: 'Zoom pola di dalam perangkat',
		random: 'Acak',
		download: 'Unduh SVG'
	},
	preview: {
		eyebrow: 'Pratinjau',
		title: 'Satu desain, dua suasana.',
		lead: 'Geser garis di tengah untuk membandingkan varian terang dan gelap dari palet yang sama.',
		slider: 'Perbandingan terang dan gelap',
		autoPlay: '▶ Putar geser otomatis',
		autoPause: '❚❚ Jeda geser otomatis'
	},
	explore: {
		kickerDesktop: 'Horizontal scroll · digerakkan scroll-mu',
		kickerTouch: 'Horizontal scroll · geser dengan jari',
		titleDesktopA: 'Terus scroll ke bawah,',
		titleDesktopB: 'polanya jalan ke samping.',
		titleTouchA: 'Geser ke samping,',
		titleTouchB: 'jelajahi variasi pilihan.',
		leadDesktop:
			'Kamu tidak perlu menggeser apa pun di section ini — cukup lanjutkan scroll seperti biasa, dan deretan pola ini bergerak menyamping dengan sendirinya. Klik satu kartu untuk memuatnya ke Studio.',
		leadTouch:
			'Di layar sentuh, deretan pola ini digeser dengan jari — geser ke kiri untuk melihat semua 12 variasi pilihan. Ketuk satu kartu untuk memuatnya ke Studio.',
		region: 'Deretan 12 variasi pilihan',
		pick: 'PILIHAN',
		use: 'Pakai di Studio →',
		meta: '12 variasi pilihan · dari katalog 100',
		prev: 'Geser pola ke kiri',
		next: 'Geser pola ke kanan'
	},
	gallery: {
		eyebrow: 'Galeri',
		title: '100 variasi, tanpa ribut.',
		lead: 'Pilih keluarga bentuknya, klik satu pola — langsung masuk ke Studio. Itu saja.',
		familyLabel: 'Saring keluarga bentuk',
		modeLabel: 'Saring mode terang atau gelap',
		all: 'Semua',
		allModes: 'Semua mode',
		showingA: 'Menampilkan',
		showingB: 'dari',
		showingC: 'variasi',
		empty: 'Tidak ada pola yang cocok dengan saringan ini.',
		more: 'Muat lagi ↓'
	},
	features: {
		eyebrow: 'Fitur',
		title: 'Sederhana di luar, serius di dalam.',
		cards: [
			{
				title: 'Studio Langsung, Bukan Brosur',
				body: 'Generatornya hidup di halaman ini juga: ganti pola, palet, dan perangkat, miringkan ponselnya dengan mouse, lalu unduh hasilnya — tanpa pindah halaman dulu untuk sekadar mencoba.',
				foot: ['Tilt 3D', 'Pratinjau langsung', 'Unduh SVG asli']
			},
			{
				title: 'Terang, Gelap & Bandingkan',
				body: 'Setiap desain punya dua nyawa. Putar mode wallpaper di Studio — Terang, Gelap, atau Bandingkan untuk melihat keduanya berdampingan di satu layar sebelum memutuskan.',
				foot: ['Terang', 'Gelap', 'Bandingkan']
			},
			{
				title: 'Berani Acak, Seed Tercatat',
				body: 'Tekan Acak seberani yang kamu mau. Setiap hasil punya seed yang tampil di Studio — salin seed-nya untuk memunculkan desain yang persis sama kapan pun.',
				foot: ['Acak', 'Salin seed']
			},
			{
				title: 'Galeri yang Tenang',
				body: 'Seratus variasi tidak harus melelahkan. Saring per keluarga bentuk atau mode terang–gelap, lalu klik satu kartu — pola itu langsung tampil di Studio, siap diutak-atik.',
				foot: ['4 keluarga pola', 'Terang / Gelap', 'Klik → Studio']
			},
			{
				title: 'Pintasan Keyboard',
				body: 'Tangan tetap di keyboard: R untuk mengacak, L untuk berpindah terang–gelap, D untuk mengunduh. Alur dari ide ke wallpaper jadi hitungan detik.',
				foot: ['R acak', 'L mode', 'D unduh']
			},
			{
				title: 'Atur Rasa, Bukan Cuma Pilih',
				body: 'Slider Lapisan menipiskan atau menebalkan tumpukan bentuk, slider Zoom mendekatkan pola ke layar. Dua geseran kecil, dan pola yang sama terasa seperti desain yang berbeda.',
				foot: ['Lapisan', 'Zoom 100–170%']
			}
		]
	},
	how: {
		eyebrow: 'Cara Kerja',
		title: 'Tiga langkah, di bawah semenit.',
		lead: 'Pilih pola, atur sebentar, lalu unduh — tanpa akun, tanpa ribet.',
		items: [
			{
				title: 'Pilih pola',
				body: 'Saring galeri, lalu klik satu kartu — pola itu langsung tampil di Studio, siap diutak-atik.'
			},
			{
				title: 'Atur',
				body: 'Geser slider Lapisan & Zoom, ganti palet dan mode terang–gelap — atau tekan Acak dan biarkan algoritma yang memilih.'
			},
			{
				title: 'Unduh',
				body: 'Tekan Unduh SVG (atau D di keyboard), lalu pasang file-nya sebagai wallpaper di perangkatmu.'
			}
		]
	},
	faq: {
		eyebrow: 'FAQ',
		title: 'Sering ditanyakan',
		lead: 'Hal-hal yang paling sering ditanyakan sebelum membuat wallpaper pertama.',
		items: [
			[
				'Apakah Falette gratis dan tanpa akun?',
				'Ya — gratis, tanpa akun, tanpa batas unduhan. Semua wallpaper dibuat langsung di browser-mu.'
			],
			[
				'PNG atau SVG, pilih yang mana?',
				'Di Studio halaman ini, unduhannya berupa SVG — file vektor yang tajam di ukuran apa pun. Butuh PNG yang langsung siap pasang? PNG tersedia di halaman Create, lengkap dengan pilihan ukuran dan mode terang–gelap.'
			],
			[
				'Ukuran layar saya tidak ada di daftar?',
				'Studio di halaman ini memakai preset Ponsel, Tablet, dan Desktop. Untuk ukuran persis layarmu, pakai halaman Create — di sana ada ukuran Custom: masukkan lebar dan tinggi sendiri, dari 320 sampai 7.680 px per sisi.'
			],
			[
				'Bagaimana memasangnya di ponsel?',
				'Unduh file-nya, lalu buka dari Foto/Galeri dan pilih Jadikan wallpaper (Android) atau Simpan Gambar lalu atur lewat Pengaturan → Wallpaper (iPhone).'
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
		note: 'Soal lisensi: hasil karyamu bebas dipakai, termasuk untuk keperluan komersial — Falette dirilis dengan lisensi MIT, tanpa perlu atribusi.'
	},
	cta: {
		title: 'Siap membuat wallpapermu?',
		lead: 'Satu angka, satu pola, satu palet — kurang dari semenit sampai terpasang di layarmu.',
		button: 'Create — gratis'
	},
	footer: {
		made: 'Dibuat oleh FaL.',
		license: 'Lisensi MIT ↗'
	}
};

export type Dict = typeof id;

const en: Dict = {
	skip: 'Skip to content',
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
		create: 'Start Create →',
		menu: 'Open menu',
		closeMenu: 'Close menu',
		themeDark: 'Switch to dark mode',
		themeLight: 'Switch to light mode',
		main: 'Main navigation'
	},
	hero: {
		eyebrow: 'Algorithmic wallpaper generator',
		eyebrowBadge: '100 variations',
		titleA: 'Wallpaper',
		titleB: '— minimalist, born from an',
		titleC: 'algorithm.',
		leadA: 'Free, no account. One',
		leadSeed: 'seed',
		leadB:
			"gives birth to a design unlike anyone else's — and the artwork automatically adapts to your",
		leadC: 'phone, tablet, or desktop',
		tryStudio: 'Try the studio ↓',
		exploreGallery: 'Explore 100 variations',
		stats: [
			['100', 'Variations in the gallery'],
			['12', 'Color palettes'],
			['3', 'Device presets'],
			['0', 'Accounts needed']
		]
	},
	studio: {
		title: 'Falette Studio — Live',
		pattern: 'Pattern',
		palette: 'Color palettes',
		modeLabel: 'Wallpaper mode: light, dark, or compare',
		light: 'Light',
		dark: 'Dark',
		compare: 'Compare',
		deviceLabel: 'Choose a device',
		devices: { phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop' },
		exportLabel: 'Exports',
		exportNote: 'crisp vector SVG at any size — drag Zoom & Layers to change the design live',
		seedLabel: "This design's seed",
		copySeed: 'Copy seed',
		seedCopied: 'Seed copied',
		layers: 'Pattern layers',
		layersAll: 'All',
		layersAria: 'Number of pattern layers',
		zoom: 'Pattern zoom',
		zoomAria: 'Pattern zoom inside the device',
		random: 'Shuffle',
		download: 'Download SVG'
	},
	preview: {
		eyebrow: 'Preview',
		title: 'One design, two moods.',
		lead: 'Drag the line in the middle to compare the light and dark variants of the same palette.',
		slider: 'Light and dark comparison',
		autoPlay: '▶ Play automatic slide',
		autoPause: '❚❚ Pause automatic slide'
	},
	explore: {
		kickerDesktop: 'Horizontal scroll · driven by your scrolling',
		kickerTouch: 'Horizontal scroll · swipe with your finger',
		titleDesktopA: 'Keep scrolling down,',
		titleDesktopB: 'the patterns move sideways.',
		titleTouchA: 'Swipe sideways,',
		titleTouchB: 'explore the selected variations.',
		leadDesktop:
			"You don't need to drag anything in this section — just keep scrolling as usual, and this row of patterns moves sideways on its own. Click a card to load it into Studio.",
		leadTouch:
			'On touch screens, swipe this row with your finger — swipe left to see all 12 selected variations. Tap a card to load it into Studio.',
		region: 'Row of 12 selected variations',
		pick: 'PICK',
		use: 'Use in Studio →',
		meta: '12 selected variations · from the catalog of 100',
		prev: 'Slide patterns left',
		next: 'Slide patterns right'
	},
	gallery: {
		eyebrow: 'Gallery',
		title: '100 variations, no fuss.',
		lead: 'Pick a shape family, click one pattern — it goes straight into Studio. That’s it.',
		familyLabel: 'Filter by shape family',
		modeLabel: 'Filter by light or dark mode',
		all: 'All',
		allModes: 'All modes',
		showingA: 'Showing',
		showingB: 'of',
		showingC: 'variations',
		empty: 'No variations match this filter.',
		more: 'Load more ↓'
	},
	features: {
		eyebrow: 'Features',
		title: 'Simple on the outside, serious on the inside.',
		cards: [
			{
				title: 'A Live Studio, Not a Brochure',
				body: 'The generator lives right on this page: change the pattern, palette, and device, tilt the phone with your mouse, then download the result — no need to leave the page just to try it.',
				foot: ['3D tilt', 'Live preview', 'Real SVG download']
			},
			{
				title: 'Light, Dark & Compare',
				body: 'Every design has two lives. Switch the wallpaper mode in Studio — Light, Dark, or Compare to see both side by side on one screen before you decide.',
				foot: ['Light', 'Dark', 'Compare']
			},
			{
				title: 'Shuffle Boldly, Seed Recorded',
				body: 'Hit Shuffle as boldly as you like. Every result has a seed shown in Studio — copy it to bring back the exact same design anytime.',
				foot: ['Shuffle', 'Copy seed']
			},
			{
				title: 'A Calm Gallery',
				body: 'A hundred variations don’t have to be exhausting. Filter by shape family or light–dark mode, then click a card — that pattern appears in Studio right away, ready to tweak.',
				foot: ['4 pattern families', 'Light / Dark', 'Click → Studio']
			},
			{
				title: 'Keyboard Shortcuts',
				body: 'Keep your hands on the keyboard: R to shuffle, L to switch light–dark, D to download. The path from idea to wallpaper takes seconds.',
				foot: ['R shuffle', 'L mode', 'D download']
			},
			{
				title: 'Tune the Feel, Don’t Just Pick',
				body: 'The Layers slider thins or thickens the stack of shapes, the Zoom slider brings the pattern closer. Two small drags, and the same pattern feels like a different design.',
				foot: ['Layers', 'Zoom 100–170%']
			}
		]
	},
	how: {
		eyebrow: 'How it works',
		title: 'Three steps, under a minute.',
		lead: 'Pick a pattern, tweak it briefly, then download — no account, no fuss.',
		items: [
			{
				title: 'Choose a pattern',
				body: 'Filter the gallery, then click a card — that pattern appears in Studio right away, ready to tweak.'
			},
			{
				title: 'Adjust',
				body: 'Drag the Layers & Zoom sliders, change the palette and light–dark mode — or hit Shuffle and let the algorithm choose.'
			},
			{
				title: 'Download',
				body: 'Press Download SVG (or D on the keyboard), then set the file as the wallpaper on your device.'
			}
		]
	},
	faq: {
		eyebrow: 'FAQ',
		title: 'Frequently asked',
		lead: 'The things people ask most before making their first wallpaper.',
		items: [
			[
				'Is Falette free and account-free?',
				'Yes — free, no account, no download limits. Every wallpaper is made right in your browser.'
			],
			[
				'PNG or SVG, which one?',
				'In this page’s Studio, the download is an SVG — a vector file that’s crisp at any size. Need a PNG that’s ready to install right away? PNG is available on the Create page, complete with size options and light–dark modes.'
			],
			[
				'My screen size isn’t on the list?',
				'This page’s Studio uses Phone, Tablet, and Desktop presets. For your exact screen size, use the Create page — it has a Custom size: enter your own width and height, from 320 to 7,680 px per side.'
			],
			[
				'How do I install it on my phone?',
				'Download the file, then open it from Photos/Gallery and choose Set as wallpaper (Android) or Save Image, then set it via Settings → Wallpaper (iPhone).'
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
		note: 'On licensing: your work is free to use, including for commercial purposes — Falette is released under the MIT license, no attribution needed.'
	},
	cta: {
		title: 'Ready to make your wallpaper?',
		lead: 'One number, one pattern, one palette — under a minute until it’s on your screen.',
		button: 'Create — free'
	},
	footer: {
		made: 'Made by FaL.',
		license: 'MIT license ↗'
	}
};

export const DICT: Record<Lang, Dict> = { id, en };
