# Rencana Sesi 11: Home statis (hero, Features, FAQ, footer)

Gelombang 2 (D2). Berjalan bersamaan dengan Sesi 4 (tata letak Create) di branch lain.

**Disetujui:** FaL menyetujui rencana ini (5 Desember 2026) dengan jawaban di [Keputusan FaL](#keputusan-fal). Bila jawaban itu berbeda dari isi rencana di bawahnya, jawaban yang berlaku.

## Keputusan FaL

| No. | Jawaban |
| --- | --- |
| 1 | (a) Ikuti papan: palet contoh Home `48dbfb ff9ff3 ff6b6b 5f27cd` dengan latar Manual `fdf6e3`, Arcs, `ios-63`, tetapi **seed 7 dan `layers` 4**, bukan seed 42: di ukuran ini seed 42 menggambar garis tipis di dasar layar, tidak seperti pita tebal di papan. Varian Gelap dihitung engine. Hasilnya ditampilkan di tangkapan layar laporan |
| 2 | (a) Ikuti PRD: titik bulat kecil `color-border-strong` di tengah atas layar |
| 3 | (a) Mockup tanpa jam dan tanggal; Sesi 12 menambahkannya. Dicatat di laporan sebagai hal terbuka untuk Sesi 12 |
| 4 | (a) Panggung tidak mengikuti kursor; diam di posisi miringnya |
| 5 | (a) Pertanyaan FAQ pertama terbuka |
| 6 | (a) Teks `home.hero.art` di tabel disetujui |
| 7 | (a) Tautan Lisensi MIT dipasang sekarang; repositori sudah publik |
| 8 | Setuju a, b, c, dan d. Untuk d: ukur berapa lama tombol Create navbar terlihat sebelum disembunyikan di layar lebar, lalu usulkan cara menyembunyikannya sejak cat pertama bila JavaScript aktif. Usulan itu tidak dikerjakan tanpa persetujuan FaL |

**Pengecekan awal:** main di `9a8c82f` (PR #22) sudah memuat hasil Sesi 2: `docs/laporan/fase-1b/02-navbar/laporan.md`, token design system di `src/app.css` (mis. `--color-coral: #ff6b6b`), dan `src/lib/components/Navbar.svelte`. Branch `claude/funny-wozniak-fntq4h` dimulai dari main itu.

**Bahan yang kubaca:** AGENTS.md; rencana Fase 1b (bagian 3, rincian Sesi 11, T2, D2 dan daftar P0 yang belum masuk sesi); PRD Bagian 6 (NAV-02, NAV-05, NAV-13, NAV-14) dan Bagian 7 (HOME-01 sampai HOME-22 beserta tabel teks dan FAQ), PRV-05, NFR Performa, Bahasa, dan Aksesibilitas; design system: README (Warna, Di mana warna muncul, Tipografi, Kisi, Tepi bidang, Gerak, Ikon, Navbar, Footer), implementation.md (Home: empat layar penuh, Pola Arcs di pojok hero, Mockup hero, Ornamen hero, Daftar Features, Lewati ke isi, Layar pendek, Tombol Create di navbar, Bidang warna dan pesan, Pembungkusan teks, Label di dalam tombol pop, Tombol pop, Hover/tekan/fokus, Mode warna paksa), catatan ListRow, Button, Ornament, dan ColorField, `tokens.json`; laporan Sesi 2 (Catatan untuk sesi lain, pembagian NAV-13/NAV-14, butir 8 HOME-22); kode `src/routes/[lang=lang]/`, `navbar.svelte.ts`, `Navbar.svelte`, `Icon.svelte`, `vite.config.ts`, `src/lib/engine/palette.ts`, `src/lib/palettes/curated.ts`, kamus, dan `tests/home.e2e.ts`, `tests/budget.e2e.ts`.

**Papan desain:** kedua papan berhasil kubaca lewat alat artifact (`list_files` dan `read_file`), versi kanvas `1796472910-6242`: **Home terang** (`project/Main.dc.html`) dan **Home gelap** (`project/MainDark.dc.html`). Link kedua yang FaL kirim (`…/artifact/KYLgXsbT73kcLqPcTCmiKf#page-dcb81aee8d83`) membuka kanvas yang sama (slug `9624ae95-…`). Kedua papan identik kecuali tema awal (`theme: light` / `dark`) dan tujuan tautan Create. Nilai kuambil dari CSS dan atribut `style` papan; markup-nya tidak disalin (T2).

---

## 1. ID kebutuhan

| ID | Yang dikerjakan di sesi ini |
| --- | --- |
| HOME-01 | Headline dan subjudul hero dari PRD, tanpa baris info tambahan |
| HOME-02 | Tombol pop utama Create ke `/{lang}/create/` dan tombol pop sekunder Preview ke `#preview` |
| HOME-03 | Satu kolom di bawah 1024 px (judul, subjudul, mockup, lalu kedua tombol berdampingan di tengah), dua kolom mulai 1024 px; navbar + hero tepat `100svh`; headline 2,75rem di bawah 380 px; mockup 170 px di ponsel ≤ 740 px tinggi, 220 px di ponsel mendatar. Urutan DOM tetap judul, subjudul, tombol, mockup (`display: contents` dan `order`, implementation.md) |
| HOME-04 (sebagian) | Hanya frame pertama, diam: satu mockup ponsel berisi wallpaper dari `render()`, mengikuti tema website. Pergantian tiap 2 detik dan jam berjalan di Sesi 12 ([pertanyaan 3](#5-pertanyaan-untuk-fal)) |
| PRV-05 | Bingkai device generik dari CSS: sudut membulat, tepi 4 px, bayangan keras, tanpa logo ([pertanyaan 2](#5-pertanyaan-untuk-fal) soal potongan kamera) |
| NFR Performa | SVG frame pertama mockup disisipkan di HTML prerender dalam versi Terang dan Gelap; CSS menampilkan yang sesuai `data-theme`, jadi tidak berkedip. Anggaran JS Home ≤ 100 KB gzip tetap diuji |
| HOME-09 | Tiga butir Features berurutan: Private & Free, Custom Palettes, PNG & SVG, dengan gambar kecil dari produk (jendela browser berisi gelombang, strip empat warna palet Senja, kurva vektor dengan dua titik jangkar), judul English, dan kalimat PRD. Tidak bisa diklik, tanpa hover, tanpa bayangan |
| HOME-10 | Kisi 3 kolom di desktop, 2 di tablet (641–1023 px), 1 di ponsel (≤ 640 px), mengikuti papan |
| HOME-11, HOME-12 | `<details>`/`<summary>` tanpa kotak, dipisah garis 4 px, panah 3 px sebelum pertanyaan; enam pertanyaan dan jawaban dari PRD dalam kedua bahasa |
| HOME-13 | Footer bidang terbalik, satu baris: "© {tahun} Falette. Dibuat oleh FaL." dengan tahun saat build, dan satu tautan "Lisensi MIT" ke `LICENSE` di repositori dengan panah keluar; kontras ≥ 4,5:1 |
| HOME-15 (sebagian) | Urutan bagian yang sudah ada: navbar + hero, Features, FAQ, footer, di tempat masing-masing dalam urutan akhir. Navbar + hero `100svh`; FAQ minimal `calc(100svh - var(--navbar-height))`; Features setinggi isi; `scroll-margin-top: var(--navbar-height)` pada `#features` dan `#faq`; judul berdiri di atas isi tanpa nomor |
| HOME-22 (sisa) | Sesi 2 sudah membuat tautan lewati dan `id="main" tabindex="-1"`. Di sini: `<main>` membungkus hero sampai FAQ, dan footer di luar `<main>` (implementation.md, Lewati ke isi) |
| NAV-14 (sisi Home) | `IntersectionObserver` pada baris tombol hero dengan `rootMargin` atas setinggi navbar, yang mengisi `navbar.createHidden`, dan menyetelnya kembali ke `false` saat dibersihkan. Tanpa JavaScript tombol navbar tetap tampil. Ini catatan Sesi 2 untuk Sesi 11 |

Tidak dikerjakan di sesi ini: HOME-05 sampai HOME-08 (Sesi 12), HOME-16 sampai HOME-19 (section baru, gelombang 3), HOME-20 ([usulan di bagian 3](#3-usulan-untuk-yang-belum-punya-sesi)), HOME-21 dan HOME-14 (P1/P2).

---

## 2. Berkas yang dibuat atau diubah

| Berkas | Isi |
| --- | --- |
| `src/routes/[lang=lang]/+page.svelte` | Diubah: `<main id="main">` berisi `Hero`, `Features`, `Faq`; `Footer` sesudah `</main>`. Aturan `main p { color: var(--color-text-body) }` (implementation.md, Bidang warna dan pesan) |
| `src/lib/components/home/Hero.svelte` | Headline, subjudul, baris tombol (dengan pengamat NAV-14), dan `HeroArt` |
| `src/lib/components/home/HeroArt.svelte` | Area gambar 480:600 dengan `container-type: inline-size`: satu `role="img"` berisi tujuh ornamen SVG dan bingkai ponsel, posisi `cqw` dari papan, panggung 3D diam di posisi miringnya; pola Arcs di pojok hero (≥ 1024 px) |
| `src/lib/components/home/DeviceFrame.svelte` | Bingkai device generik (PRV-05), dipakai ulang Sesi 12 |
| `src/lib/components/home/mockup.ts` | Fungsi murni: config frame pertama, lalu string SVG Terang dan Gelap dari `render()` dan warna pojok Arcs dari `resolveColors()` (tanpa Svelte) |
| `src/lib/components/home/Features.svelte` | Tiga butir dan gambar kecilnya; warnanya dihitung engine, versi Terang dan Gelap |
| `src/lib/components/home/Faq.svelte` | Enam `<details>` |
| `src/lib/components/home/Footer.svelte` | Baris hak cipta dan tautan Lisensi MIT |
| `src/lib/components/Icon.svelte` | Ditambah ikon `external` (panah kanan atas, garis 2 px) untuk footer; panah FAQ memakai `chevron` yang ada dengan garis 3 px |
| `src/lib/site.ts` | Konstanta `LICENSE_URL` (`https://github.com/FaLjourney/falette/blob/main/LICENSE`) di samping `SITE_URL` |
| `vite.config.ts` | `features` dan `faq` dihapus dari `pendingIds` (`preview` dan `patterns` tetap); `define` untuk tahun build (`__BUILD_YEAR__`) |
| `src/app.d.ts` | Deklarasi tipe `__BUILD_YEAR__` |
| `src/lib/i18n/en.json`, `id.json` | Kunci baru di kelompok `home.*` sendiri ([tabel teks](#4-tabel-teks-id-en)); `home.heading` dipakai ulang untuk headline karena dirujuk tes Create |
| `AGENTS.md` | Satu baris peta folder untuk `src/lib/components/home/` (jawaban 3) |
| `tests/home.e2e.ts` | Diperluas (lihat bagian berikut) |
| `tests/mockup.test.ts` | Unit untuk `mockup.ts` |
| `docs/laporan/fase-1b/11-home-statis/` | `rencana.md`, lalu `laporan.md` dan tangkapan layar |

Tidak disentuh: `src/routes/[lang=lang]/create/+page.svelte`, `src/lib/components/create/`, token di `src/app.css` (tidak ada token baru), engine dan snapshot ENG-08. Berkas yang mungkin bentrok dengan Sesi 4: `en.json` dan `id.json` saja.

### Cara menguji

`npm run check`, `npm run lint`, `npm test`, `npm run build`, lalu CI (`verify`, `e2e-chromium`; Firefox/WebKit disebut di laporan). Uji layar di 360, 390, 800, 1280, dan 2560 px, tema terang dan gelap, `en` dan `id`.

**Unit (`tests/mockup.test.ts`):** SVG frame pertama sama dengan `render()` untuk config yang sama, tetap sama di dua panggilan, tanpa atribut `style`; varian Terang dan Gelap berbeda; warna pojok Arcs sama dengan warna wallpaper mockup di tiap varian.

**Playwright (`tests/home.e2e.ts`):**

- Landmark dan urutan: `main` memuat hero, `#features`, `#faq` dengan urutan itu; footer di luar `main`; Tab pertama ke tautan lewati, Enter memindah fokus ke `main` (HOME-22).
- HOME-03 di 390 × 844, 360 × 640, dan 320 × 568: tinggi navbar + hero sama dengan tinggi viewport; di dua ukuran pertama judul, mockup, dan kedua tombol terlihat penuh tanpa scroll; di bawah 1024 px tombol di bawah mockup dan berdampingan, mulai 1024 px di bawah subjudul; urutan DOM judul, subjudul, tombol, mockup; ukuran headline 2,75rem di 360 px; lebar mockup 170 px di 390 × 700 dan 220 px di 844 × 390.
- HOME-02: `href` Create `/id/create/` di `/id/` dan `/en/create/` di `/en/`; Preview `#preview`. Tes navbar yang memakai `getByRole('link', { name: 'Preview' })` dibatasi ke `nav` (catatan Sesi 2).
- NAV-14: di 1280 × 800 tombol Create navbar `visibility: hidden` dan tidak ada di urutan Tab selama tombol hero terlihat penuh, lalu tampil setelah digulir melewatinya; di 320 × 568 tampil sejak awal; dengan JavaScript mati tampil.
- HOME-09 dan HOME-10: tiga butir berurutan dengan judul dan kalimat dari kamus, gambar `aria-hidden`, tidak ada tautan atau tombol di dalamnya, tanpa `box-shadow`; 3 kolom di 1280, 2 di 800, 1 di 390.
- HOME-11 dan HOME-12: enam `<details>` dengan teks kamus di kedua bahasa; Enter dan Spasi pada `summary` membuka dan menutup; tanpa heading di dalam `summary`.
- HOME-13: teks footer memuat tahun build dan nama, tautan menuju `LICENSE_URL`; kontras teks redup dan tautan ≥ 4,5:1 di kedua tema (dihitung dari warna terhitung); satu baris di 1280, tautan turun ke bawah di 390.
- HOME-15: `scroll-margin-top` `#features` dan `#faq` sama dengan tinggi navbar; membuka `/en/#faq` menaruh judul FAQ tepat di bawah navbar; FAQ setinggi minimal `100svh` dikurangi navbar.
- NFR Performa: HTML mentah (`request.get`) memuat kedua SVG mockup; dengan `data-theme="dark"` hanya versi Gelap yang tampil, dan sebaliknya.
- PRV-05: bingkai bersudut membulat dan tidak memuat teks atau gambar selain wallpaper.
- Tanpa scroll horizontal di lima lebar uji; axe di `/en/` dan `/id/`, kedua tema; pemeriksa CSP berjalan di semua tes; anggaran JS yang ada.
- Tangkapan layar laporan 1280 × 800 dan 390 × 844, terang dan gelap, dengan `reducedMotion: 'reduce'`.

### Yang bisa FaL cek

Buka link Preview di Pixel: layar pertama Home berisi judul, mockup, dan kedua tombol tanpa scroll, dan tombol Create di navbar baru muncul setelah tombol hero lewat ke atas. Baca FAQ dalam kedua bahasa. Ganti tema dan lihat mockup ikut berganti tanpa berkedip saat dimuat ulang.

---

## 3. Usulan untuk yang belum punya sesi

**a. Section yang belum ada (Preview, Patterns, How it works, ajakan penutup).** Usulku: halaman hanya memuat bagian yang sudah dibangun, di urutan akhirnya, tanpa pengganti sementara. Tautan navbar Preview dan Patterns serta tombol Preview di hero tetap menunjuk `#preview` dan `#patterns`, dan kedua id itu tetap di `pendingIds`, jadi build lulus dan sesi yang membuat section-nya cukup menghapus id dari daftar. Selama itu, mengklik keduanya hanya mengganti hash tanpa menggulir. Alternatif yang tidak kusarankan: menyembunyikan tautan (mengubah NAV-02 dan berkas Sesi 2) atau section kosong sementara (mengarang isi). Situs belum dirilis publik sebelum Sesi 13, jadi keadaan ini hanya terlihat di link Preview.

**b. HOME-20 (bidang warna dan lapisan gelombang).** Tidak ada satu pun batas di urutan akhir yang kedua sisinya ada di sesi ini: hero berbatasan dengan Preview, Features dengan How it works, FAQ dengan ajakan penutup, dan ajakan penutup dengan footer. Lapisan hero ke Preview yang terdekat berwarna `color-blue`; tanpa Preview, bidang itu berakhir dengan garis lurus biru ke putih. Usulku: HOME-20 tidak masuk sesi ini. Lapisan hero ke Preview dibuat bersama section Preview (Sesi 12), komponen lapisan dua lapis dibuat oleh sesi gelombang 3 yang pertama membangun bidang warna, dan aturan `.on-field p` serta `color-scheme: only light` ikut di sana. Sampai itu, hero (`color-paper`) berbatasan lurus dengan Features dan tanpa ruang kosong 252 px. Alternatif: lapisan empat lapis hero dibuat sekarang dan diterima ada sambungan lurus biru ke putih sampai Preview ada.

**c. HOME-22.** Sisanya masuk sesi ini: `<main>` membungkus hero sampai FAQ dan footer di luarnya (lihat bagian 1).

**d. NAV-14 sisi Home.** Masuk sesi ini, karena tombol hero dibuat di sini. Akibat yang sudah diterima design system ("Tanpa JavaScript tombol harus tampil"): di HTML prerender tombol Create navbar tampil, lalu disembunyikan begitu skrip berjalan, jadi di layar lebar tombol itu bisa terlihat sesaat saat halaman dimuat. Kucatat di laporan bersama ukurannya; tidak kutambah skrip inline untuk menyembunyikannya lebih awal.

---

## 4. Tabel teks ID/EN

Semua kunci baru di kelompok `home` (`home.hero.*`, `home.features.*`, `home.faq.*`, `home.footer.*`). Kelompok `create.*` milik Sesi 4 tidak disentuh.

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `home.heading` (sudah ada) | Wallpaper minimalis dari algoritma. | Minimalist wallpapers from algorithms. | HOME-01 |
| `home.hero.subtitle` | Gratis, tanpa akun. | Free, no account needed. | HOME-01 |
| `home.hero.create` | Create | Create | HOME-02, tetap English |
| `home.hero.preview` | Preview | Preview | HOME-02, tetap English |
| `home.hero.art` | Susunan tiga dimensi: lingkaran, segitiga, zigzag, dan gelombang berwarna melayang di sekitar perangkat yang menampilkan wallpaper buatan Falette | A three-dimensional arrangement: colored circles, triangles, a zigzag, and a wave float around a device showing a wallpaper made with Falette | **Usulan.** ID dari papan desain; belum ada di PRD, EN terjemahanku |
| `home.features.title` | Features | Features | Nama section, tetap English |
| `home.features.private.title` | Private & Free | Private & Free | HOME-09, tetap English |
| `home.features.private.text` | Semua dibuat di browser, tanpa akun dan tanpa biaya. | Everything is made in your browser, with no account and no cost. | PRD, Kalimat kartu Features |
| `home.features.palettes.title` | Custom Palettes | Custom Palettes | HOME-09 |
| `home.features.palettes.text` | Pilih palet terkurasi atau acak yang harmonis. | Pick a curated palette or shuffle a harmonious one. | PRD |
| `home.features.export.title` | PNG & SVG | PNG & SVG | HOME-09 |
| `home.features.export.text` | Unduh PNG siap pakai, SVG, atau salin kodenya. | Download a ready-to-use PNG, an SVG, or copy the code. | PRD |
| `home.faq.title` | FAQ | FAQ | Nama section |
| `home.faq.items.1.q` sampai `6.q`, `1.a` sampai `6.a` | Enam pertanyaan dan jawaban persis seperti PRD | Enam pertanyaan dan jawaban versi English persis seperti PRD | HOME-12 |
| `home.footer.copyright` | © {year} | © {year} | HOME-13; tahun dari build |
| `home.footer.name` | Falette. | Falette. | HOME-13 |
| `home.footer.madeBy` | Dibuat oleh | Made by | HOME-13 |
| `home.footer.author` | FaL. | FaL. | HOME-13 |
| `home.footer.license` | Lisensi MIT | MIT License | HOME-13 |

Kalimat footer dipecah menjadi empat kunci karena bagian redup dan tebalnya diberi gaya berbeda (README, Footer); urutannya sama di kedua bahasa. Bentuk struktur `items` (array atau kunci bernomor) mengikuti yang didukung `t()` dan diperiksa `tests/i18n.test.ts`.

---

## 5. Pertanyaan untuk FaL

Pilihan a adalah rekomendasiku.

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Palet frame pertama mockup.** Jawaban 35 (2 Des) menetapkan Arcs, Senja, seed 42, `ios-63`. Papan dan catatan ListRow kini memakai "palet contoh Home": warna tabrak biru, pink, coral, grape (`48dbfb ff9ff3 ff6b6b 5f27cd`) di atas `color-paper`, dengan varian gelap yang dipilih tangan (`#2b93aa #b06aa7 #b54747 #3a177f` di atas `#15121f`). Pola Arcs di pojok hero dan dua gambar kecil Features memakai warna yang sama. | (a) Ikuti papan: `render()` dengan palet Kustom empat warna itu dan latar Manual `fdf6e3`, Arcs, seed 42, `ios-63`. Varian Gelap dihitung engine, jadi warnanya tidak sama persis dengan papan (engine mengunci terang latar di 0,954 dan 0,24, jadi latar mockup juga tidak sama persis dengan `color-paper`); kutampilkan di tangkapan layar laporan. (b) Senja sesuai jawaban 35, berbeda dari papan. |
| 2 | **Potongan kamera (PRV-05).** PRD meminta "potongan kamera generik", sedangkan bingkai ponsel di papan tidak menggambarnya. | (a) Ikuti PRD: titik bulat kecil `color-border-strong` di tengah atas layar. (b) Ikuti papan, tanpa potongan kamera; PRD perlu diubah. |
| 3 | **Jam di mockup.** HOME-04 meminta jam berjalan dan papan menggambar tanggal dan jam ("Rabu, 2 Desember", "9.41"). Modul jam dan font jam baru dibuat di Sesi 9 (gelombang 4). | (a) Mockup sesi ini tanpa jam dan tanggal; Sesi 12 menambahkannya memakai modul Sesi 9. (b) Jam statis di HTML; tidak kusarankan karena waktunya salah. |
| 4 | **Panggung 3D mengikuti kursor.** README (Gerak) dan catatan Ornament menyebut panggung miring mengikuti kursor, tetapi PRD tidak memuatnya (HOME-21, P1, hanya mengatur gerak gulir dan lima ornamen). | (a) Tidak dikerjakan: panggung diam di posisi miringnya, seperti tampilan `prefers-reduced-motion`. Bila diinginkan, PRD perlu ditambah dulu. (b) Dikerjakan sekarang. |
| 5 | **FAQ terbuka di awal.** Di papan pertanyaan pertama terbuka (`open`); PRD tidak mengatur. | (a) Ikuti papan: pertanyaan pertama terbuka. (b) Semua tertutup. |
| 6 | **Usulan teks `home.hero.art`** (label gambar hero, tabel teks). Teks ini belum ada di PRD. | (a) Setuju teks di tabel. (b) FaL menulis teks lain. |
| 7 | **Tautan Lisensi MIT.** Tujuannya `github.com/FaLjourney/falette/blob/main/LICENSE`; implementation.md mencatat repositori harus publik. | (a) Pasang sekarang; FaL memastikan repositori publik sebelum rilis (Sesi 13). (b) Tunggu repositori publik. |
| 8 | **Usulan bagian 3** (a: section yang belum ada; b: HOME-20 di luar sesi ini; c: sisa HOME-22 di sini; d: NAV-14 Home di sini). | (a) Setuju keempatnya. (b) Dengan perubahan. |

---

## 6. Pertentangan dan perbedaan

| No. | Sumber | Isi | Yang kupakai |
| --- | --- | --- | --- |
| 1 | Rincian Sesi 11 di rencana Fase 1b | Uji urutan "Hero, Preview, Features, FAQ, lalu Footer" | HOME-15: hero, Preview, Patterns, Features, How it works, FAQ, ajakan penutup, footer; di sesi ini hanya hero, Features, FAQ, footer di tempatnya |
| 2 | Rincian Sesi 11, jawaban 33 | "Kartu Features" dengan "ikon kartu" | HOME-09 dan Daftar Features: tiga butir bergaris atas dengan gambar kecil dari produk, bukan ikon dan bukan kartu |
| 3 | Jawaban 34 dan U2 | Footer "tanpa tautan repositori" | HOME-13: satu tautan Lisensi MIT ke `LICENSE` di repositori ([pertanyaan 7](#5-pertanyaan-untuk-fal)) |
| 4 | Rincian Sesi 11 | `DeviceFrame.svelte` dan HOME-01 sampai HOME-03 saja di hero | Ditambah sisa HOME-22 dan NAV-14 sisi Home (bagian 3) |
| 5 | Jawaban 35 dan papan | Palet mockup Senja vs palet contoh Home | [Pertanyaan 1](#5-pertanyaan-untuk-fal) |
| 6 | PRV-05 dan papan | Potongan kamera | [Pertanyaan 2](#5-pertanyaan-untuk-fal) |
| 7 | HOME-04 dan urutan sesi | Jam berjalan butuh Sesi 9 | [Pertanyaan 3](#5-pertanyaan-untuk-fal) |
| 8 | README/Ornament dan PRD | Panggung mengikuti kursor tidak ada di PRD | [Pertanyaan 4](#5-pertanyaan-untuk-fal) |
| 9 | implementation.md (Home: empat layar penuh) dan HOME-15 | implementation.md: FAQ "bersama ajakan penutup dan footer" minimal satu layar; PRD: FAQ minimal `100svh` dikurangi navbar | PRD: tinggi minimal dipasang pada section FAQ. Selama ajakan penutup belum ada, keduanya hampir sama |
| 10 | Papan | Warna pojok Arcs dan gambar Features di tema gelap ditulis sebagai HEX langsung, bukan token | Tidak menambah token: warna dihitung engine dari palet mockup untuk tiap varian (pertanyaan 1) dan ditulis sebagai atribut `fill`, dua versi yang dipilih CSS lewat `data-theme`, seperti mockup |
| 11 | Papan | Hero memakai `id="top"`, `.screen` dengan tinggi tetap kanvas, dan kelas `fl-live` | Tidak disalin: `id="top"` tidak ada di PRD, tinggi kanvas diganti `100svh` (implementation.md), `fl-live` hanya untuk kanvas |
| 12 | Gerak di papan | Ornamen bergerak dua putaran dan gerak gulir | HOME-21 berprioritas P1, tidak dikerjakan; ornamen diam di posisi desainnya |

---

## 7. Yang belum bisa diuji di sesi ini

- Firefox dan WebKit hanya di CI (job informasi). `100svh` dengan bilah browser asli di Safari iOS dan Chrome Android hanya bisa dicek FaL di ponsel.
- Link Preview Vercel tidak bisa kuakses dari container; hasilnya baru kucatat bila FaL menempelkan keluaran `curl` atau tangkapan layar.
