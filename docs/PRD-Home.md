# PRD Home Page Falette

Dokumen kebutuhan produk untuk Home page Falette sebagaimana telah
terbuat pada prototipe "Falette Home — UI/UX dari Awal".
Versi: 14 Desember 2026, revisi terbaru hari yang sama (logo resmi, dropdown bahasa di Jelajahi, font tertanam). Pemilik produk: FaL.

Dokumen ini menggantikan bagian Home pada PRD Falette 4 Desember 2026.
Bagian Create, engine, ekspor, dan roadmap pola tetap mengikuti PRD
asli dan amandemennya, kecuali yang dinyatakan berubah di sini.
Keputusan Q1–Q23 berlaku; design system Falette adalah rujukan visualnya.

## 1. Ringkasan

Falette adalah generator wallpaper algoritmik minimalis yang gratis,
tanpa akun, dan sepenuhnya berjalan di browser. Home page adalah
halaman pertama sekaligus bukti produknya: pengunjung tidak membaca
klaim tentang generator, melainkan langsung memakainya di Studio,
melihat bukti terang/gelap di Pratinjau, menjelajahi variasi di
Jelajahi dan Galeri, lalu masuk ke Create untuk hasil akhir ukuran
perangkatnya.

Satu kalimat janji: wallpaper minimalis dari algoritma, dibuat di
browser, gratis, tanpa akun.

## 2. Tujuan dan bukan tujuan

Tujuan Home page:

- Pengunjung memahami produk dalam satu layar pertama dan bisa mencoba
  generator tanpa berpindah halaman.
- Pengunjung membuktikan sendiri tiga hal: pola bisa diubah, hasil
  terang dan gelap sama-sama layak jadi lock screen, dan unduhan
  benar-benar bekerja.
- Pengunjung yang siap membuat wallpaper ukuran perangkatnya diarahkan
  ke Create dengan desain yang sedang ia lihat ikut terbawa.
- Seluruh halaman tersedia dalam Bahasa Indonesia dan English, tema
  terang dan gelap, dan nyaman di ponsel mulai lebar 360 px.

Bukan tujuan Home page:

- Menggantikan Create. Ukuran custom, ekspor PNG, salin kode SVG, dan
  penyuntingan palet penuh adalah pekerjaan Create.
- Menjadi katalog belanja pola. Tidak ada pencarian, sortir, favorit,
  badge, harga, atau modal pratinjau besar di Galeri.
- Mengumpulkan data. Tanpa akun, cookie, dan pelacak pihak ketiga;
  analitik menunggu keputusan Q3.

## 3. Pengguna dan tugas utama

Pengguna utama adalah pemilik ponsel, tablet, atau komputer yang ingin
wallpaper minimalis yang pas untuk perangkatnya tanpa memasang aplikasi
dan tanpa membuat akun.

Tugas utama berurutan:

1. Melihat contoh hasil dan memahami produknya.
2. Mengubah pola, palet, dan mode terang/gelap di Studio.
3. Mengacak seed sampai menemukan variasi yang disukai.
4. Membandingkan terang dan gelap untuk lock screen.
5. Menjelajahi variasi lain dan memuatnya ke Studio.
6. Mengunduh SVG dari Studio, atau lanjut ke Create untuk PNG dan
   ukuran perangkat yang tepat.

## 4. Prinsip produk dan desain

- **Produk adalah material visualnya.** Pola generator adalah gambar
  utama setiap section; UI lebih pendiam daripada wallpaper.
- **Satu tugas per section.** Studio mencoba, Pratinjau membuktikan,
  Jelajahi memamerkan, Galeri memilih, Fitur menjelaskan, Cara Kerja
  menerangkan yang tidak terlihat, FAQ menjawab keraguan.
- **Jujur dan terukur.** Isi galeri adalah 100 variasi dari 4 pola MVP,
  ditulis "100 variasi" / "100 variations". Tidak ada fitur yang
  dijanjikan sebelum ada; fitur Create dirujuk ke Create.
- **Warna PRD tetap.** Krem, cyan, pink, ungu, koral, dan kuning adalah
  warna brand; satu warna dominan pendiam per section; tanpa gradien
  di UI.
