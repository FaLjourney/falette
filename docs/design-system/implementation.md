# Catatan implementasi

Pola HTML dan CSS untuk membangun komponen Falette. Target browser mengikuti PRD: dua versi mayor terakhir Chrome, Edge, Firefox, dan Safari, plus Safari iOS dan Chrome Android terbaru. Bila catatan ini bertentangan dengan PRD, PRD yang berlaku.

## Akordeon

- FAQ: deretan `<details>` di dalam `<section>` yang diberi nama lewat `aria-labelledby` ke judul "FAQ". Tidak eksklusif: beberapa jawaban boleh terbuka bersamaan.
- Jangan menaruh heading di dalam `<summary>`.
- Panah digambar tepat sebelum teks judul, menunjuk ke kanan saat tertutup dan ke bawah saat terbuka. Jangan menaruhnya di tepi seberang.
- Panel Create: PRD menetapkan satu baris terbuka pada satu waktu. Selama aturan itu berlaku, pakai `<details name="create-panel">` dengan `name` yang sama di kelima baris, tanpa JavaScript.
- Jangan menambah navigasi tombol panah, `tabindex` berpindah, atau penanganan Home/End pada akordeon.

## Lembar bawah Create

- Pakai `<dialog>` non-modal yang dibuka dengan `show()`, karena preview dan tombol Acak serta Unduh tetap dipakai saat lembar terbuka. Jangan pakai `showModal()`.
- Jangan menambah `role="dialog"`, `aria-modal`, perangkap fokus, atau `inert` buatan.
- Beri nama lewat `aria-labelledby` ke judul lembar, dan selalu tampilkan tombol "Selesai".
- Sesuai PRD: fokus pindah ke dalam lembar saat dibuka, lembar tertutup dengan Esc atau digeser ke bawah, lalu fokus kembali ke kartu asal. Dialog non-modal tidak menutup sendiri dengan Esc, jadi pasang penangan `keydown`.
- Garis pegangan di atas lembar menandai bahwa lembar bisa digeser.
- Jangan menyetel `display` pada `dialog` tanpa syarat; batasi dengan `dialog[open]`.

## Menu navbar di layar sempit

- Satu `<nav>` untuk semua ukuran. Di layar sempit, daftar tautan menjadi `popover="auto"` yang dibuka tombol dengan `popovertarget`.
- Ini navigasi, bukan menu aplikasi: tautan tetap di urutan Tab, tanpa `role="menu"`, `role="menuitem"`, atau penanganan tombol panah.
- Tandai halaman yang sedang dibuka dengan `aria-current="page"`.

## Tombol salin

- Tulis ke clipboard dengan `navigator.clipboard.writeText` di dalam penangan klik.
- Umpan balik "Disalin" juga ditulis ke elemen `role="status"` yang berada di luar tombol dan kosong sampai ada penyalinan; kosongkan lagi setelah 2 detik.
- Jangan menonaktifkan tombol selama umpan balik tampil.
- Bila clipboard ditolak, tampilkan kegagalannya: kotak "Salin link ini secara manual:" dari PRD.
- Pakai penangan klik biasa, bukan atribut `command`: Safari 26.0 dan 26.1 belum mendukungnya, dan polyfill-nya berarti dependensi baru.

## Slider

- Pakai `<input type="range">` berlabel; jangan membuat slider dari `<div>`.
- Warna cukup dengan `accent-color: var(--color-accent)`.
- Nilai berformat seperti "60%" atau "135°" ditulis di teks biasa di samping label dan di `aria-valuetext`.
- Cincin fokus harus terlihat dengan kontras minimal 3:1.
- Area sentuh penggeser setinggi 44 px di semua ukuran layar.

## Warna jam di atas wallpaper

- Engine menulis warna yang berada di belakang jam ke sebuah custom property, lalu CSS menentukan warna teks dengan `contrast-color()` dari properti itu.
- Jangan menulis warna teks terpisah untuk tiap pola atau palet.

## Font

- Hanya Inter, dengan tebal 400, 700, dan 900. Satu file variabel cukup untuk ketiganya.
- Beri `font-size-adjust: from-font` pada teks, supaya pergantian dari font cadangan tidak menggeser tata letak; headline 900 paling terasa geserannya.
- Huruf besar pada gaya `label` dibuat dengan `text-transform: uppercase`, bukan dengan mengetik huruf besar di file terjemahan.

## Ukuran jam di preview

- Bungkus gambar preview dengan `container-type: inline-size`, lalu ukur jam dan tanggal dengan satuan `cqi` supaya ikut mengecil bersama gambar.
- Untuk teks yang harus tetap terbaca, batasi dengan `clamp()` dan jaga ukuran terbesar tidak lebih dari 2,5 kali ukuran terkecil.

## Tema terang dan gelap

- PRD saat ini menetapkan token gelap lewat `[data-theme="dark"]` dan menyimpan setiap pilihan toggle; ikuti itu sampai PRD diubah.
- Hanya bahan pertimbangan bila PRD diubah, bukan untuk dikerjakan sekarang: `color-scheme: light dark` pada `:root`, token warna dengan `light-dark()`, dan `<meta name="color-scheme">` yang isinya diisi skrip inline dari pilihan tersimpan. Dengan pola ini situs tetap mengikuti sistem walau JavaScript gagal dimuat.
- Juga hanya bahan pertimbangan: pada toggle dua keadaan, pilihan disimpan hanya bila berbeda dari sistem, dan dihapus bila pengguna kembali ke tema yang sama dengan sistem. PRD (THM-03) menyimpan setiap pilihan, dan itu yang berlaku.

