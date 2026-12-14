export type Lang = 'id' | 'en';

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
		create: 'Mulai Create',
		menu: 'Buka menu',
		closeMenu: 'Tutup menu',
		themeDark: 'Ganti ke mode gelap',
		themeLight: 'Ganti ke mode terang',
		main: 'Utama'
	},
	hero: {
		eyebrow: 'Generator wallpaper algoritmik',
		titleA: 'Wallpaper minimalis dari',
		titleB: 'algoritma.',
		lead: 'Pilih pola dan palet, acak seed-nya, unduh. Gratis, tanpa akun, sepenuhnya di browser — tidak ada yang diunggah ke mana pun.',
		cta: 'Mulai Create',
		tryStudio: 'Coba Studionya',
		facts: 'Gratis · Tanpa akun · Sepenuhnya di browser · 100 variasi di galeri'
	},
	studio: {
		eyebrow: 'Studio',
		title: 'Coba langsung di sini',
		lead: 'Ini generator sungguhan, bukan gambar contoh. Ubah satu hal, hasilnya berubah saat itu juga.',
		pattern: 'Pola',
		palette: 'Palet',
		mode: 'Mode wallpaper',
		light: 'Terang',
		dark: 'Gelap',
		compare: 'Bandingkan',
		random: 'Acak',
		seed: 'Seed',
		download: 'Unduh SVG',
		openCreate: 'Buka di Create',
		advanced: 'Kontrol lanjutan',
		device: 'Perangkat',
		layers: 'Lapisan',
		note: 'Acak hanya mengganti seed. PNG dan ukuran persis perangkatmu ada di Create.',
		devices: { phone: 'Ponsel', tablet: 'Tablet', desktop: 'Desktop' }
	},
	preview: {
		eyebrow: 'Pratinjau',
		title: 'Terang dan gelap, satu desain',
		lead: 'Geser pembandingnya. Desain yang sama harus tetap layak jadi lock screen di kedua mode.',
		slider: 'Geser pembanding terang dan gelap'
	},
	explore: {
		eyebrow: 'Jelajahi',
		titleDesktop: 'Terus scroll ke bawah, polanya jalan ke samping',
		titleTouch: 'Geser ke samping, jelajahi pola pilihan',
		pick: 'Pilihan',
		prev: 'Geser pola ke kiri',
		next: 'Geser pola ke kanan',
		use: 'Pakai di Studio'
	},
	gallery: {
		eyebrow: 'Galeri',
		title: '100 variasi, tanpa ribut',
		lead: 'Empat pola, seratus kombinasi palet, seed, dan mode. Klik satu kartu, variasinya termuat di Studio.',
		all: 'Semua',
		showing: (n: number) => `Menampilkan ${n} dari 100 variasi`,
		more: 'Muat lagi'
	},
	features: {
		eyebrow: 'Fitur',
		title: 'Sedikit, tapi bekerja',
		main: [
			{
				title: 'Seed yang bisa diulang',
				body: 'Seed yang sama selalu menghasilkan wallpaper yang sama persis. Catat angkanya, desainmu bisa dibuat ulang kapan pun.'
			},
			{
				title: 'Terang dan gelap sekaligus',
				body: 'Setiap desain dirender untuk kedua mode lock screen, bukan sekadar dibalik warnanya.'
			}
		],
		rest: [
			['Tanpa akun', 'Tidak ada daftar, tidak ada masuk, tidak ada yang disimpan di server.'],
			['Di browser saja', 'Generator berjalan di perangkatmu; tidak ada unggahan.'],
			['SVG yang bersih', 'Unduh vektor yang tajam di ukuran berapa pun dari Studio.'],
			['Lisensi bebas', 'Wallpaper buatanmu CC0; kode Falette berlisensi MIT.']
		]
	},
	how: {
		eyebrow: 'Cara Kerja',
		title: 'Tiga hal yang tidak terlihat di demo',
		items: [
			{
				title: 'Seed menentukan segalanya',
				body: 'Angka seed memberi makan generator acak ber-seed. Seed 42137 selalu menggambar gambar yang sama, di perangkat mana pun.'
			},
			{
				title: 'Ukuran mengikuti perangkat',
				body: 'Di Create, wallpaper dirender pada resolusi persis layar tujuan — ponsel, tablet, desktop, atau ukuran custom.'
			},
			{
				title: 'PNG atau SVG',
				body: 'SVG adalah vektor: tajam di semua ukuran dan berkasnya kecil. PNG adalah piksel siap pasang untuk perangkat yang memintanya; ekspor PNG ada di Create.'
			}
		]
	},
	faq: {
		eyebrow: 'FAQ',
		title: 'Pertanyaan yang sering muncul',
		items: [
			[
				'Apakah Falette gratis?',
				'Ya. Semua pola, palet, dan unduhan gratis, tanpa akun dan tanpa iklan.'
			],
			[
				'Bagaimana cara menyimpan wallpaper di iPhone?',
				'Unduh berkasnya, buka di aplikasi Foto, lalu ketuk Bagikan dan pilih "Jadikan Wallpaper". Untuk PNG ukuran persis iPhone-mu, buat lewat Create.'
			],
			[
				'Bagaimana cara memasang wallpaper di Android?',
				'Unduh berkasnya, buka di Galeri, lalu pilih "Atur sebagai wallpaper" dari menu. Ukuran persis perangkatmu bisa dibuat di Create.'
			],
			[
				'Apa itu seed?',
				'Angka yang menentukan hasil acak generator. Seed yang sama selalu menghasilkan desain yang sama, jadi kamu bisa kembali ke variasi favoritmu.'
			],
			[
				'Boleh memakai wallpaper-nya untuk komersial?',
				'Boleh. Wallpaper yang kamu buat berlisensi CC0, bebas dipakai termasuk untuk keperluan komersial.'
			],
			[
				'Apakah data saya dikirim ke server?',
				'Tidak. Generator berjalan sepenuhnya di browser; tidak ada akun, cookie, atau pelacak pihak ketiga.'
			]
		]
	},
	cta: {
		title: 'Buat wallpaper pertamamu',
		lead: 'Gratis, tanpa akun, selesai dalam semenit.',
		button: 'Mulai Create'
	},
	footer: {
		made: 'Dibuat oleh FaL.',
		license: 'Lisensi MIT'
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
		create: 'Start Create',
		menu: 'Open menu',
		closeMenu: 'Close menu',
		themeDark: 'Switch to dark mode',
		themeLight: 'Switch to light mode',
		main: 'Main'
	},
	hero: {
		eyebrow: 'Algorithmic wallpaper generator',
		titleA: 'Minimalist wallpapers from an',
		titleB: 'algorithm.',
		lead: 'Pick a pattern and a palette, shuffle the seed, download. Free, no account, entirely in your browser — nothing is uploaded anywhere.',
		cta: 'Start Create',
		tryStudio: 'Try the Studio',
		facts: 'Free · No account · Entirely in your browser · 100 variations in the gallery'
	},
	studio: {
		eyebrow: 'Studio',
		title: 'Try it right here',
		lead: 'This is the real generator, not a mockup. Change one thing and the result changes instantly.',
		pattern: 'Pattern',
		palette: 'Palette',
		mode: 'Wallpaper mode',
		light: 'Light',
		dark: 'Dark',
		compare: 'Compare',
		random: 'Shuffle',
		seed: 'Seed',
		download: 'Download SVG',
		openCreate: 'Open in Create',
		advanced: 'Advanced controls',
		device: 'Device',
		layers: 'Layers',
		note: 'Shuffle changes the seed only. PNG export and your exact device size live in Create.',
		devices: { phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop' }
	},
	preview: {
		eyebrow: 'Preview',
		title: 'Light and dark, one design',
		lead: 'Drag the divider. The same design should hold up as a lock screen in both modes.',
		slider: 'Drag the light and dark divider'
	},
	explore: {
		eyebrow: 'Explore',
		titleDesktop: 'Keep scrolling down, the patterns move sideways',
		titleTouch: 'Swipe sideways, explore the picks',
		pick: 'Pick',
		prev: 'Slide patterns left',
		next: 'Slide patterns right',
		use: 'Use in Studio'
	},
	gallery: {
		eyebrow: 'Gallery',
		title: '100 variations, no fuss',
		lead: 'Four patterns, a hundred combinations of palette, seed, and mode. Click a card and it loads into the Studio.',
		all: 'All',
		showing: (n: number) => `Showing ${n} of 100 variations`,
		more: 'Load more'
	},
	features: {
		eyebrow: 'Features',
		title: 'Few, but they work',
		main: [
			{
				title: 'A seed you can repeat',
				body: 'The same seed always produces exactly the same wallpaper. Note the number and your design can be remade any time.'
			},
			{
				title: 'Light and dark together',
				body: 'Every design is rendered for both lock-screen modes, not merely color-inverted.'
			}
		],
		rest: [
			['No account', 'No sign-up, no sign-in, nothing stored on a server.'],
			['Browser only', 'The generator runs on your device; nothing is uploaded.'],
			['Clean SVG', 'Download a vector that stays sharp at any size from the Studio.'],
			['Free license', 'Your wallpapers are CC0; the Falette code is MIT licensed.']
		]
	},
	how: {
		eyebrow: 'How it works',
		title: 'Three things the demo does not show',
		items: [
			{
				title: 'The seed decides everything',
				body: 'The seed number feeds a seeded random generator. Seed 42137 always draws the same picture, on any device.'
			},
			{
				title: 'Size follows the device',
				body: 'In Create, the wallpaper renders at the exact resolution of the target screen — phone, tablet, desktop, or a custom size.'
			},
			{
				title: 'PNG or SVG',
				body: 'SVG is a vector: sharp at every size with a small file. PNG is ready-to-set pixels for devices that ask for it; PNG export lives in Create.'
			}
		]
	},
	faq: {
		eyebrow: 'FAQ',
		title: 'Frequently asked questions',
		items: [
			[
				'Is Falette free?',
				'Yes. Every pattern, palette, and download is free, with no account and no ads.'
			],
			[
				'How do I save a wallpaper on iPhone?',
				'Download the file, open it in Photos, tap Share, and choose "Use as Wallpaper". For a PNG at your exact iPhone size, make it in Create.'
			],
			[
				'How do I set a wallpaper on Android?',
				'Download the file, open it in your gallery, and choose "Set as wallpaper" from the menu. Your exact device size can be made in Create.'
			],
			[
				'What is a seed?',
				'The number that decides the generator\u2019s random result. The same seed always produces the same design, so you can return to a favorite variation.'
			],
			[
				'Can I use the wallpapers commercially?',
				'Yes. Wallpapers you make are CC0, free to use including commercially.'
			],
			[
				'Is my data sent to a server?',
				'No. The generator runs entirely in your browser; there is no account, cookie, or third-party tracker.'
			]
		]
	},
	cta: {
		title: 'Make your first wallpaper',
		lead: 'Free, no account, done in a minute.',
		button: 'Start Create'
	},
	footer: {
		made: 'Made by FaL.',
		license: 'MIT License'
	}
};

export const DICT: Record<Lang, Dict> = { id, en };