- **Label mengikuti bahasa pembaca.** Menu, section, dan kontrol
  berbahasa Indonesia pada tampilan Indonesia dan English pada
  tampilan English. Nama produk Falette, Studio, dan Create tidak
  diterjemahkan.
- **Tema website terpisah dari mode wallpaper.** Mengganti tema halaman
  tidak mengubah mode Terang/Gelap/Bandingkan pada wallpaper, dan
  sebaliknya.

## 5. Identitas

- **Logo:** huruf F geometris dari balok persegi tegas ditambah satu
  kotak koral `#FF6B6B` terpisah di kanan bawah. F hitam di tema terang,
  putih di tema gelap, kotak koral tetap. Bentuk resmi SVG vektor dari
  geometri berkas sumber; tampil di navbar di samping wordmark
  "Falette", kecil di footer, dan sebagai favicon yang mengikuti tema
  browser.
- **Tipografi:** Unbounded untuk judul hero, logo, dan CTA penutup;
  Manrope untuk teks antarmuka; JetBrains Mono untuk detail teknis
  seperti seed dan label kecil. Ketiga font ditanam di dalam berkas
  halaman (subset woff2) dan di-self-host pada build SvelteKit; halaman
  tidak memuat font dari Google Fonts atau CDN lain, dan setiap
  deklarasi font mempunyai font cadangan yang benar, sehingga tampilan
  tidak berubah menjadi font bawaan bila jaringan atau webview gagal
  memuat sumber eksternal.
- **Warna brand:** krem `#FFF6DC`, cyan `#3ECFEA`, pink `#FF9CE0`,
  ungu `#5B2BE0`, koral `#FF6B6B`, kuning `#FFC94A`. Token semantik,
  tint per section, dan kontras terhitung mengikuti design system.
- **Bentuk:** kartu dan tombol membulat lembut di Home; bayangan UI
  lembut; bayangan keras offset hanya untuk frame display wallpaper.

## 6. Struktur halaman

Urutan section dari atas ke bawah:

1. Navbar
2. Hero
3. Studio
4. Pratinjau
5. Jelajahi
6. Galeri
7. Fitur
8. Cara Kerja
9. FAQ
10. CTA penutup
11. Footer

Tidak ada section Patterns terpisah; pola ditemukan lewat Galeri.
Tidak ada pemisah gelombang, marquee, atau progress bar baca.

## 7. Kebutuhan per bagian

### NAV — Navbar

- **NAV-01** Navbar melayang berbentuk pill, berisi logo F + wordmark
  Falette yang menuju Beranda, tautan Studio, Galeri, Fitur, FAQ,
  dropdown Jelajahi, tombol tema, dan tombol aksen Mulai Create.
- **NAV-02** Dropdown Jelajahi berisi Beranda, Pratinjau, Pola, Cara
  Kerja, dan bagian Bahasa dengan dropdown Indonesia/English.
- **NAV-03** Dropdown bahasa benar-benar mengganti seluruh teks halaman,
  menandai bahasa aktif dengan centang dan latar, dan dropdown tetap
  terbuka setelah memilih agar bahasa bisa diganti balik dari tempat
  yang sama.
- **NAV-04** Tombol tema mengganti tema website terang/gelap. Halaman
  mengikuti tema sistem sejak sebelum digambar, mengikuti perubahan
  tema sistem sampai pengguna memilih manual, dan tombol tema tetap
  berfungsi walau skrip utama halaman gagal.
- **NAV-05** Scroll-spy menandai section aktif dengan `aria-current`.
- **NAV-06** Di ponsel navbar menjadi menu burger; CTA Mulai Create
  tetap tampil ringkas; dropdown Jelajahi dan dropdown bahasa dapat
  dicapai dari menu burger.
- **NAV-07** Seluruh navbar dapat dipakai keyboard: fokus terlihat,
  panah/Home/End/Escape pada dropdown, `aria-expanded` benar.
- **NAV-08** Target sentuh minimal 44 px.

### HERO — Hero

- **HERO-01** Hero ringkas: judul Unbounded dengan chip pola live di
  dalam judul, satu kalimat janji, satu CTA utama Mulai Create, dan
  tautan teks ke Studio.
