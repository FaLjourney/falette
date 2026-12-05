# Sesi 11: Home statis — laporan

Sesi 11 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban atas delapan pertanyaan. Branch `claude/funny-wozniak-fntq4h`, dari main `9a8c82f` (sudah memuat Sesi 2), di PR #24 (draf).

**Status:** kode dan tes selesai. Lokal (Chromium) semuanya lulus: `check`, `lint`, 1.092 tes unit, `build`, dan 432 tes Playwright. Hasil CI ada di [bagian CI](#ci).

**Cakupan:** HOME-01, HOME-02, HOME-03, HOME-04 (frame pertama, diam), HOME-09 sampai HOME-13, HOME-15 (bagian yang sudah ada), HOME-22 (sisa), PRV-05, NAV-14 (sisi Home), NFR Performa.

**Tidak disentuh:** `src/routes/[lang=lang]/create/+page.svelte`, `src/lib/components/create/` (hanya `svgDataUri` diimpor dari `create/variants`), token di `src/app.css`, engine, pola, snapshot ENG-08, PRD, katalog, dan `docs/design-system/`. Versi engine tetap 1. Kunci kamus baru semuanya di dalam kelompok `home.*`.

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `356a304`, `a79c167` | `rencana.md` | Rencana sesi dan jawaban FaL | |
| `d2af726` | `src/lib/components/home/` (`Hero`, `HeroArt`, `DeviceFrame`, `Features`, `Faq`, `Footer`, `art.ts`), `[lang=lang]/+page.svelte`, `Icon.svelte`, `site.ts`, `vite.config.ts`, `app.d.ts`, `en.json`, `id.json`, `AGENTS.md` | Hero, mockup diam, Features, FAQ, footer, pengamat NAV-14, `LICENSE_URL`, tahun build, satu baris peta folder | HOME-01 sampai HOME-04, HOME-09 sampai HOME-13, HOME-15, HOME-22, PRV-05, NAV-14 |
| `ce4d73f` | `tests/navbar.e2e.ts`, `Hero.svelte` | Tes Sesi 2 mengikuti NAV-14 ([Tes Sesi 2 yang diubah](#tes-sesi-2-yang-diubah)); hero dikecualikan dari *scroll anchoring* | NAV-13, NAV-14 |
| `04a1006` | `Hero`, `Features`, `Faq`, `Footer` | Semua jarak dari token `space-*`; hero dirapatkan di ponsel pendek | HOME-03, THM-01 |
| `947876b` | `art.ts`, `tests/home-art.test.ts` | Unit gambar Home; `heroRatio()` yang tidak terpakai dihapus | HOME-04, HOME-09 |
| `81c298d` | `tests/home.e2e.ts`, `tests/navbar.e2e.ts` | 55 tes browser Home; satu tes Sesi 2 yang tidak stabil diperbaiki | semua ID di atas |
| `6c7dbd6` | `*.png` | Tangkapan layar | |
| `a4811bf` | `Hero`, `HeroArt`, `Features`, `Footer`, `tests/home.e2e.ts` | Temuan tinjauan independen ([Tinjauan](#tinjauan-independen)) | HOME-09, HOME-13, PRV-05 |
| `70b3cc6`, `799e06f` | `laporan.md`, `tests/navbar.e2e.ts` | Laporan; tes Back dan Forward mengklik Create di hero (CI WebKit) | NAV-05, NAV-14 |
| `04e4121` | `src/lib/inline/theme.js`, `Navbar.svelte`, `navbar.svelte.ts`, `Hero.svelte`, tes | Tombol Create navbar tersembunyi sejak cat pertama bila JavaScript aktif (keputusan FaL 1) | NAV-14 |

---

## Cara kerja

- **Hero.** `h1` memakai `home.heading` (sudah dirujuk tes Create), lalu subjudul dan dua tombol pop. Create menuju `/{lang}/create/`, Preview menuju `#preview`. Di bawah 1024 px pembungkus teks memakai `display: contents` dan `order`, jadi urutan tampil judul, subjudul, mockup, tombol, sedangkan urutan DOM dan fokus tetap judul, subjudul, tombol, mockup. Pojok Arcs (≥ 1024 px) memakai empat lingkaran berwarna engine.
- **Mockup.** `HeroArt` adalah satu `role="img"` berlabel `home.hero.art`, berisi tujuh ornamen dan `DeviceFrame`. Posisi dalam `cqw` diambil dari papan dalam keadaan diam, dan panggung 3D diam di sudut miringnya (jawaban 4). Wallpaper adalah `render()` Arcs seed 7, 4 lapis, `ios-63`, dengan palet contoh Home di latar `fdf6e3` (jawaban 1). Versi Terang dan Gelap sama-sama ada di HTML prerender sebagai `<img>` data URI, dan CSS menampilkan yang sesuai `data-theme`, jadi tidak berkedip. Bingkai (PRV-05) bersudut membulat, bertepi 4 px, berbayangan keras, dengan titik kamera bulat (jawaban 2), dan tanpa jam (jawaban 3).
- **NAV-14.** `theme.js`, skrip inline yang sudah ada, memasang `data-js` di `<html>` sebelum cat pertama. Bila penanda itu ada, CSS navbar menyembunyikan tombol Create Home selama tombol itu belum diberi `data-create-shown`. `IntersectionObserver` pada baris tombol hero, dengan `rootMargin` atas setinggi navbar, mengisi `navbar.createShown`, yang menampilkan tombol navbar bila baris tombol hero tidak terlihat penuh. Tanpa JavaScript penanda tidak terpasang, jadi tombol navbar tetap tampil. HTML prerender tidak memuat `data-js` maupun `data-create-shown`; hash CSP `theme.js` dihitung ulang otomatis saat build (keputusan FaL 1).
- **Features.** Tiga butir bergaris atas 4 px, masing-masing dengan gambar kecil dua versi (warna dari engine) dan teks muted. Kisinya 3, 2, lalu 1 kolom (titik patah 1023 dan 640 px). Tidak ada tautan, hover, atau bayangan.
- **FAQ.** Enam `<details>`, yang pertama terbuka (jawaban 5), dengan panah `chevron` bergaris 3 px dan tinggi minimal satu layar di bawah navbar.
- **Footer.** Bidang terbalik di luar `<main>`, berisi "© {tahun build} Falette. Dibuat oleh FaL." dan satu tautan "Lisensi MIT" (jawaban 7).

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 galat, 0 peringatan |
| `npm run lint` | lulus |
| `npm test` | 33 berkas, 1.092 tes lulus |
| `npm run build` | berhasil |
| `npx playwright test` (Chromium, konfigurasi lokal dengan Chromium bawaan container) | 432 lulus (setelah penanda `data-js`) |
| Tes Home, navbar, dan menu bahasa diulang 3× (`--repeat-each 3`) | 474 lulus |
| Tes urutan Tab navbar diulang 15× | 15 lulus |

- **Anggaran JS awal Home:** 54.593 B gzip, batasnya 100 KB. Di main 44.753 B; selisih sekitar 10 KB berasal dari engine dan pola Arcs yang ikut dimuat untuk hidrasi. Create: 57.978 B.
- **Tes baru `tests/home-art.test.ts`** (10 tes): wallpaper mockup sama dengan `render()` untuk config yang sama dan tetap sama di dua panggilan, tanpa `style`, varian Terang dan Gelap berbeda, warna pojok dan Features ada di wallpaper, dan strip palet adalah Senja.
- **Tes baru `tests/home.e2e.ts`** (55 tes): landmark dan tautan lewati; teks dan `href` hero dalam kedua bahasa; urutan DOM; satu layar penuh di delapan ukuran × dua bahasa; susunan satu atau dua kolom; headline 44 px di bawah 380 px; mockup 170 dan 220 px; NAV-14 di 1280 × 800, 320 × 568, 844 × 390, dan tanpa JS; Features (teks, judul English di `/id/`, tanpa tautan dan bayangan, 3/2/1 kolom); FAQ (teks, yang pertama terbuka, Enter dan Spasi, tanpa kotak); footer (teks, tahun, tautan, padding 28/32, kontras ≥ 4,5:1 kedua tema, tata letak satu baris dan turun); `scroll-margin-top` dan `/en/#faq`; tinggi minimal FAQ; tanpa scroll horizontal; kedua SVG di HTML mentah; pertukaran tema; dan bingkai device. axe untuk `/en/` dan `/id/` di kedua tema sudah ada di `tests/a11y.e2e.ts`, dan lulus.

### Tes Sesi 2 yang diubah

Penyebab utamanya: tombol Create navbar kini tersembunyi di layar pertama Home, dan hero serta footer punya elemen bernama "Preview" dan `.name`. Maksud tiap tes kupertahankan.

| Tes | Perubahan |
| --- | --- |
| Urutan Tab di bar desktop | Kini memeriksa dua keadaan: di layar pertama Create navbar dilewati dan Tab lanjut ke Create hero, lalu setelah digulir urutannya kembali seperti semula (kunjungan baru, bukan `reload`, karena `reload` memulihkan posisi gulir dan membuat tes tidak stabil) |
| Jarak antarkontrol 1280 px dan 930 px, tombol pop di kiri Preview, cincin fokus 9 kontrol, *offset* cincin Create | Menggulir melewati hero dulu (`showCreate`). Tes 930 px dan cincin 9 kontrol sebelumnya tetap lulus, tetapi tanpa Create; kini Create ikut diperiksa lagi |
| Back dan Forward menutup panel | Mengklik Create di hero, bukan tautan Create mana saja (temuan CI WebKit) |
| Tombol yang disembunyikan manual | Menggulir dulu, supaya keadaan "sebelum" memang memuat Create |
| Bar Home muat di semua lebar | Digulir ke akhir halaman dulu, tempat tombol hero tidak terlihat di semua lebar |
| `.name` dan `getByRole('link', { name: 'Preview' })` | Dibatasi ke `nav` |
| Menu bahasa: posisi gulir tetap | Tidak diubah. Yang diperbaiki kodenya: hero diberi `overflow-anchor: none`, karena browser memilih elemen di dalam hero sebagai jangkar dan menggeser gulir 40 px saat judul ID lebih pendek |

### Tinjauan independen

Empat peninjau (PRD, design system, tes, aksesibilitas) bekerja terpisah, lalu setiap temuan dicoba dibantah oleh pemeriksa lain. Empat dari sebelas temuan bertahan dan sudah diperbaiki di `a4811bf`:

1. Padding footer 32 px di atas, padahal design system meminta 28 px atas dan 32 px bawah. Kini `calc(var(--space-6) - var(--space-1))` di atas.
2. Pojok Arcs dan ornamen hero memakai `forced-color-adjust: none`, padahal implementation.md hanya mengizinkannya di tempat warna adalah isinya. Kini hanya bingkai wallpaper yang memakainya.
3. Selektor `.anchor` di aturan `.dot, .anchor` tidak pernah berlaku. Sudah dihapus.
4. Tes bayangan bingkai device lolos juga untuk bayangan kabur. Kini blur diperiksa harus 0.

Temuan yang dibantah: ukuran mockup ponsel mendatar ≤ 640 px (mengikuti implementation.md), radius dan bayangan bingkai dalam `cqw` (bingkai ponsel adalah pengecualian di README, dan semua bentuk di area gambar memakai `cqw`), `aria-expanded` di FAQ (`<details>` bawaan sudah memberi status itu), `lang="en"` pada judul Features (keputusan seluruh situs, bukan sesi ini), dan tiga dugaan tes tidak stabil yang tidak terbukti.

---

## CI

- `81c298d`: `verify` hijau; kedua job e2e dibatalkan oleh push berikutnya.
- `6c7dbd6`: `verify` dan `e2e-chromium` hijau; `e2e-firefox-webkit` dibatalkan oleh push berikutnya.
- `70b3cc6`: `verify` dan `e2e-chromium` hijau. `e2e-firefox-webkit`: 853 lulus, 1 gagal di WebKit, yaitu tes Sesi 2 "Back and Forward close it" (`navbar.e2e.ts`). Tes itu mencari tautan "Create" di Home tanpa batasan; di WebKit tombol Create navbar belum disembunyikan pengamat saat tes mencarinya, jadi ada dua tautan dan *strict mode* gagal. Diperbaiki di commit berikutnya dengan mencari Create di hero. Semua tes Home baru lulus di Firefox dan WebKit.
- `799e06f`: `verify` dan `e2e-chromium` hijau. `e2e-firefox-webkit`: 853 lulus, 1 gagal di WebKit, yaitu tes urutan Tab bar desktop: Tab pertama sampai ke Create navbar karena pengamat hero belum berjalan. Ini jendela waktu yang ditutup penanda `data-js` ([NAV-14](#nav-14-tombol-create-navbar-saat-dimuat)).
- `dced445` (run terakhir): `verify` dan `e2e-chromium` hijau, dan `e2e-firefox-webkit` lulus dengan 862 tes.

---

## Tangkapan layar

Versi Indonesia, `reducedMotion: 'reduce'`, diambil sebelum `a4811bf` (padding atas footer masih 32 px; selain itu sama).

| | Terang | Gelap |
| --- | --- | --- |
| 1280 × 800 | ![](home-1280x800-light.png) | ![](home-1280x800-dark.png) |
| 390 × 844 | ![](home-390x844-light.png) | ![](home-390x844-dark.png) |

Halaman penuh: [1280 terang](home-1280x800-light-full.png), [1280 gelap](home-1280x800-dark-full.png), [390 terang](home-390x844-light-full.png), [390 gelap](home-390x844-dark-full.png).

**Varian Gelap mockup dari engine (jawaban 1):** latarnya cokelat gelap (`fdf6e3` digelapkan engine ke L 0,24), bukan biru malam `#15121f` seperti papan, dan cincin terdalam ungu muda. Latar mockup terang juga tidak sama persis dengan `color-paper`, karena engine mengunci terang latar di L 0,954. FaL memilih membiarkan hasil engine ini (keputusan 3A).

---

## Keputusan FaL

Kedelapan jawaban di [rencana](rencana.md#keputusan-fal) dijalankan apa adanya. Setelah laporan pertama, FaL memutuskan:

1. Usulan 8d dikerjakan di PR ini ([bagian berikut](#nav-14-tombol-create-navbar-saat-dimuat)).
2. Jarak hero di ponsel pendek disetujui seperti yang sudah dikerjakan.
3. Varian Gelap mockup: A, biarkan hasil engine dengan latar `fdf6e3`. Tangkapan layar tidak berubah.
4. Pembulatan jarak ke token terdekat diterima.

## NAV-14: tombol Create navbar saat dimuat

Lama tombol Create navbar terlihat setelah *first contentful paint* di 1280 × 800, lima kali per kondisi, sebelum dan sesudah penanda `data-js`:

| Kondisi | Sebelum (ms) | Sesudah (ms) |
| --- | --- | --- |
| Tanpa perlambatan | 25, 45, 43, 28, 37 | 0, 0, 0, 0, 0 |
| CPU 4× lebih lambat | 153, 346, 218, 277, 267 | 0, 0, 0, 0, 0 |
| CPU 4× dan jaringan 4G | 695, 690, 683, 690, 609 | 0, 0, 0, 0, 0 |

"Sesudah" diukur per frame (`requestAnimationFrame`) dari sebelum cat pertama sampai 6 detik: tombol tidak pernah `visible` di layar pertama.

Akibat yang sudah diperkirakan di usulan: di layar yang tombol hero-nya tidak terlihat penuh, tombol navbar baru muncul setelah pengamat hero berjalan. Di 320 × 568, waktu dari *first contentful paint* sampai tombol navbar tampil:

| Kondisi | ms |
| --- | --- |
| Tanpa perlambatan | 40, 54, 38, 32, 37 |
| CPU 4× lebih lambat | 188, 180, 263, 248, 182 |
| CPU 4× dan jaringan 4G | 715, 720, 750, 708, 710 |

Tes baru di `tests/home.e2e.ts`: HTML prerender tanpa `data-js` dan `data-create-shown`; dengan skrip inline berjalan tetapi modul aplikasi diblokir, tombol tersembunyi di 1280 × 800 dan 320 × 568; setelah halaman berjalan di 320 × 568 tombol tampil; tanpa JavaScript tombol tampil. `tests/inline-scripts.test.ts` menguji `theme.js` memasang `data-js`. Dua tes Sesi 2 mengikuti nama atribut baru (`data-create-shown`).

Kegagalan WebKit pada tes urutan Tab di CI `799e06f` ([CI](#ci)) adalah jendela waktu yang sama: tombol navbar masih bisa difokus sebelum pengamat berjalan. Dengan penanda ini tombol tersembunyi sejak awal, jadi jendela itu tertutup.

## Perubahan setelah rencana

- **Jarak hero di ponsel pendek (HOME-03).** Sebelumnya hero 360 × 640 versi ID lebih 2 px, dan versi EN (judul empat baris) lebih 45 px sehingga tombol hero di luar layar. Di layar ≤ 640 px lebar dan ≤ 740 px tinggi, jarak antarbagian dan padding hero kini `space-4` dan margin atas mockup serta tombol 0. Kini judul, mockup, dan kedua tombol muat di 360 × 640, 375 × 667, dan 390 × 700 dalam kedua bahasa (diuji). Alternatif yang tidak kupilih: memperkecil headline EN di bawah 2,75rem, yang menyimpang dari HOME-03.
- **Token jarak.** Nilai papan (28, 40, 20, 12 px) diganti token terdekat, karena README mewajibkan `space-1` sampai `space-9`: padding hero `space-6`, celah teks `space-5`, celah tombol `space-5`, margin mockup `space-3`, judul section ke isi `space-6`, garis atas Features ke isi `space-5`. Satu-satunya nilai di luar skala adalah padding atas footer 28 px, ditulis sebagai `calc()` dari token.

## Penyimpangan dan catatan

- Nama berkas `art.ts`, bukan `mockup.ts` seperti di rencana, karena berkas itu juga memberi warna pojok Arcs dan Features. Unitnya `tests/home-art.test.ts`.
- `svgDataUri` diimpor dari `src/lib/components/create/variants.ts` (tidak diubah), supaya tidak ada salinan.
- Cincin fokus tautan footer memakai `currentColor`, karena `color-focus` terlalu pudar di footer putih tema gelap. Ini sejalan dengan aturan `color-on-field` di bidang warna.
- Tautan footer diberi `rel="external"`, supaya aturan lint `svelte/no-navigation-without-resolve` tidak berlaku untuk tautan ke luar situs.
- Jarak huruf nama di footer -0.02em (README, sama dengan navbar), bukan -0.01em seperti papan.
- Pojok Arcs digeser 64 px ke luar sudut (nilai papan); itu posisi ornamen, bukan jarak tata letak.
- Tautan Preview dan Patterns serta tombol Preview hero menunjuk id yang belum ada; `preview` dan `patterns` tetap di `pendingIds` (usulan 3a).

## Catatan untuk sesi lain

- **Sesi 12:** jam dan tanggal di mockup (jawaban 3), pergantian frame, dan section Preview yang menghapus `preview` dari `pendingIds`. `DeviceFrame` siap dipakai ulang. Lapisan hero ke Preview (HOME-20) ikut di sana (usulan 3b).
- Hero berisi `overflow-anchor: none`. Bila HOME-21 (gerak gulir) menambah transform di hero, perilaku gulir saat ganti bahasa tetap diuji oleh `language-menu.e2e.ts`.

## Belum diuji

- Firefox dan WebKit hanya di CI (lihat [CI](#ci)).
- `100svh` dengan bilah browser asli di Safari iOS dan Chrome Android, serta mode warna paksa di Windows: hanya bisa dicek FaL di perangkat.
- Link Preview Vercel tidak bisa kuakses dari container. Hasilnya baru kucatat bila FaL menempelkan keluaran `curl` atau tangkapan layar.