## Home: empat layar penuh

- Navbar dan hero bersama-sama setinggi `100svh`. Preview serta FAQ (bersama ajakan penutup dan footer) masing-masing `min-height: calc(100svh - tinggi navbar)`. Semua section memakai padding atas 96 px dan `scroll-margin-top` setinggi navbar.
- Patterns, Features, dan How it works tidak diberi tinggi minimal; tingginya mengikuti isi dengan padding atas-bawah 96 px. Bidang yang punya tepi bergambar (hero, Preview, Patterns, How it works, FAQ, ajakan penutup) menambah ruang kosong di bawah isinya; lihat Tepi bidang dan gerak saat menggulir.
- Navbar bergaris bawah 4 px, jadi tingginya 72 px; `scroll-margin-top` tiap section mengikuti angka itu.
- Di kanvas desain, `100svh` diganti tinggi tetap 900 px (desktop), 1024 px (tablet), dan 812 px (ponsel), karena artboard tidak punya tinggi layar. Jangan menyalin angka itu ke kode.
- Di ponsel, mockup hero mengambil sisa tinggi layar setelah judul dan tombol; jangan memberinya tinggi tetap.
- Di ponsel (sampai 640 px) kedua tombol hero tampil di bawah mockup tanpa menggandakan markup: pembungkus teks diberi `display: contents`, lalu mockup diberi `order: 1` dan baris tombol `order: 2`. Urutan di DOM tetap judul, kalimat, tombol, mockup, jadi urutan fokus dan pembaca layar tidak berubah.
- Baris tombol itu selebar isi dengan batas 340 px dan berada di tengah; kedua tombol berbagi lebar sama rata dan tidak turun baris, juga di lebar 320 px.

## Pola Arcs di pojok hero

- Empat lingkaran sepusat berwarna rata, berpusat 64 px di luar pojok kiri atas hero (ke kiri dan ke atas), seperti pusat pola Arcs yang berada di luar kanvasnya, sehingga yang terlihat busur di pojok dan judul tidak tertimpa. Jari-jari terluar 33% tinggi layar (`33svh` di kode, 297 px di kanvas desain), tetapi tidak lebih dari `max(224px, 224px + (100vw - 1264px) * 0.42)`, supaya busurnya selalu berhenti sebelum judul. Jari-jari tiap cincin mengikuti pola Arcs: 100%, 78%, 56%, dan 34%.
- Warnanya empat warna wallpaper yang mengikuti tema website, dari luar ke dalam: biru, pink, coral, grape. Tanpa garis tepi dan tanpa bayangan.
- Hiasan saja: `aria-hidden`, tidak bisa diklik, dan berada di belakang teks, gambar hero, dan tombol.
- Tampil mulai lebar 1024 px dan mengecil bersama lebar layar: 224 px sampai lebar 1264 px, lalu membesar sampai 297 px di 1440 px. Di bawah 1024 px judul hero menempati pojok kiri atas, jadi pola disembunyikan.
- Saat halaman digulir, pola turun 30 px selama hero keluar layar. Yang digambar lingkaran penuh, bukan seperempat, supaya tepi atasnya tetap tertutup saat bergeser.

## Mockup hero

- Ukuran dan posisi semua bentuk memakai satuan `cqw` dari area gambar yang diberi `container-type: inline-size`, supaya susunan mengecil tanpa `transform: scale()`.
- Garis tepi bentuk tetap 4 px di semua ukuran dengan `vector-effect: non-scaling-stroke`.
- Pergantian berhenti setelah 6 kali (12 detik), dan berhenti seterusnya begitu mockup disentuh.
- Pergantian perangkat dan pola memakai satu pewaktu 2 detik yang dilewati saat mockup disentuh, diarahkan kursor, atau difokus, saat `document.hidden`, dan saat `prefers-reduced-motion`.

## Daftar Features

- Section berdiri di atas `color-bg`, tanpa kartu. Tiap butir adalah `<div>` bergaris atas 4 px; gambar kecil dan judul berada dalam satu baris (`display: flex; align-items: center; gap: 12px`), kalimatnya di bawah.
- Gambar kecil setinggi 52 px bertepi 4 px `color-border-strong`, berlatar `color-paper`, dan `aria-hidden`. Private & Free: jendela browser (bilah atas 9 dari 36 satuan berwarna `color-border-strong` dengan dua kotak kecil) berisi tiga lapis gelombang. Custom Palettes: strip empat warna satu palet terkurasi. PNG & SVG: satu bidang berkurva dengan garis tepi 2 px dan dua titik jangkar persegi, tanda bahwa hasilnya vektor.
- Warna di dalamnya mengikuti tema website seperti wallpaper contoh lain; garis dan titik jangkar memakai `color-text`.
- Butir tidak bisa diklik, tidak punya gaya hover, dan tidak berbayangan. Bayangan keras hanya untuk yang didaftar di README (Kisi, jarak, dan bentuk).

## Pembanding di Home