- **HERO-02** Chip pola pada judul menampilkan pola generator sungguhan
  dan berubah mengikuti desain yang sedang aktif.
- **HERO-03** Tanpa deretan statistik. Fakta yang mengubah keputusan —
  gratis, tanpa akun, sepenuhnya di browser, 100 variasi di galeri —
  tampil sebagai satu baris ringkas di dekat buktinya.
- **HERO-04** Parallax hanya dekorasi ringan di hero dan mati pada
  `prefers-reduced-motion` serta layar ponsel kecil.

### STD — Studio

Studio adalah demo generator yang benar-benar bekerja, bukan gambar
mockup.

- **STD-01** Pengunjung dapat memilih pola dari 4 pola MVP: Arcs,
  Hills, Waves, Gradient.
- **STD-02** Pengunjung dapat memilih palet dari palet kurasi dan
  melihat slot warnanya.
- **STD-03** Mode wallpaper Terang, Gelap, dan Bandingkan tersedia
  sebagai segmen; istilahnya selalu persis tiga kata itu
  (Light/Dark/Compare pada tampilan English).
- **STD-04** Acak mengganti seed saja; pola, parameter, dan palet tetap
  (Q15). Seed tampil dan dapat disalin.
- **STD-05** Hasil tampil sebagai lock screen dengan jam live mengikuti
  waktu pengunjung dan format bahasa aktif; overlay jam hanya
  pratinjau dan tidak ikut terunduh.
- **STD-06** Unduh SVG mengunduh desain yang sedang tampil dengan nama
  berkas mengikuti EXP-05:
  `falette-{pola}-{mode}-{lebar}x{tinggi}-{seed}.svg`.
- **STD-07** Tautan ke Create membawa desain yang sedang tampil — pola,
  seed, palet, latar, parameter — lewat hash. Ukuran perangkat dan mode
  tampilan tidak dibawa (Q17).
- **STD-08** Kontrol lanjutan tersedia tanpa mengganggu kontrol utama:
  pilihan perangkat, lapisan mengikuti skema parameter pola, dan zoom.
  Tidak ada slider yang tidak mengubah hasil; pola tanpa parameter
  lapisan tidak menampilkan kontrol Lapisan (Q16).
- **STD-09** Tilt halus hanya pada pointer presisi di desktop; mati
  pada sentuh dan `prefers-reduced-motion` (Q20).
- **STD-10** Salin kode SVG dan ekspor PNG bukan fitur Studio Home;
  keduanya dirujuk ke Create dengan jujur.

### PRV — Pratinjau

- **PRV-01** Satu desain yang sama ditampilkan terang dan gelap dengan
  slider pembanding yang dapat digeser pengunjung, berlabel
  TERANG/GELAP (LIGHT/DARK).
- **PRV-02** Slider adalah satu-satunya gerak section ini; tidak ada
  parallax Pratinjau (Q20).
- **PRV-03** Gerak otomatis slider berhenti setelah interaksi pertama,
  saat section di luar layar, saat tab tidak aktif, dan pada
  `prefers-reduced-motion`; durasinya mengikuti token motion.

### JEL — Jelajahi

- **JEL-01** Jelajahi menampilkan deretan 12 kartu variasi pilihan dari
  keluarga pola yang berbeda-beda, di bawah Pratinjau.
- **JEL-02** Di desktop section ter-pin dan scroll vertikal
  menggerakkan deretan menyamping dengan bar progres; judul section
  menjelaskan geraknya.
- **JEL-03** Di ponsel deretan digeser jari secara native dengan teks
  versi ponsel dan bar progres yang mengikuti posisi geseran.
- **JEL-04** Seret menyamping, roda horizontal/Shift+roda, tombol
  panah, dan keyboard juga menggerakkan deretan di kedua mode.
- **JEL-05** Bila sticky terbukti tidak menempel di browser atau
  webview yang membuka halaman, pin dilepas otomatis dan deretan
  beralih ke geser-native; section tidak boleh menjadi ruang kosong
  atau deretan yang tidak bisa digerakkan. `overflow-x:hidden` pada
  body dilarang; pakai `overflow-x:clip`.
- **JEL-06** Klik kartu memuat variasi itu ke Studio.

### GAL — Galeri

