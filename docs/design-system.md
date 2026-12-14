# Design System Falette

Dokumen resmi sistem desain Falette. Sumber kebenaran nilai visual adalah
token di `src/app.css`; dokumen ini menjelaskan arti, aturan pakai, dan
batasnya. Bila dokumen dan kode berbeda, perbaiki salah satunya di perubahan
yang sama — jangan biarkan keduanya berpisah.

Berlaku untuk Home yang sudah dikonversi ke SvelteKit dan menjadi acuan
konversi Create (bab [Varian tool Create](#varian-tool-create)). Ini bukan
redesign: arah visual berasal dari PRD, iterasi bersama pemilik produk, dan
kritik desain P0–P2 yang sudah diterapkan.

Catatan katalog gaya: pemilihan gaya katalog dilewati — ini situs yang sudah
ada dengan arah visual yang sudah disepakati pemiliknya, bukan arah baru.

## Prinsip

1. **Produk adalah materi visual.** Pola algoritmik dari generator mengisi
   chip judul, Studio, Pratinjau, Jelajahi, Galeri, dan CTA. Visual bukan dekorasi
   tempelan; ia membuktikan produk. Jangan mengganti pola dengan ilustrasi
   stok atau gradien generik.
2. **UI pendiam, wallpaper ramai.** Satu warna dominan pendiam per section,
   warna brand lain hanya aksen kecil. Wallpaper adalah satu-satunya
   permukaan yang kompleks. Tanpa gradien di UI.
3. **Satu tugas per section.** Studio untuk mencoba, Pratinjau bukti
   terang/gelap, Jelajahi memamerkan variasi pilihan, Galeri katalog,
   Fitur hierarki, Cara Kerja hal yang tidak terlihat di demo, FAQ
   menjawab keraguan. Section yang mengulang tugas section lain digabung
   atau dihapus.
4. **Demo kurasi, bukan Create penuh.** Studio Home menampilkan pola, palet,
   mode, Acak, dan Unduh sebagai tindakan utama. Kontrol lanjutan
   disembunyikan di balik disclosure atau diserahkan ke Create.
5. **Bahasa mengikuti pembaca.** Home tersedia dalam Bahasa Indonesia dan
   English; label navigasi dan penjelasan mengikuti bahasa aktif, dipilih
   lewat dropdown bahasa di dalam dropdown Jelajahi. Nama produk Falette,
   Studio, dan Create tidak diterjemahkan (lihat kamus istilah).
6. **Jujur dan terukur.** Copy menyebut angka, tindakan, atau hasil yang
   dapat dicoba. Kontras dihitung, bukan ditebak. Keadaan yang belum
   terverifikasi disebut belum terverifikasi.

## Token warna

Semua token didefinisikan di `src/app.css`. Komponen tidak boleh memakai
hex/rgb mentah. Satu-satunya pengecualian adalah warna palet wallpaper di
generator — itu data produk, bukan token UI.

### Warna brand PRD

Warna ini milik Falette dan tidak diganti palet lain. Masalah yang dijaga
bukan paletnya, melainkan seberapa sering semuanya tampil bersamaan.

| Token            | Nilai     | Kegunaan                                   |
| ---------------- | --------- | ------------------------------------------ |
| `--brand-cream`  | `#fff6dc` | Bidang CTA penutup, dasar hangat           |
| `--brand-cyan`   | `#3ecfea` | Aksen, tint Pratinjau, info tema gelap     |
| `--brand-pink`   | `#ff9ce0` | Aksen, tint Fitur, teks aksen tema gelap   |
| `--brand-purple` | `#5b2be0` | Primer: tombol utama, keadaan aktif        |
| `--brand-coral`  | `#ff6b6b` | Aksen kecil dekoratif (mis. titik logo)    |
| `--brand-yellow` | `#ffc94a` | Tint Galeri, peringatan tema gelap         |
| `--brand-ink`    | `#1b1430` | Teks terang, border kuat, bayangan display |

### Warna semantik

| Token                   | Terang           | Gelap            | Kegunaan                         |
| ----------------------- | ---------------- | ---------------- | -------------------------------- |
| `--color-bg`            | `#fffaf0`        | `#120e22`        | Latar halaman                    |
| `--color-surface`       | `#ffffff`        | `#1c1733`        | Kartu, panel, navbar             |
| `--color-surface-muted` | `#fff3d9`        | `#251e42`        | Hover, mock, permukaan sekunder  |
| `--color-text`          | `#1b1430`        | `#f6f0ff`        | Teks utama                       |
| `--color-text-muted`    | `#554d73`        | `#c3bce0`        | Teks pendukung                   |
| `--color-border`        | `#e7ddc8`        | `#38305c`        | Border dekoratif kartu/kontrol   |
| `--color-border-strong` | `--brand-ink`    | `--brand-ink`    | Border display wallpaper, tombol |
| `--color-primary`       | `--brand-purple` | `--brand-purple` | Tombol primer, chip/segmen aktif |
| `--color-on-primary`    | `#ffffff`        | `#ffffff`        | Teks di atas primer              |
| `--color-accent`        | `--brand-cyan`   | `--brand-cyan`   | Aksen non-teks                   |
| `--color-accent-text`   | `--brand-purple` | `--brand-pink`   | Eyebrow, tautan teks aksen       |
| `--color-focus`         | `--brand-purple` | `--brand-pink`   | Outline `:focus-visible`         |
| `--color-success`       | `#146c3a`        | `#6fdc9c`        | Status berhasil (teks)           |
| `--color-warning`       | `#8a5a00`        | `--brand-yellow` | Status peringatan (teks)         |
| `--color-danger`        | `#b4232a`        | `#ff9d9d`        | Status bahaya/gagal (teks)       |
| `--color-info`          | `--brand-purple` | `--brand-cyan`   | Status informasi (teks)          |

### Tint per section dan permukaan wallpaper

| Token                             | Nilai                           | Kegunaan                          |
| --------------------------------- | ------------------------------- | --------------------------------- |
| `--color-tint-pratinjau`          | cyan 9% di atas `--color-bg`    | Latar section Pratinjau           |
| `--color-tint-galeri`             | yellow 10% di atas `--color-bg` | Latar section Galeri              |
| `--color-tint-fitur`              | pink 10% di atas `--color-bg`   | Latar section Fitur               |
| `--color-canvas`                  | `#ffffff`                       | Latar frame wallpaper, kedua tema |
| `--color-text-on-light-wallpaper` | `--brand-ink`                   | Jam/label di wallpaper terang     |
| `--color-text-on-dark-wallpaper`  | `#ffffff`                       | Jam/label di wallpaper gelap      |
| `--color-tag-light-bg`            | putih 90%                       | Tag "TERANG" di Pratinjau         |
| `--color-tag-dark-bg`             | `#120e22` 85%                   | Tag "GELAP" di Pratinjau          |

Tint memakai `color-mix` terhadap `--color-bg`, jadi tema gelap mendapat
tint gelapnya sendiri tanpa token tambahan.

## Kontras terhitung

Rasio dihitung dengan rumus luminansi relatif WCAG dari nilai token di atas
(tint dihitung dari hasil campuran sRGB-nya). Ambang: teks normal ≥ 4,5:1,
teks besar dan indikator fokus ≥ 3:1.

| Pasangan                                        |      Terang |       Gelap | Putusan      |
| ----------------------------------------------- | ----------: | ----------: | ------------ |
| `--color-text` di `--color-bg`                  |       16,97 |       16,94 | Lolos        |
| `--color-text` di `--color-surface`             |       17,66 |       15,43 | Lolos        |
| `--color-text` di `--color-surface-muted`       |       16,04 |       14,02 | Lolos        |
| `--color-text-muted` di `--color-bg`            |        7,49 |       10,43 | Lolos        |
| `--color-text-muted` di `--color-surface`       |        7,79 |        9,50 | Lolos        |
| `--color-text-muted` di `--color-surface-muted` |        7,08 |        8,63 | Lolos        |
| `--color-accent-text` di `--color-bg`           |        7,04 |        9,97 | Lolos        |
| `--color-accent-text` di `--color-surface`      |        7,33 |        9,09 | Lolos        |
| `--color-on-primary` di `--color-primary`       |        7,33 |        7,33 | Lolos        |
| `--color-focus` di `--color-bg`                 |        7,04 |        9,97 | Lolos (≥3:1) |
| `--color-success` di `--color-surface`          |        6,49 |       10,16 | Lolos        |
| `--color-warning` di `--color-surface`          |        5,93 |       11,24 | Lolos        |
| `--color-danger` di `--color-surface`           |        6,53 |        8,66 | Lolos        |
| `--color-info` di `--color-surface`             |        7,33 |        9,28 | Lolos        |
| Teks di tint Pratinjau/Galeri/Fitur             | 16,03–16,29 | 14,01–14,71 | Lolos        |
| Teks muted di tint                              |   7,07–7,19 |   8,62–9,06 | Lolos        |
| Eyebrow aksen di tint                           |   6,65–6,76 |   8,25–8,66 | Lolos        |

Pasangan terlemah yang masih dipakai untuk teks adalah eyebrow di tint
terang, 6,65:1 — masih jauh di atas 4,5:1.

Yang **sengaja hanya dekorasi, bukan teks**, dan karena itu tidak memenuhi
ambang teks:

- `--color-border` di latar: 1,30:1 (terang) dan 1,43:1 (gelap). Border ini
  memisahkan kartu secara halus; makna tidak pernah disampaikan hanya lewat
  border — keadaan aktif memakai isian primer plus teks, dan fokus memakai
  `--color-focus`.
- `--brand-coral` sebagai titik logo: 2,78:1 di permukaan terang. Dekorasi
  merek, bukan teks dan bukan satu-satunya penanda apa pun.
- Cyan, pink, kuning, dan koral brand tidak pernah menjadi warna teks di
  tema terang. Di tema gelap pink dan cyan lolos sebagai teks aksen/info
  (lihat tabel) dan hanya di sana mereka dipakai begitu.

Catatan perubahan: outline fokus sebelumnya cyan di kedua tema — di tema
terang hanya 1,78:1. Sekarang `--color-focus` ungu di terang dan pink di
gelap, keduanya ≥ 7:1 terhadap latar.

## Tipografi

Tiga keluarga, masing-masing satu peran. Jangan menambah keluarga keempat
tanpa mengubah dokumen ini.

| Token            | Keluarga       | Peran                                                       |
| ---------------- | -------------- | ----------------------------------------------------------- |
| `--font-display` | Unbounded      | Hanya judul hero, logo, judul CTA penutup                   |
| `--font-body`    | Manrope        | Heading section (800, rapat), body, tombol, jam lock screen |
| `--font-mono`    | JetBrains Mono | Hanya label teknis: eyebrow, seed, mock teknis, tag         |

Ketiga font ditanam di dalam berkas halaman prototipe sebagai subset
woff2 dan di-self-host pada build SvelteKit. Halaman tidak memuat font
dari Google Fonts atau CDN lain, dan setiap deklarasi font mempunyai
font cadangan yang benar, sehingga tampilan tidak berubah menjadi font
bawaan bila jaringan atau webview gagal memuat sumber eksternal.

Unbounded **tidak** dipakai untuk heading section, kartu, atau label —
terlalu sering memakainya membuat semua heading terasa seperti poster.
Label mono tidak muncul hanya untuk membuktikan produknya algoritmik.

| Token                | Nilai                          | Kegunaan                                  |
| -------------------- | ------------------------------ | ----------------------------------------- |
| `--text-display`     | `clamp(2rem, 5.6vw, 3.6rem)`   | Judul hero (Unbounded 900)                |
| `--text-h2`          | `clamp(1.7rem, 3.4vw, 2.4rem)` | Heading section (Manrope 800)             |
| `--text-h3`          | `1.2rem`                       | Judul kartu/blok                          |
| `--text-lead`        | `1.08rem`                      | Paragraf pembuka hero                     |
| `--text-base`        | `1rem`                         | Body                                      |
| `--text-sm`          | `0.875rem`                     | Label kecil, meta                         |
| `--text-eyebrow`     | `0.78rem`                      | Eyebrow mono, huruf besar, tracking lebar |
| `--leading-display`  | `1.12`                         | Judul display                             |
| `--leading-heading`  | `1.15`                         | Heading section                           |
| `--leading-body`     | `1.6`                          | Body                                      |
| `--tracking-heading` | `-0.02em`                      | Heading Manrope                           |
| `--tracking-eyebrow` | `0.14em`                       | Eyebrow                                   |

Baris teks pendukung dijaga sekitar 52ch (`max-width` pada paragraf sub),
tidak melebar mengikuti kontainer.

## Spacing, radius, shadow, motion

**Spacing** skala 4px: `--space-1` (0,25rem) sampai `--space-16` (4rem)
dengan langkah 1, 2, 3, 4, 5, 6, 8, 10, 12, 16. Kontainer `--container`
1180px; padding section `--section-pad: clamp(3rem, 7vw, 5.5rem)`. Jarak
layout di komponen memakai langkah skala ini atau `clamp` fluida untuk
jarak besar; jangan mengarang nilai di luar skala untuk jarak kecil.

**Radius** Home membulat lembut, tool Create lebih tegas:

| Token                 | Nilai | Kegunaan                                 |
| --------------------- | ----- | ---------------------------------------- |
| `--radius-xs`         | 6px   | Swatch kecil, outline fokus              |
| `--radius-sm`         | 8px   | Chip mock, thumbnail kecil               |
| `--radius-md`         | 12px  | Input, swatch palet                      |
| `--radius-card-sm`    | 14px  | Kartu mini, tombol pola, mock            |
| `--radius-lg`         | 16px  | Kartu galeri, menu dropdown, FAQ         |
| `--radius-xl`         | 22px  | Kartu bukti Fitur, artikel Cara Kerja    |
| `--radius-2xl`        | 24px  | Panel Studio, frame Pratinjau, panel CTA |
| `--radius-3xl`        | 28px  | Panggung Studio                          |
| `--radius-display`    | 32px  | Kartu CTA penutup                        |
| `--radius-device`     | 34px  | Frame perangkat ponsel di Studio         |
| `--radius-pill`       | 999px | Tombol, chip, segmen, navbar             |
| `--radius-tool-zone`  | 14px  | Zona canvas Create                       |
| `--radius-tool-panel` | 16px  | Panel Create                             |
| `--radius-tool-frame` | 10px  | Frame wallpaper Create                   |

**Shadow** dua bahasa yang tidak dicampur:

| Token                         | Nilai                                    | Kegunaan                            |
| ----------------------------- | ---------------------------------------- | ----------------------------------- |
| `--shadow-ui`                 | `0 18px 44px` ink 12% (gelap: hitam 45%) | Navbar, panel, kartu UI             |
| `--shadow-display`            | `10px 10px 0` ink 90%                    | Hanya display wallpaper/CTA berpola |
| `--shadow-selected`           | `0 0 0 2px` primer                       | Cincin terpilih pola/palet          |
| `--shadow-text-on-wallpaper`  | `0 2px 14px` hitam 55%                   | Jam di wallpaper gelap              |
| `--shadow-label-on-wallpaper` | `0 1px 6px` hitam 60%                    | Label slider di atas wallpaper      |

Bayangan keras mengimbangi adalah milik display wallpaper. Jangan
memakainya pada kartu UI biasa, dan jangan memakai bayangan lembut pada
frame wallpaper.

**Motion** satu keluarga easing yang tenang:

| Token                      | Nilai  | Kegunaan                           |
| -------------------------- | ------ | ---------------------------------- |
| `--motion-duration-micro`  | 150ms  | Hover tombol/kartu, transisi kecil |
| `--motion-duration-reveal` | 600ms  | Reveal saat scroll                 |
| `--motion-ease-standard`   | `ease` | Semua transisi                     |
| `--motion-distance-reveal` | 22px   | Jarak geser reveal                 |

Aturan: reveal **gagal-terbuka** — konten terlihat secara bawaan, JS hanya
menambah animasi masuk, dan pengaman menampilkan apa pun yang terlewat
observer. `prefers-reduced-motion: reduce` mematikan scroll halus dan
memangkas semua animasi/transisi non-esensial. Komponen tidak mengarang
durasi atau easing sendiri.

**Target sentuh dan border:** `--touch-min` 44px untuk semua kontrol,
`--control-height` 48px untuk tombol utama dan input; `--border-width` 2px,
`--border-width-strong` 3px untuk frame display. Fokus keyboard selalu
terlihat lewat `:focus-visible`. Tanpa overflow horizontal halaman mulai lebar 360px.

## Background system

Resep latar lahir dari produk sendiri: pola generator adalah motifnya.
Teknik paling ringan yang dipakai adalah CSS dan SVG generator; tidak ada
gambar latar, canvas, atau shader untuk latar section.

- **Resep utama (hero + Studio):** latar `--color-bg` polos, pola hidup di
  chip judul dan panggung Studio. Alasan: demo adalah bintang; latar tidak
  ikut bersaing.
- **Resep pendukung (section bertint):** satu tint pendiam 9–10% dari satu
  warna brand. Alasan: memberi ritme antar-section tanpa membuat UI ikut
  berteriak bersama wallpaper.
- **Gema penutup (CTA):** pola Hills dari generator sebagai bidang visual
  dengan panel permukaan di atasnya. Alasan: menutup produk wallpaper
  dengan wallpaper, bukan gradien SaaS.
- **Dilarang:** gradien di UI (termasuk teks gradien dan CTA gradien),
  dekorasi yang sama di semua section, pola di belakang paragraf panjang,
  bidang warna brand jenuh sebagai latar teks, parallax dekoratif di luar
  momen yang direncanakan, dan latar yang bergerak tanpa menghormati
  `prefers-reduced-motion`.

### Home page background plan

Intensitas 0 = polos, 1 = tint pendiam, 2 = tint + pola sebagai bukti,
3 = pola menjadi bidang. Tidak ada dua section intensitas 3 berurutan.

| Section     | Resep                                     | Intensitas | Warna dominan           |
| ----------- | ----------------------------------------- | ---------: | ----------------------- |
| Hero        | `--color-bg` + chip pola live di judul    |          1 | — (pola di chip)        |
| Studio      | `--color-bg` + panggung `--color-surface` |          1 | — (wallpaper di device) |
| Pratinjau   | `--color-tint-pratinjau` + frame pola     |          2 | Cyan                    |
| Jelajahi    | `--color-bg` polos + deretan kartu pola   |          2 | Pola pada kartu         |
| Galeri      | `--color-tint-galeri` + kartu pola        |          1 | Kuning/krem             |
| Fitur       | `--color-tint-fitur` + bukti visual kecil |          1 | Pink                    |
| Cara Kerja  | `--color-bg` polos, mock teknis           |          0 | —                       |
| FAQ         | `--color-bg` polos                        |          0 | —                       |
| CTA penutup | Pola Hills + panel `--color-surface`      |          3 | Pola itu sendiri        |

Kontras teks di atas tint dihitung pada hasil campuran tint-nya (lihat
tabel kontras), bukan rata-rata yang ditebak.

## Komponen

Inventaris komponen yang ada di `src/lib/components/`. Komponen baru masuk
daftar ini pada perubahan yang sama dengan pembuatannya.

| Komponen       | Tugas tunggal                 | Catatan                                                                                                                                                                                                                                                                |
| -------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Navbar`       | Navigasi ringkas + tema + CTA | Logo F + wordmark; Studio, Galeri, Fitur, FAQ + dropdown "Jelajahi" (Beranda, Pratinjau, Pola, Cara Kerja, dan dropdown bahasa Indonesia/English di dalamnya); scroll-spy `aria-current`; CTA tetap tampil ringkas di ponsel; burger keyboard-friendly `aria-expanded` |
| `Hero`         | Janji produk, melayani Studio | Judul Unbounded + chip pola live, satu CTA utama, tautan teks ke Studio; tanpa statistik, tanpa dekorasi parallax                                                                                                                                                      |
| `Studio`       | Demo kurasi yang bekerja      | Pola, palet, Terang/Gelap/Bandingkan, Acak, Unduh SVG; sisanya di disclosure "Kontrol lanjutan"; jam lock screen live mengikuti format bahasa aktif                                                                                                                    |
| `Pratinjau`    | Bukti terang/gelap            | Slider perbandingan satu desain, tag TERANG/GELAP                                                                                                                                                                                                                      |
| `Jelajahi`     | Memamerkan variasi pilihan    | Deretan 12 kartu horizontal di bawah Pratinjau; desktop ter-pin digerakkan scroll vertikal, ponsel geser jari native, pengaman geser-native bila sticky gagal; klik kartu memuat ke Studio                                                                             |
| `Gallery`      | Katalog tenang                | Chip keluarga + chip Terang/Gelap, label jujur "Menampilkan 24 dari 100 variasi", Muat lagi, klik kartu memuat ke Studio; tanpa search/sort/favorit/badge/modal                                                                                                        |
| `Fitur`        | Hierarki fitur                | Dua fitur utama dibuktikan visual generator, sisanya daftar ringkas                                                                                                                                                                                                    |
| `HowItWorks`   | Yang tidak terlihat di demo   | Seed, ukuran perangkat, beda PNG/SVG; tanpa pinned scroll                                                                                                                                                                                                              |
| `Faq`          | Menjawab keraguan             | 6 pertanyaan produk termasuk menyimpan di iPhone dan memasang di Android; PNG/ukuran custom dirujuk ke Create                                                                                                                                                          |
| `ClosingCta`   | Satu tindakan penutup         | Pola Hills + panel + "Create — gratis", lalu footer                                                                                                                                                                                                                    |
| `WallpaperSvg` | Render SVG generator          | Satu-satunya jalan menampilkan pola; warna palet adalah data produk                                                                                                                                                                                                    |

### Pola UI berulang

Didefinisikan sekali di `src/app.css` (`.btn`, `.chip`, `.eyebrow`,
`.wrap`, `.reveal`, tint) atau sebagai pola komponen yang konsisten:

- **Tombol primer** (`.btn.btn-primary`): isian `--color-primary`, teks
  `--color-on-primary`, pill, tinggi ≥48px. Satu tindakan utama per
  konteks. Hover naik 2px (`--motion-duration-micro`); fokus outline
  `--color-focus`; disabled opacity 0,45 dan tidak bergerak.
- **Tombol sekunder** (`.btn`): permukaan, border kuat. **Ghost**
  (`.btn.btn-ghost`): border dekoratif, untuk tindakan pendukung di panel.
- **Chip filter** (`.chip`): pill ≥44px; aktif `aria-pressed="true"` isian
  primer. Keadaan tidak pernah hanya dibedakan warna — atribut dan teks
  ikut berubah.
- **Segmen Terang/Gelap/Bandingkan:** wadah pill di atas `--color-bg`,
  tombol ≥44px, aktif isian primer dengan `aria-pressed`. Istilahnya selalu
  persis tiga kata itu.
- **Kartu galeri:** gambar pola, nama pola · palet, mode. Tanpa tombol teks
  berulang di tiap kartu; seluruh kartu adalah tombol yang memuat ke
  Studio. Hover mengangkat gambar 3px.
- **Disclosure "Kontrol lanjutan":** `<details>` tertutup secara default,
  summary ≥44px. Kontrol di dalamnya berfungsi penuh saat dibuka; tidak ada
  fungsi yang hanya bisa dicapai lewat hover.
- **Dropdown navbar:** menu permukaan, radius `--radius-lg`, shadow UI;
  membuka dengan `aria-expanded`, menutup dengan Escape/klik luar; di
  ponsel membuka rapi di dalam panel burger.
- **Eyebrow:** mono, huruf besar, `--color-accent-text`. Satu per section
  maksimal, menyebut nama section — bukan slogan.

Semua komponen memakai HTML semantik, fokus terlihat, dan makna tidak
pernah disampaikan hanya lewat warna.

## Logo

Logo Falette adalah huruf **F geometris dari balok persegi tegas**
(batang vertikal tebal, lengan atas panjang, lengan tengah lebih pendek)
ditambah **satu kotak koral `#FF6B6B` terpisah di kanan bawah** sejajar
kaki F, seperti titik. Dipilih FaL pada 14 Desember 2026; berkas sumber
`falette-logo-f.png` (F hitam, latar terang) dan
`falette-logo-f-latar-gelap.png` (F putih, latar gelap).

- F berwarna hitam di tema terang dan putih di tema gelap; kotak koral
  tetap di kedua tema dan tidak pernah diganti warna lain.
- Bentuk resmi adalah SVG vektor dari geometri berkas sumber, bukan PNG,
  agar tajam di semua ukuran dan berganti warna mengikuti tema
  (`currentColor` untuk F, koral tetap).
- Logo tampil di navbar di samping wordmark "Falette", kecil di footer,
  dan sebagai favicon yang mengikuti tema browser
  (`prefers-color-scheme`).
- Ruang kosong di sekitar logo minimal selebar kotak koral; logo tidak
  diputar, tidak diberi bayangan, gradien, atau outline, dan kotak
  koralnya tidak dipindah atau dihilangkan.

## Bahasa

Home tersedia dalam **Bahasa Indonesia dan English** (Q5, Q12). Tombol
penggantian bahasa berada **di dalam dropdown Jelajahi** pada navbar
(keputusan FaL, 14 Desember 2026), sebagai bagian "Bahasa" dengan dropdown
Indonesia/English; bahasa aktif ditandai centang dan latar, bukan hanya
warna.

- Dropdown bahasa harus benar-benar mengganti seluruh teks antarmuka —
  nav, hero, Studio, Pratinjau, Jelajahi, Galeri, Fitur, Cara Kerja, FAQ,
  CTA, footer, label kartu/filter, dan toast. Tombol yang hanya
  mengganti label tidak boleh diklaim sebagai terjemahan.
- Dropdown tetap terbuka setelah memilih, sehingga bahasa bisa diganti
  balik dari tempat yang sama; bisa dipakai keyboard (panah, Home/End,
  Escape) dan di ponsel lewat menu burger.
- Label mengikuti bahasa aktif: Beranda/Home, Galeri/Gallery,
  Pratinjau/Preview, Fitur/Features, Cara Kerja/How it works,
  Bandingkan/Compare, Terang/Light, Gelap/Dark. Nama produk Falette,
  Studio, dan Create tidak diterjemahkan.
- Klaim sama jujurnya di kedua bahasa: isi galeri adalah **100 variasi**
  dari 4 pola MVP, ditulis "100 variasi" / "100 variations", tidak
  pernah "100 pola" / "100 patterns".

## Tema website

- Halaman mengikuti tema sistem sejak sebelum digambar; tidak ada kilatan
  tema yang salah. Perubahan tema sistem diikuti sampai pengguna memilih
  manual lewat tombol tema.
- Tombol tema tidak boleh bergantung pada skrip utama halaman: ia tetap
  berfungsi walau skrip lain gagal, dan ikon, label, serta `aria-label`
  ikut berubah mengikuti tema aktif.
- Tema website terang/gelap selalu terpisah dari mode wallpaper
  Terang/Gelap/Bandingkan.

## Jelajahi dan horizontal scroll

Section Jelajahi di bawah Pratinjau adalah satu-satunya section
horizontal. Mekanismenya:

- **Desktop:** section ter-pin, scroll vertikal menggerakkan deretan 12
  kartu menyamping, dengan bar progres. Judulnya menjelaskan geraknya:
  "Terus scroll ke bawah, polanya jalan ke samping".
- **Ponsel:** deretan digeser jari secara native, dengan teks versi
  ponsel dan bar progres yang mengikuti posisi geseran.
- Seret menyamping, roda horizontal/Shift+roda, tombol panah, dan
  keyboard juga menggerakkan deretan di kedua mode.
- **Pengaman wajib:** bila sticky terbukti tidak menempel di
  browser/webview yang membuka halaman, pin dilepas otomatis dan
  deretan beralih ke geser-native. Section tidak boleh berubah menjadi
  ruang kosong besar atau deretan yang tidak bisa digerakkan.
  `overflow-x:hidden` pada body dilarang karena mematikan sticky di
  Safari; pakai `overflow-x:clip`.
- Horizontal scroll hanya untuk Jelajahi. Cara Kerja tidak memakai
  pinned scroll, dan tidak ada section lain yang meniru mekanisme ini.

## Varian tool Create

Create adalah alat, bukan landing page. Aturan berikut sudah disepakati
dari prototipe dan wajib dipakai saat konversi Create ke SvelteKit:

- **Navbar minimal:** hanya Beranda/Home mengikuti bahasa aktif, dropdown Bahasa, tombol Create sebagai
  penanda halaman aktif, dan tombol dark/light. Tanpa deretan tautan
  section Home.
- **Satu layar tanpa scroll halaman.** Tidak ada heading atau teks di atas
  canvas; hanya toolbar fungsional.
- **Kontrol mode di atas canvas:** Terang/Gelap/Bandingkan di pojok kanan
  atas canvas; tombol zoom tetap di kiri. Tidak ada section Mode di panel
  karena mode sudah ada di atas canvas — kontrol ganda dilarang.
- **Panel kanan hanya** Perangkat, Pola, Warna, Ekspor. Undo/Acak/Unduh
  selalu terlihat.
- **Canvas putih bersih** (`--color-canvas`) di kedua tema website; display
  wallpaper memakai border hitam `--border-width-strong` dan
  `--shadow-display` keras mengimbangi, label TERANG/GELAP tegas di
  bawahnya, ruang hitung canvas memperhitungkan bayangan agar tidak
  terpotong.
- **Sudut lebih tegas di tool:** `--radius-tool-zone` 14px,
  `--radius-tool-panel` 16px, `--radius-tool-frame` 10px. Bentuk pill yang
  disengaja (navbar, tombol aksi, segmen) tetap pill.
- **Panel Warna** mengikuti layout referensi: grid palet 4 kolom (kartu
  terpilih ter-highlight), label "Palet acak" dengan dropdown harmoni
  kustom di samping tombol "Acak palet" — dropdown membuka melayang dengan
  bayangan, tidak menimpa dan terpotong konten lain — lalu slot warna satu
  baris swatch horizontal terbelah Terang/Gelap dengan tombol + di ujung;
  slot terpilih diedit lewat color picker, kode HEX, dan tombol hapus.
- Tema website terang/gelap terpisah dari mode wallpaper Terang/Gelap.
  Dropdown Bahasa yang hanya mengganti label tidak boleh diklaim sebagai
  terjemahan penuh.

## Kamus istilah

| Indonesia                      | English                            | Catatan                                        |
| ------------------------------ | ---------------------------------- | ---------------------------------------------- |
| Beranda                        | Home                               | Label navigasi; logo tautan pulang             |
| Pratinjau                      | Preview                            |                                                |
| Jelajahi                       | Explore                            | Dropdown navbar dan section horizontal         |
| Galeri                         | Gallery                            | Satu-satunya katalog                           |
| Fitur                          | Features                           |                                                |
| Cara Kerja                     | How it works                       |                                                |
| Terang / Gelap / Bandingkan    | Light / Dark / Compare             | Mode wallpaper; Bandingkan, bukan Berdampingan |
| Perangkat, Pola, Warna, Ekspor | Device, Pattern, Color, Export     | Panel Create                                   |
| Acak, Unduh, Salin, Muat lagi  | Shuffle, Download, Copy, Load more | Kata kerja                                     |
| 100 variasi                    | 100 variations                     | Bukan 100 pola / 100 patterns                  |
| Falette, Studio, Create, FAQ   | Falette, Studio, Create, FAQ       | Nama produk/fitur, tidak diterjemahkan         |

Aturan copy singkat: spesifik dan sedikit kering; angka dan benda nyata;
kata kerja yang dapat dicoba; janji gratis dan tanpa akun; jangan
menjanjikan fitur Create (PNG, ukuran custom) sebagai fitur Home; jangan
mengulang janji yang sama di hero, Fitur, dan CTA. Uji sederhana: bila
kalimat yang sama dapat dipakai aplikasi wallpaper lain tanpa mengubah satu
kata pun, kalimat itu belum cukup Falette.

## Do / Don't

**Do**

- Biarkan pola generator menjadi gambar utama setiap section.
- Satu warna dominan pendiam per section; aksen kecil untuk sisanya.
- Tampilkan angka yang mengubah keputusan, di dekat buktinya.
- Pakai token untuk setiap nilai visual; hitung kontras pasangan baru.
- Rancang urutan ponsel sebagai pengalaman utama: hasil dulu, ganti satu
  hal, unduh/Create tercapai cepat.

**Don't**

- Gradien di UI, teks gradien, glow, atau kaca buram di mana-mana.
- Enam kartu fitur setara, katalog galeri berisik, pinned scroll untuk
  Cara Kerja, marquee, progress bar baca.
- Unbounded untuk heading section; mono hanya untuk terlihat teknis.
- Bayangan keras pada kartu UI; bayangan lembut pada frame wallpaper.
- Kontrol mode ganda; label yang tidak mengikuti bahasa aktif; statistik hero.
- Hex/rgb mentah di komponen; durasi/radius karangan di luar token.

## Catatan perubahan

- **2026-12-14 (penyelarasan)** — Design system diselaraskan dengan PRD
  Home: Jelajahi masuk prinsip, rencana latar, dan inventaris komponen;
  kamus istilah menjadi dwibahasa Indonesia/English; dropdown bahasa di
  Jelajahi; font tertanam/self-host tanpa Google Fonts; lebar minimum
  360px.

- **2026-12-14** — Logo F geometris + kotak koral resmi dipakai (navbar,
  footer, favicon mengikuti tema); dropdown bahasa Indonesia/English
  masuk ke dalam dropdown Jelajahi dan mengganti seluruh teks halaman;
  tema website mengikuti sistem sejak sebelum digambar dengan tombol
  tema mandiri; mekanisme Jelajahi horizontal ditulis resmi beserta
  pengaman geser-native bila sticky gagal; label galeri dikoreksi
  menjadi "100 variasi".

- **2026-12-13** — Design system resmi pertama: token dikonsolidasikan di
  `src/app.css` sebagai satu-satunya sumber (brand PRD, semantik
  terang/gelap, tint per section, tipografi, spacing 4px, radius termasuk
  varian tool Create, shadow UI vs display, motion), warna mentah di
  komponen dimigrasikan ke token, outline fokus diperbaiki dari cyan
  1,78:1 menjadi ungu/pink ≥7:1, tabel kontras terhitung, sistem latar per
  section, inventaris komponen, varian tool Create, dan kamus istilah
  ditulis. Tanpa redesign dan tanpa route styleguide.
- **2026-12-12** — Kritik P0–P2 diterapkan: hero dipadatkan, Studio demo
  kurasi, Jelajahi dihapus, Fitur berhierarki, CTA pola tanpa gradien,
  label Indonesia.