- Satu `<input type="range">` transparan menutupi seluruh gambar; pegangan bulat dan garis pemisah hanya gambar (`aria-hidden`). Dengan begitu seret, sentuh, dan tombol panah memakai kontrol yang sama.
- Tulis posisinya ke `aria-valuetext`, mis. "65% terang, 35% gelap".
- Focus ring digambar pada bingkai lewat `:has(input:focus-visible)`, bukan `:focus-within`, supaya hanya muncul saat pembanding dipakai dengan keyboard. Dengan `:focus-within`, garis itu ikut muncul setiap kali gambar diklik atau disentuh.
- Kalimat petunjuk di bawah judul Preview memberi tahu bahwa gambarnya bisa digeser. Teksnya harus ada di PRD dan di file terjemahan sebelum dipakai.
- Di ponsel, gambar pembanding memakai rasio 4:3 supaya cukup tinggi untuk digeser dengan jempol.
- Pegangan bulat dijepit 24 px dari tepi kiri dan kanan bingkai (`clamp(24px, X%, calc(100% - 24px))`), jadi tetap utuh di 0% dan 100%. Garis pemisah tetap di posisi sebenarnya.
- Padding atas section Preview 64 px, dan tinggi gambar dibatasi `max(260px, calc(100svh - 346px))`, supaya judul, bingkai, dan baris tombol muat dalam satu layar mulai tinggi 720 px. Beri gambar `width: 100%`; tanpa itu batas tinggi ikut mempersempitnya lewat rasio.
- Jam dan tanggal di gambar pembanding berada di kiri atas, rata kiri, bukan di tengah. Di bingkai yang lebar, hanya sudut itu yang kosong di keempat pola.

## Preview di Home: pola berganti

- Pola di pembanding berganti tiap 3 detik (HOME-05), dimulai dari Hills supaya saat halaman dibuka Preview tidak menampilkan gambar yang sama dengan mockup hero (Arcs): Hills, Waves, Gradient, Arcs. Kedua sisi (terang dan gelap) berganti bersamaan.
- Pewaktu dilewati selama kursor ada di atas pembanding, selama penggeser difokus, selama pembanding tidak terlihat di layar, saat `document.hidden`, dan saat `prefers-reduced-motion`. Ia berhenti setelah 4 pergantian, kembali di pola awal, dan berhenti seterusnya begitu pembanding disentuh.
- Nama pola yang sedang tampil masuk ke `aria-label` gambar, mis. "Wallpaper Hills versi terang". Jangan memakai `aria-live`; pergantian otomatis tidak perlu dibacakan.
- Di kanvas desain keempat pola digambar tangan sebagai contoh. Di kode, pakai `render(config)` dari engine dengan palet dan seed yang sama dengan nilai awal halaman Create, supaya yang dilihat di Preview sama dengan yang didapat setelah menekan Create.

## Galeri pola di Home

- Ubin dibuat dari daftar pola ringan (ENG-10), jadi galeri bertambah sendiri saat pola baru masuk. Di MVP isinya empat ubin dalam satu baris.
- Gambar ubin adalah hasil `render(config)` berukuran kecil dengan palet dan seed awal halaman Create, dalam varian yang mengikuti tema website.
- Tiap ubin adalah tautan ke Create dengan pola itu di hash URL, memakai format link berbagi (Lampiran B). Jangan membuat format parameter baru.
- Di galeri Create, nama pola dan kategori ditulis sebagai dua elemen terpisah supaya pembaca layar memberi jeda di antaranya. Ubin di Home hanya memuat nama.
- Tautan Lisensi MIT di footer menuju berkas `LICENSE` di cabang utama repositori, jadi repositori harus publik dan berkas itu harus ada. Footer tidak punya tautan lain.

## Tumpukan wallpaper di ajakan penutup

- Tiga kartu berposisi absolut di satu wadah `role="img"` dengan satu deskripsi; tiap kartu `aria-hidden`.
- Pewaktu berhenti setelah 3 pergeseran, saat urutan kartu kembali seperti semula, dan berhenti seterusnya begitu tumpukan disentuh.
- Ada tiga posisi tetap (atas, tengah, belakang), masing-masing dengan `translate`, `rotate`, dan `z-index` sendiri. Pewaktu hanya menggeser kartu ke posisi berikutnya; yang dianimasikan hanya `translate` dan `rotate`, selama 500 ms dengan `ease-out`, kurva yang sama dengan transisi lain.
- Pewaktu dilewati saat kursor ada di atas tumpukan, saat `document.hidden`, dan saat `prefers-reduced-motion`; transisinya juga hanya dipasang di dalam `prefers-reduced-motion: no-preference`.
- Gambar kartu adalah hasil `render(config)` kecil dari tiga pola dan tiga palet berbeda. Di desain: palet contoh Home (warna tabrak di atas `color-paper`), Senja, dan palet biru contoh; dua yang terakhir disebut di catatan ListRow. Jangan memakai satu palet untuk ketiganya.

## Tepi bidang dan gerak saat menggulir