- **GAL-01** Galeri tenang: grid kartu variasi dengan filter chip
  keluarga pola dan chip Terang/Gelap saja.
- **GAL-02** Label jujur menyebut isinya variasi, misalnya "100 variasi,
  tanpa ribut" dan "Menampilkan 24 dari 100 variasi", dengan tombol
  Muat lagi untuk sisanya.
- **GAL-03** Kartu menampilkan gambar pola, nama pola dan palet, serta
  mode. Tanpa tombol teks berulang di tiap kartu; label tetap bersih.
- **GAL-04** Klik kartu memuat variasi ke Studio. Tanpa pencarian,
  sortir, favorit, badge, seed di kartu, atau modal pratinjau besar.

### FIT — Fitur

- **FIT-01** Fitur berhierarki, bukan enam kartu setara: dua fitur utama
  dibuktikan dengan visual generator kecil, sisanya daftar ringkas.
- **FIT-02** Copy Fitur tidak wajib mengikuti PRD asli, tetapi wajib
  jujur: tidak menjanjikan fitur yang sudah dihapus dari Galeri,
  Undo yang tidak ada, atau menyalin SVG di Home.

### CRK — Cara Kerja

- **CRK-01** Cara Kerja menerangkan yang tidak terlihat di demo: seed
  yang deterministik, ukuran perangkat, dan beda PNG dengan SVG.
- **CRK-02** Tanpa gambar pola dan tanpa pinned scroll.
- **CRK-03** Contoh seed memakai seed numerik engine, misalnya `42137`,
  dengan bukti dua gambar identik dari seed yang sama.

### FAQ — Pertanyaan umum

- **FAQ-01** Enam pertanyaan produk, termasuk menyimpan ke Foto di
  iPhone dan memasang wallpaper di Android (Q22).
- **FAQ-02** Jawaban boleh ringkas, faktanya tidak boleh hilang; PNG dan
  ukuran custom dirujuk ke Create.

### CTA — CTA penutup dan footer

- **CTA-01** CTA penutup memakai pola Falette sendiri sebagai latar,
  bukan gradien, dengan satu tindakan: Mulai Create.
- **CTA-02** Footer satu baris kecil berisi ©, tahun saat build, nama
  Falette, kredit pembuat, logo kecil, dan tautan Lisensi MIT, dengan
  kontras minimal 4,5:1 dan tanpa menu tambahan (Q4, Q19).

## 8. Bahasa dan istilah

| Indonesia                     | English                            | Catatan                                |
| ----------------------------- | ---------------------------------- | -------------------------------------- |
| Beranda                       | Home                               | Label navigasi                         |
| Studio                        | Studio                             | Nama fitur, tidak diterjemahkan        |
| Pratinjau                     | Preview                            |                                        |
| Jelajahi                      | Explore                            | Dropdown navbar dan section horizontal |
| Galeri                        | Gallery                            | Satu-satunya katalog                   |
| Fitur                         | Features                           |                                        |
| Cara Kerja                    | How it works                       |                                        |
| Terang / Gelap / Bandingkan   | Light / Dark / Compare             | Mode wallpaper                         |
| Acak, Unduh, Salin, Muat lagi | Shuffle, Download, Copy, Load more | Kata kerja                             |
| 100 variasi                   | 100 variations                     | Bukan 100 pola / 100 patterns          |
| Falette, Create, FAQ          | Falette, Create, FAQ               | Nama produk dan fitur                  |

Bahasa aktif mengganti seluruh teks antarmuka termasuk label kartu,
filter, jam lock screen, dan toast. Klaim di kedua bahasa sama
jujurnya.

## 9. Responsif dan aksesibilitas

- **RSP-01** Lebar minimum 360 px tanpa scroll horizontal halaman
  (Q23); diuji pada 360, 390, 768, dan 1280 px, kedua tema, kedua
  bahasa.
- **RSP-02** Urutan ponsel adalah pengalaman utama: hasil dulu, ganti
  satu hal, unduh atau Create tercapai cepat.
- **RSP-03** Target sentuh minimal 44 px; kontrol utama minimal 48 px.
- **AKS-01** HTML semantik, fokus terlihat dengan outline berkontras
  minimal 3:1, dan makna tidak pernah disampaikan hanya lewat warna.