- Tiap bidang yang punya tepi bergambar diberi `position: relative`, `overflow: clip`, dan `isolation: isolate`. Lapisannya SVG berposisi absolut di dasar bidang: `viewBox="0 0 1440 460"`, `preserveAspectRatio="none"`, tinggi 460 px (400 px di bawah 861 px), dan `bottom: -160px`, supaya lapisan yang bergeser naik tetap menutup dasar bidang.
- Di ponsel (sampai 640 px) lebar lapisan 280% dari sisi kiri, supaya lerengnya tidak menjadi curam; sisanya terpotong oleh `overflow: clip`.
- Batas dua lapis memakai SVG yang lebih pendek: `viewBox="0 0 1440 240"`, tinggi 240 px dengan `bottom: -120px` (200 px dan -100 px di ponsel), garis dasar lapisan di 52 dan 94.
- Di hero, tiga lapisan jauh berada di belakang gambar dan lapisan terdekat di depannya. Teks dan tombol selalu di atas semua lapisan.
- Gerak gulir memakai animasi CSS yang digerakkan gulir, tanpa JavaScript dan tanpa pustaka. Bidang diberi `view-timeline`; lapisan dan isinya memakai `animation-timeline` ke nama itu. Hero memakai rentang `exit 0%` sampai `exit 100%`, bidang lain `cover 0%` sampai `cover 100%`, dan isi yang naik `entry 0%` sampai `cover 38%`. Yang dianimasikan hanya `translate` dan `transform`.
- Tulis `animation-timeline` dan `animation-range` sesudah singkatan `animation`, karena singkatan itu mengatur ulang keduanya.
- Jarak geser tiap elemen ditulis sebagai properti kustom `--d` (px) dan dikalikan `--k`: 1, atau 0,55 di bawah 861 px.
- Ornamen hero menjalankan dua animasi pada `transform`: gerak pelan berwaktu dan geser gulir. Gabungkan dengan `animation-composition: replace, add`; tanpa itu animasi kedua menimpa yang pertama. Kedalaman 3D dan putaran mengikuti kursor tetap memakai `translate` dan `rotate`.
- Ubin Patterns tidak digeser sendiri-sendiri: keempatnya naik bersama isi section, supaya gambar dan namanya selalu sebaris.
- Semua gerak ini berada di dalam `@media (prefers-reduced-motion: no-preference)`, dan gerak gulir juga di dalam `@supports ((animation-timeline: view()) and (animation-range: entry))`. Tanpa dukungan browser, halaman tampil diam di posisi desainnya; tidak perlu polyfill atau pengganti JavaScript. Dukungan: Chrome 115, Safari 26, Firefox 159.
- Posisi diam adalah posisi desain. Jangan menaruh isi yang hanya terbaca di awal atau akhir animasi.
- Di kanvas desain, gerak gulir hanya aktif saat artboard Home dibuka satu layar penuh dan digulir sebagai halaman; kelas `fl-live` pada akar menandainya, dan di tampilan kanvas artboard tampil diam. Kelas dan pemeriksaannya hanya keperluan kanvas; jangan disalin ke kode.
- Tangkapan layar Playwright dijalankan dengan `reducedMotion: 'reduce'`, supaya hasilnya tidak bergantung pada posisi gulir atau waktu.

## Kartu langkah How it works

- Susunan kartu memakai kisi dua kolom (`2fr 3fr`); kartu pertama diberi `grid-row: span 2`, dan kartu kedua serta ketiga memakai `flex-direction: row`. Kedua baris kisi sama tinggi (`grid-auto-rows: 1fr`) selama susunannya dua kolom. Urutan di DOM tetap 1, 2, 3.
- Gambar di tiap kartu disusun dari elemen HTML dengan flex dan grid yang berada di tengah bidang gambarnya, bukan satu berkas gambar, supaya tepi 4 px dan bayangan 6 px tidak ikut mengecil dan susunannya tetap pas saat bidang gambar berubah bentuk (tegak, melebar, atau 16:10 di ponsel).
- Wallpaper kecil di dalamnya adalah hasil `render(config)` dalam varian yang mengikuti tema website; empat gambar di langkah 1 memakai palet yang sama dengan ubin Patterns, dan strip palet di langkah 2 memakai empat warna gambar di atasnya.
- Di ponsel bidang gambarnya sempit dan tinggi: langkah 1 menampilkan dua gambar bertumpuk, langkah 2 gambar dan strip paletnya, langkah 3 ponsel kecilnya saja.
- Seluruh gambar `aria-hidden`; arti tiap langkah sudah ada di judul dan kalimatnya. Tombol Acak dan unduh di gambar hanya lukisan, bukan `<button>`, dan tidak bisa difokus.
- Kartu tidak bisa diklik, tidak punya gaya hover, dan tidak berbayangan.
- Di mode warna paksa, gambar diberi `forced-color-adjust: none`.

## Gambar kecil di kartu How it works

- Thumbnail dan tombol di dalam gambar kartu memakai bayangan 4 px (`shadow-pop-s`), bukan 6 px seperti kartunya, dan paling banyak satu atau dua elemen yang terangkat per gambar. Jarak antarelemen 12 px, atau 8 px di baris strip palet.

## Lewati ke isi

- Elemen pertama yang bisa difokus adalah tautan "Lewati ke isi" ke `<main id="main" tabindex="-1">`. Tautan itu berada di luar layar sampai difokus, lalu tampil di kiri atas di atas navbar: tinggi 44 px, tepi 4 px, latar `color-bg`.
- `<main>` membungkus semua section dari hero sampai ajakan penutup; navbar dan footer berada di luarnya.
- Teksnya ("Lewati ke isi", EN "Skip to content") harus masuk PRD dan file terjemahan sebelum dipakai.

## Ornamen di belakang Preview dan How it works

- Pembungkus bingkai pembanding dan pembungkus daftar langkah diberi `position: relative`. Ornamen adalah SVG berposisi `absolute` dengan `z-index: 0` dan `pointer-events: none`; isi di depannya diberi `z-index: 1`.
- Ukuran dan letak di desktop. Preview: lingkaran 132 px (atas -52 px, kanan -40 px), segitiga 124 px diputar -14° (kiri -76 px, 54% dari atas), zigzag 170 px (atas -33 px, 17% dari kanan). How it works: lingkaran ungu 120 px (kiri -52 px, 20% dari atas), lingkaran pink 128 px (atas -48 px, kanan -44 px), segitiga 116 px diputar 14° (kanan -46 px, bawah -36 px), gelombang 150 px (9% dari kiri, bawah -31 px).
- Di ponsel (sampai 640 px) semuanya mengecil kira-kira dua pertiga dan mengintip lebih sedikit, karena jarak sisi halaman hanya 32 px.
- Section memakai `overflow: clip`, jadi ornamen yang keluar dari sisi layar terpotong dan tidak menimbulkan gulir mendatar.

## Layar pendek

- Di bawah 380 px, headline hero memakai 2.75rem supaya tetap tiga baris.
- Di layar selebar sampai 640 px dan setinggi sampai 740 px, grafik hero mengecil dari 240 ke 170 px, sehingga kedua tombol hero terlihat di layar pertama pada 360 × 640. Urutannya tetap: teks, grafik, tombol.
- Di lebar 641 sampai 1023 px dengan tinggi sampai 700 px (ponsel mendatar), grafik hero mengecil ke 220 px.
- Bila tombol hero tetap tidak muat (mis. 320 × 568 atau ponsel mendatar), tombol Create di navbar yang tampil.

## Tombol Create di navbar

- Sembunyikan dengan `visibility: hidden`, bukan `display: none`, supaya tempatnya tetap ada dan tombolnya keluar dari urutan fokus selama tersembunyi.
- Tampilkan saat baris tombol hero tidak terlihat penuh di antara tepi bawah navbar dan tepi bawah layar; di kode pakai `IntersectionObserver` pada baris tombol itu dengan `rootMargin` atas sebesar tinggi navbar.
- Tanpa JavaScript tombol harus tampil: tulis keadaan tersembunyi sebagai tambahan yang dipasang skrip, bukan sebagai bawaan.

## Navbar Home

- Panel menu ponsel muncul tepat di bawah bar dengan latar `color-bg` dan garis bawah 4 px, menimpa halaman tanpa menggeser isinya, supaya tautan jangkar mendarat di tempat yang benar. Panel adalah popover dan berada di top layer, jadi posisinya dihitung dari viewport: `position: fixed` dengan `top` setinggi bar, bukan `top: 100%`. Tutup menu sesudah navigasi berjalan, bukan sebelum, supaya tautannya tidak hilang saat sedang diikuti.
- Tombol tema berada di luar kelompok tautan, supaya tetap terlihat saat kelompok itu disembunyikan di bawah 900 px.
- Pemilih bahasa dan semua dropdown di Create memakai tombol dengan daftar pilihannya sendiri (lihat Isian), bukan tampilan `<select>` bawaan (keputusan FaL, 5 Desember 2026). Saat bahasa berganti, pindah ke rute bahasa itu.
- Perilaku dropdown: klik, Enter, Spasi, atau panah atas/bawah pada tombol membuka daftar dan memindahkan fokus ke pilihan aktif; panah, Home, dan End berpindah di dalam daftar; Enter atau Spasi memilih dan mengembalikan fokus ke tombol; Esc, Tab, atau klik di luar menutup tanpa mengubah nilai. Selama fokus di daftar, pintasan halaman seperti R tidak berlaku. Tombol memakai `aria-haspopup="listbox"` dan `aria-expanded`; daftar `role="listbox"` berisi `role="option"` dengan `aria-selected`.
- Di kode, yang penting adalah tampilan dan perilaku di atas. `<select>` asli boleh dipertahankan bila daftar pilihannya bisa digaya seperti ini di browser sasaran; bila tidak, pakai tombol dan listbox. Catatan: dengan listbox buatan sendiri, ponsel tidak lagi menampilkan pemilih bawaan sistem.
- Home memakai dropdown yang sama untuk pemilih bahasa, di navbar dan di menu ponsel, sehingga navbar Home dan Create tetap sama.
- Tautan section aktif diberi `aria-current="true"`, dan garis bawahnya digambar dari atribut itu. Section aktif adalah yang terakhir melewati 40% tinggi layar; di kode boleh memakai `IntersectionObserver`. How it works ikut dihitung sebagai section, supaya tautan Features tidak tetap bergaris bawah saat pengunjung sudah melewatinya.
- Di lebar 900 sampai 959 px, padding sisi bar menjadi 24 px dan jarak antartautan 16 px, supaya susunan desktop muat dalam satu baris. Di bawah 380 px padding sisi bar menjadi 16 px, supaya logo, tempat tombol Create, tombol tema, dan tombol menu muat di lebar 360 px tanpa menyempit (keputusan FaL, 5 Desember 2026).
- Navbar halaman Create sama dengan Home: logo, Create, Preview, Patterns, Features, FAQ, dropdown bahasa, dan tombol tema, dengan garis bawah 4 px. Di Create, Create tampil sebagai tautan halaman aktif bergaris bawah (`aria-current="page"`), bukan tombol pop, supaya Unduh tetap satu-satunya tombol pop utama di layar. Ini keputusan FaL (5 Desember 2026) dan sudah tertulis di PRD (NAV-14; NAV-05 untuk layar sempit). Di bawah 900 px (NAV-05, sama dengan Home) bar memuat logo, tombol tema, dan tombol menu; panel menu menimpa halaman dan memuat Create sebagai tautan halaman aktif, keempat tautan, dan dropdown bahasa. Panel menutup saat tautannya diketuk, saat ketukan jatuh di luar navbar, atau saat Esc ditekan, dan di bawah 360 px nama Falette disembunyikan. Create adalah satu halaman: di bawah lebar 1024 px artboard Create desktop memuat desain ponsel dan tablet (artboard Create ponsel sebagai komponen anak), jadi tidak ada susunan ketiga untuk layar kecil. Tata letak berganti di 1024 px dan navbar di 900 px: di rentang 900 sampai 1023 px bar memuat tautan lengkap di atas tata letak lembar bawah. Ponsel mendatar memakai tata letak lembar bawah yang sama; susunan dua kolom untuk bingkai mendatar pernah digambar dan dibatalkan (keputusan FaL, 5 Desember 2026).
- Ukuran bar di Create: mulai 1024 px sama dengan Home (72 px, padding sisi 32 px), dengan isi selebar paling banyak 1440 px. Di bawah 1024 px bar setinggi 56 px dengan padding sisi 16 px, mengikuti jarak sisi tata letak lembar bawah (keputusan FaL, 5 Desember 2026).
- Create juga punya tautan "Lewati ke isi" dan satu `<h1>` tersembunyi berisi "Create".