- **AKS-02** Teks berkontras minimal 4,5:1 di kedua tema; batas
  komponen dan fokus minimal 3:1, termasuk `--color-border-strong` di
  tema gelap.
- **AKS-03** Semua interaksi dapat dipakai keyboard, termasuk dropdown,
  segmen mode, slider Pratinjau, dan deretan Jelajahi.
- **AKS-04** `prefers-reduced-motion` mematikan parallax, tilt, dan
  gerak otomatis slider.

## 10. Teknis

- **TEK-01** Stack SvelteKit 3, Svelte 5, TypeScript 6 strict, Vite 8,
  adapter-static; semua halaman di-prerender, tanpa server, database,
  atau API (Q2). Hosting statis di falette.vercel.app (Q7).
- **TEK-02** Engine repo adalah satu-satunya engine; generator dan
  palet prototipe hanya rujukan visual. Pola deterministik dari seed.
- **TEK-03** Font di-self-host dan tertanam pada berkas tunggal
  prototipe; tanpa permintaan font eksternal. CSP tidak dilonggarkan
  demi rujukan visual. Tanpa inline style yang melanggar CSP.
- **TEK-04** Token design system adalah satu-satunya sumber nilai
  visual; tidak ada hex/rgb mentah di komponen.
- **TEK-05** Tanpa akun, cookie, dan pelacak pihak ketiga (Q3).
- **TEK-06** Lisensi kode MIT; wallpaper buatan pengguna CC0 (Q4).

## 11. Kriteria selesai Home

Home dianggap selesai bila semuanya terbukti, bukan hanya tertulis:

- Navbar, hero, Studio, Pratinjau, Jelajahi, Galeri, Fitur, Cara Kerja,
  FAQ, CTA, dan footer tampil sesuai dokumen ini di desktop dan
  ponsel.
- Studio benar-benar bekerja: ganti pola dan palet, Terang/Gelap/
  Bandingkan, Acak seed, Unduh SVG dengan nama EXP-05, dan tautan
  Create membawa desain.
- Dropdown bahasa di dropdown Jelajahi mengganti seluruh teks ke English
  dan kembali ke Indonesia.
- Tombol tema bekerja di kedua arah dan halaman mengikuti tema sistem
  sejak awal.
- Horizontal scroll Jelajahi bekerja di desktop dan ponsel, termasuk
  pengaman geser-native bila sticky gagal.
- Tidak ada klaim "100 pola", janji Undo, atau janji salin SVG di Home,
  dalam bahasa mana pun.
- Check, lint, tes unit, build, e2e Playwright, dan axe hijau; tanpa
  pelanggaran CSP.
- Diuji pada 360/390/768/1280 px, kedua tema, kedua bahasa, dan
  dibuktikan di ponsel sungguhan.

## 12. Di luar lingkup dan keputusan terbuka

- Create menunggu prototipe dan rencana Create yang ditulis ulang;
  pertanyaan Create pada Q21 belum dijawab dan tidak menghalangi Home.
- Analitik (Q3), efek lapisan grain/scanlines/light leaks (Q6), pola
  Piksel dan Glyph (Q10), dan dithering PNG gradien (Q11) tetap terbuka
  dengan usulan sementara masing-masing.
- Salin kode SVG, ekspor PNG, ukuran custom, dan penyuntingan palet
  penuh adalah lingkup Create, bukan Home.

## 13. Catatan revisi

- **14 Desember 2026 (terbaru)** — Logo F geometris + kotak koral resmi;
  pilihan bahasa di dalam dropdown Jelajahi berbentuk dropdown
  Indonesia/English yang mengganti seluruh teks halaman; ketiga font
  (Unbounded, Manrope, JetBrains Mono) ditanam di berkas halaman
  menggantikan pemuatan Google Fonts yang gagal di webview/ekspor.
- **14 Desember 2026** — PRD Home ditulis ulang mengikuti Home yang
  telah terbuat: Studio demo yang bekerja, Pratinjau slider, Jelajahi
  horizontal dengan pengaman geser-native, Galeri 100 variasi, Fitur
  berhierarki, enam FAQ, tema mengikuti sistem.