## Create: yang digambar di artboard tetapi belum ada di PRD

Hal-hal berikut ada di artboard Create sejak kritik 5 Desember 2026 dan menunggu keputusan PRD. Sebelum disetujui, PRD yang berlaku.

- Tombol Urungkan di samping Acak mengembalikan hasil Acak dan semua perubahan warna: memilih palet, Acak palet, menambah atau menghapus slot, dan mengganti warna slot (satu langkah per rangkaian geseran color picker). Sampai 20 langkah, juga lewat Ctrl/Cmd+Z, dan tombolnya menyebut pintasan itu di `title`. Sesudah Urungkan, tautan "Ulangi" tampil di baris status di bawah preview sampai ada perubahan baru; pintasannya Ctrl/Cmd+Shift+Z atau Ctrl+Y. PRD menaruh undo/redo di Fase 2, di samping Acak (PAT-06); di sini Ulangi tidak berada di bar aksi karena bar tidak cukup lebar untuk empat tombol. Keputusan FaL di kritik keempat (5 Desember 2026), belum digambar: Urungkan dan Ulangi akan pindah berdua menjadi sepasang tombol ikon di bawah preview, dan bar aksi tinggal Acak dan Unduh.
- Varian Ekspor punya pilihan ketiga, Keduanya, yang mengunduh versi terang dan gelap sekaligus; nama kedua berkas tampil di bawahnya. PRD menaruh pasangan terang-gelap di ZIP (EXP-09, P1).
- Saat formatnya Kode SVG, tombol utama menjadi "Salin kode" dan panel kode tidak punya tombol salin sendiri. PRD (EXP-03) menaruh tombol Salin kode di panel kode.
- Di tampilan Berdampingan, preview yang akan diunduh diberi keterangan "Yang diunduh" berikon unduh (atau "Yang disalin" berikon salin saat formatnya Kode SVG) di samping labelnya.
- Di bawah pilihan Format ada satu kalimat tentang format terpilih, diambil dari jawaban FAQ nomor 2.
- Setelah unduhan dimulai, baris di bawah preview menampilkan "Unduhan dimulai." dan tautan "Cara memasang wallpaper" ke FAQ; keterangan itu hilang begitu pengaturan berubah.
- Ukuran Custom di luar 320–7680 px menampilkan kotak peringatan honey "Ukuran di luar batas" di bawah isian, dan preview memakai nilai batas terdekat. Di bawah isian yang sah tampil "320 sampai 7680 px per sisi.".
- Lembar bawah di ponsel lebih pendek untuk Pola dan Warna (324 px) dan untuk Mode (132 px), supaya preview lebih besar; Perangkat dan Ekspor tetap 404 px.
- Isian HEX yang belum sah menampilkan baris "Tulis 6 digit HEX, mis. #81b29a." di bawah penyunting slot. COL-03 belum menyebut pesan salah untuk isian ini.
- Kata "seed N" pada keterangan di bawah preview adalah tombol bergaris bawah titik-titik. Diklik, diketuk, atau ditekan Enter, ia membuka keterangan kecil berisi arti seed dari glosarium PRD: "Angka penentu hasil acak. Seed yang sama memberi hasil yang sama."; keterangan menutup dengan Esc, klik kedua, atau saat fokus pindah. Berlaku di desktop, tablet, dan ponsel.
- Panel desktop dirapatkan di layar yang lebih pendek dari 880 px (lihat Panel pengaturan). PRD hanya mengatur lebar layar (8.1), bukan tingginya.
- Di bawah lebar 372 px kelima kartu ringkasan ponsel tersusun dua baris (tiga dan dua) supaya labelnya tidak terpotong, dan di layar yang sangat pendek lembar bawah dipendekkan supaya preview tetap terlihat.

## Panggung preview Create

- Di desktop halaman Create setinggi `100dvh` tanpa scroll halaman: panggung dan panel mengisi sisa tinggi, dan hanya isi panel yang bergulir.
- Panggung diberi `container-type: size`. Lebar tiap ubin dihitung dari sisa lebar dan tinggi panggung dengan `min()`: susunan bertumpuk memakai `min(100cqw, (100cqh - ruang keterangan) / 2 * rasio)`, susunan berdampingan memakai `min((100cqw - celah) / 2, (100cqh - ruang keterangan) * rasio)`.
- Angka di artboard: ruang keterangan 132 px (bertumpuk, dua baris keterangan) dan 56 px (berdampingan, satu baris), celah antarubin 48 px, ruang bayangan 8 px yang dikurangkan dari lebar ubin, dan padding panggung 28 px.
- Susunan dipilih menurut PRD (MODE-03): yang membuat kedua gambar lebih besar. PRD tidak mengatur bila keduanya persis sama besar; saran desain: ikuti orientasi, gambar lanskap bertumpuk dan gambar potret berdampingan.
- Artboard memakai jalan pintas: gambar lanskap selalu bertumpuk dan gambar potret selalu berdampingan. Dengan panggung artboard, hasilnya sama dengan aturan PRD untuk ponsel, tablet, dan wallpaper 16:9 di jendela selebar 1440 px ke atas. Yang berbeda: 16:9 di 1366 × 768 dan 1280 × 720 lebih besar bila berdampingan (selisih lebar ubin sekitar 17 px), dan 16:10 di 1440 × 900 nyaris seri (424 lawan 422 px). Di kasus itu aturan PRD yang berlaku, bukan gambar artboard.
- Jangan memberi panggung tinggi minimal tetap; di laptop 1366 × 768 itu membuat ubin Gelap terpotong.

## Palet terkurasi

- Artboard Create memakai 12 palet terkurasi (COL-01) dari rencana Sesi 3, HEX versi terang: Senja `81b29a f2cc8f e07a5f 3d405b`; Fajar `cc742c a62b4f 3a5796 033c69` dengan latar Manual `c5e2fd`; Laut `009b97 006978 005890 054182 19315e`; Hutan `1aa951 2e7e6b 005546 004031`; Pasir `b28d00 8e2900 4f2300`; Kabut `78b2cb`; Malam `282b79 e98a35` dengan latar Manual `ddd9fe`; Kelopak `d95f81 b30f70 710c59 511447` dengan latar Manual `f7d3df`; Kopi `b2765b 854e3a 6a4129 572f29 382823`; Lumut `869300 305d00 0e3603`; Batu `9d988c`; Teduh `977db9 704aab 36317f 2b235a`. Palet tanpa latar Manual memakai Latar Otomatis.
- Senja memakai empat warna yang sejak awal tergambar di artboard (keputusan FaL, 5 Desember 2026); sebelas lainnya usulan agen Sesi 3. Setelah Sesi 3 digabung, sumber nilainya adalah daftar palet di kode; bila berbeda dari catatan ini, kode yang berlaku dan catatan ini diperbarui.
- Jumlah warna tiap palet 1 sampai 5. Kartu palet membagi strip warnanya rata menurut jumlah slot, jadi palet satu warna tampil sebagai satu bidang.
- Di artboard, memilih palet terkurasi ikut memasang latarnya: Otomatis, atau Manual dengan nilai tersimpan untuk Fajar, Malam, dan Kelopak. Begitu artboard membaca COL-01; PRD tidak menyebut apa yang terjadi pada latar Manual buatan pengguna saat palet terkurasi dipilih.
- Wallpaper di artboard Create memakai aturan warna engine: tingkat terang latar dikunci per varian (COL-05), warna varian gelap menjaga jarak terangnya ke latar (MODE-02), dan palet yang warnanya lebih sedikit daripada lapisan diisi gradasi OKLCH (ENG-11). Bentuk polanya tetap gambar tiruan, bukan keluaran engine.
- Palet contoh lama di artboard tidak dipakai lagi: di engine, tujuh dari dua belas ditandai terlalu mirip latar di varian terang.

## Pemberitahuan link

- Bila link membawa pola yang tidak dikenal atau versi engine lain (Lampiran B PRD), satu pesan peringatan tampil di atas preview, di dalam alur halaman: panggung menyusut dan preview tidak tertutup.
- Gayanya Notice peringatan: bidang `color-honey` bertepi 4 px, ikon peringatan, kalimat dari PRD, dan tombol Tutup di kanan. Tanpa judul, karena PRD tidak memberinya. Lihat catatan Notice.
- Bila kedua pemberitahuan berlaku, keduanya masuk satu pesan sebagai dua kalimat dengan satu tombol Tutup.
- Setelah Tutup, fokus pindah ke `<main>`, karena tombol yang sedang difokus menghilang.
- Pemberitahuan ini belum digambar di artboard Create; contohnya ada di pratinjau Notice.

## Tombol Unduh nonaktif

- Selama PNG melebihi batas browser (EXP-06), tombol Unduh memakai `aria-disabled="true"`, bukan atribut `disabled`, supaya tetap bisa difokus dan dibacakan; penangan kliknya tidak melakukan apa-apa.
- Tombol aktif lagi begitu format diganti ke SVG atau Kode SVG, atau ukuran diganti ke yang muat.
- Di mode warna paksa, label dan tepinya memakai `GrayText`.

## Pintasan keyboard

- R mengacak seed, hanya bila fokus tidak berada di isian teks (PAT-04). Slider dan slot warna bukan isian teks.
- Esc menutup menu navbar, lembar bawah, dan keterangan seed.
- Ctrl/Cmd+Z mengurungkan; Ctrl/Cmd+Shift+Z atau Ctrl+Y mengulangi (menunggu keputusan PRD, PAT-06).
- Di dalam kelompok pilihan, tombol panah, Home, dan End memindahkan fokus dan langsung memilih (pola radio); Tab berpindah antarkelompok.

## Hover, tekan, dan fokus

- Tiap keadaan mengubah properti yang berbeda supaya gabungannya tetap terbaca: hover mengubah warna, bayangan, atau garis bawah; tekan mengubah `translate`; fokus mengubah `outline`.
- Pergeseran saat tekan memakai properti `translate`, bukan `transform`, dan elemen yang bisa bergeser diberi `translate: 0px` sejak awal, supaya stacking context-nya tidak baru muncul saat ditekan.
- Aturan `:hover` ditaruh di dalam `@media (hover: hover)`.
- Pergeseran ditaruh di dalam `@media (prefers-reduced-motion: no-preference)`. Jangan mematikan semua transisi secara global; transisi warna dan bayangan tetap berjalan.
- Jangan menghapus focus ring. Focus ring 3 px `color-focus`, atau `color-on-field` di atas bidang warna.

## Mode warna paksa (forced colors)

- Di mode ini browser membuang `box-shadow` dan warna latar. Karena itu tepi pilihan, kartu, dan kartu ringkasan digambar dengan `border`, bukan `box-shadow` sisipan.
- Pilihan terpilih diberi tanda yang tidak bergantung warna latar: `@media (forced-colors: active) { [aria-pressed="true"] { outline: 3px solid Highlight; outline-offset: -3px; } }`.
- Tempat warna adalah isinya diberi `forced-color-adjust: none`: bingkai preview wallpaper, thumbnail pola, strip palet, dan slot warna. Tepinya memakai `CanvasText` di mode itu. Jangan memakainya di tempat lain hanya demi tampilan.
- Bayangan keras tombol pop boleh hilang di mode ini; tepinya tetap ada.

## Bidang warna dan pesan

- Bidang warna section (`color-blue`, `color-pink`, `color-honey`, `color-coral`) dan Notice tidak berubah warna di kedua tema. Beri keduanya `color-scheme: only light`, supaya kontrol bawaan browser di dalamnya (slider pembanding) ikut terang. Keduanya punya latar sendiri; jangan memberi `color-scheme` pada elemen tanpa latar.
- Tulis ulang `color` di elemen itu (`color-on-field`); jangan mengandalkan warna turunan dari halaman.
- Paragraf isi Home diwarnai lewat dua aturan, bukan per elemen: `main p { color: var(--color-text-body) }` dan `.on-field p { color: var(--color-on-field-body) }`. Aturan kedua lebih spesifik, sehingga paragraf di atas bidang warna dan di kartu How it works tetap gelap di tema gelap. Aturan untuk paragraf redup (kalimat kartu Features dan jawaban FAQ, `color-text-muted`) harus lebih spesifik dari `main p`.

## Pembungkusan teks

- Judul section, judul baris, dan pertanyaan FAQ memakai `text-wrap: balance`. Paragraf memakai `text-wrap: pretty`. Keduanya peningkatan saja; browser yang belum mendukung memakai pembungkusan biasa.
- Headline hero tidak memakai `balance`: hasilnya membuat baris terakhir paling panjang dan mendesak gambar di sebelahnya.
- Jangan memasang `text-wrap: balance` secara global.

## Label di dalam tombol pop

- Bungkus label dengan `<span>` dan beri `text-box: trim-both cap alphabetic`, supaya huruf besarnya tepat di tengah tombol dan sejajar dengan ikon. `text-box` tidak diwariskan, jadi harus dipasang pada span itu sendiri.
- Firefox belum mendukungnya; di sana label tampil dengan ruang baris biasa. Tidak perlu fallback.

## Tombol pop dan bayangan keras

- Bayangan ditulis sebagai `box-shadow` tanpa blur dari token `shadow-pop-s`, `shadow-pop`, dan `shadow-pop-l`. Jangan memakai `filter: drop-shadow`.
- Keadaan tekan memakai `translate: 6px 6px` dan `box-shadow: none`, supaya tata letak di sekitarnya tidak bergeser.
- Wadah tombol pop menyisakan padding kanan dan bawah minimal selebar bayangan, dan tidak memakai `overflow: hidden`.
- Bayangan dan tepi di atas bidang warna memakai `color-on-field`, bukan `color-border-strong`, supaya tetap hitam di tema gelap.

## Ornamen hero

- Tujuh SVG inline dan satu bingkai ponsel di dalam satu elemen `role="img"` dengan satu `aria-label`; tiap SVG `aria-hidden`.
- Kedalaman memakai `transform-style: preserve-3d` pada panggung; perspektif 1400 px pada pembungkusnya.
- Tiap bentuk memakai dua properti terpisah: `translate: 0 0 <kedalaman>` yang tetap, dan `rotate` yang berubah mengikuti kursor. Hanya `rotate` yang diberi transisi. Panggung tetap memakai `transform` karena butuh dua sumbu putar.
- Kemiringan mengikuti kursor lewat `pointermove` pada area gambar saja, bukan pada seluruh halaman. Penangannya berhenti lebih dulu bila `matchMedia('(prefers-reduced-motion: reduce)')` cocok; mematikan transisi di CSS saja tidak cukup.
- Di layar di bawah 640 px seluruh susunan diperkecil dengan `transform: scale()` pada pembungkusnya; jangan menggambar ulang susunan untuk ponsel.
- `color-paper` didefinisikan sebagai token dengan dua nilai (terang dan gelap), bukan warna tetap, supaya latar hero ikut berganti bersama wallpaper di mockup.
