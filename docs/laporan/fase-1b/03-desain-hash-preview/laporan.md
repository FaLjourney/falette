# Sesi 3: Desain, hash, dan preview dasar — laporan

Sesi 3 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban 1–12. Branch `claude/zen-clarke-i3wndr`, dari main `d843fdc`, di PR [#21](https://github.com/FaLjourney/falette/pull/21) (draft).

**Status:** kode dan tes selesai. `check`, `lint`, dan tes unit lulus, `build` berhasil, dan tes Playwright Chromium lulus (253 dari 253). Ketiga job CI (`verify`, `e2e-chromium`, `e2e-firefox-webkit`) hijau pada `747b1fd`, commit kode terakhir: Firefox dan WebKit lulus 506 dari 506 tes ([bagian CI](#ci)).

PR tetap draft sampai ketiga job hijau di commit terakhir. Setelah itu FaL yang menandainya siap dan menggabungkannya. Bila PR [#22](https://github.com/FaLjourney/falette/pull/22) digabung lebih dulu, FaL meminta rebase ke main.

**Yang masih tersisa:**

1. Pemuatan modul pola yang gagal membuat Create tetap berupa kerangka kosong, tanpa pesan ([jawaban 11](#jawaban-fal-yang-diminta-dicatat)). Tetap hal terbuka: teksnya menyusul lewat PRD, bukan di sesi ini.
2. Keterangan Terang dan Gelap memakai `12px`, sedangkan design system menyebut `0.75rem` ([catatan 4](#penyimpangan-dan-catatan)).
3. Di WebKit, tes mode warna paksa tidak lagi memeriksa CSS bingkai, karena Safari belum mendukung `forced-color-adjust` ([CI](#tes-mode-warna-paksa-di-webkit-747b1fd-keputusan-fal)). Pemeriksaan CSS-nya hanya efektif di Chromium dan Firefox.

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `83ebaeb`, `15bb0f2`, `99c0aab`, `31442a7` | `rencana.md`, `palet-*.png` | Rencana sesi, revisi setelah review, catatan Sesi 2, dan jawaban FaL | |
| `f77a9b2` | `src/lib/palettes/curated.ts`, `en.json`, `id.json` | 12 palet terkurasi dan namanya | COL-01 |
| `e4857de` | `src/lib/patterns/index.ts` | Daftar pola ringan dan pemuat modul pola | ENG-03, ENG-10 (bagian ringan) |
| `23c9a74` | `src/lib/presets/detect.ts` | Deteksi ukuran layar | DEV-03 |
| `4be3fc5` | `src/lib/components/create/*`, `create/+page.svelte` | State desain, hash, preview, kotak pemberitahuan, penjadwal render | SHR-01, SHR-03, MODE-01, DEV-05, ENG-07 |
| `393031c` | `AGENTS.md` | Dua baris peta folder: `palettes/` dan `components/create/` | Jawaban 3 rencana induk |
| `3d42d48` | `tests/` | Tes unit untuk semua modul di atas (9 file) | |
| `c85dac9` | `tests/create-state.e2e.ts` | Tes browser pertama | |
| `67fc87d` | `tests/site.e2e.ts` | Dua pernyataan redirect Sesi 1 dilonggarkan ([catatan 1](#penyimpangan-dan-catatan)) | NAV-10, SHR-01 |
| `7c4557d` | `layar-*.png` | Empat tangkapan layar | |
| `10d10c2` | `design.svelte.ts`, `create/+page.svelte`, tes | Penulisan hash ditahan selama navigasi ke URL lain, lalu hash dicek ulang ([Navigasi ke URL lain](#navigasi-ke-url-lain)) | SHR-01 |
| `e655484` | `LinkNotice.svelte`, `Preview.svelte`, halaman Create, dua komentar | Kotak pemberitahuan dengan teks besar, urutan pemberitahuan, cincin fokus, properti warna sela | SHR-03, DEV-05 |
| `282c89b` | `tests/` | Tes browser untuk navigasi dan kotak pemberitahuan, tes unit diperkuat | SHR-01, SHR-03, COL-01, MODE-01, ENG-07 |
| `545145b` | `tests/create-state.e2e.ts` | Tiga tes yang membaca ukuran terdeteksi diberi layar 1280 × 720 sendiri (gagal di Firefox CI) | DEV-03, SHR-01 |
| `ae53fc9` | `layar-pemberitahuan.png` | Tangkapan layar kotak pemberitahuan diambil ulang dengan urutan baru | SHR-03 |
| `2239e77` | `laporan.md` | Laporan pertama | |
| `747b1fd` | `tests/create-state.e2e.ts` | Pernyataan `forced-color-adjust` hanya dibuat bila browser mengenal propertinya (keputusan FaL) | DEV-05, MODE-03 |
| Commit laporan terakhir | `laporan.md` | Laporan ini, diperbarui dengan keputusan FaL dan hasil run `747b1fd` | |

Yang tidak disentuh: engine, modul pola, kode ekspor, kode link berbagi (hanya dipakai), preset (hanya `detect.ts` ditambah), snapshot ENG-08, PRD, katalog, `src/app.css`, layout bahasa, dan navbar. `git diff --name-only d843fdc...HEAD` di luar `docs/` hanya memuat file yang ada di tabel di atas. Versi engine tetap 1.

---

## Cara kerja

**Alur muat.**

1. HTML prerender berisi kerangka: `<main id="main" tabindex="-1">`, `<h1>` tersembunyi, dan section Preview kosong setinggi `70dvh` dengan `aria-busy="true"`. Tanpa atribut `style` (T2).
2. Setelah mount, `init()` memuat keempat modul pola, membaca `location.hash` dengan `readLink`, lalu `completeDesign` mengisi kunci yang hilang dengan nilai awal Lampiran B: Arcs, seed acak 1–99999, palet Senja, `bg=auto`, `m=pair`, ukuran dari deteksi layar, dan parameter bawaan pola.
3. Hash lengkap ditulis ke URL, lalu Create mulai mendengarkan `hashchange`.

**Menulis dan membaca hash (SHR-01).**

- Penulisan memakai `goto('#…', { shallow: true, replace: true, reset: false })`. Riwayat tidak bertambah, dan fokus serta posisi gulir tidak disentuh. Create tidak memanggil `history.replaceState` langsung.
- Satu-satunya `goto` ini diberi `eslint-disable-next-line svelte/no-navigation-without-resolve` dengan alasannya (`design.svelte.ts:41`; [jawaban 10](#jawaban-fal-yang-diminta-dicatat)).
- Hash dibaca dari `location.hash`, bukan `page.url`, karena navigasi dangkal tidak mengubah `page.url` (kontrak dengan Sesi 2).
- Hash yang berubah tanpa ditulis Create (menempel link lain, tombol mundur) memuat desain baru. Hash tanpa kunci desain (`#main`, `#faq`) bukan link desain: desain tetap dan hash desainnya ditulis ulang.
- `#v=2` saja adalah link desain: ia memuat nilai awal dan menampilkan pemberitahuan versi.
- `update(patch)` menghitung hash dari hasil gabungan lebih dulu. Bila gagal (mis. pola tidak dikenal), ia melempar galat dan desain dan URL tidak berubah. Belum ada pemanggilnya di `src/`; Sesi 4 akan memakainya untuk Acak.

### Navigasi ke URL lain

Review independen menemukan dua hal yang sama sumbernya. Penulisan hash adalah navigasi dangkal, dan di SvelteKit 3.0.1 navigasi dangkal mengambil alih navigasi lain yang sedang berjalan.

- **Tautan ke `/{lang}/create/` tanpa hash saat Create terbuka** memakai `pushState` dan tidak memicu `hashchange`. Hash di URL hilang, desain di layar tetap, dan memuat ulang memberi desain acak baru. Dikonfirmasi oleh tiga pemeriksa skeptis (satu lagi menyanggah, lihat [Review independen](#review-independen)) dan oleh probeku sendiri.
- **Klik tautan saat modul pola masih dimuat:** penulisan hash pertama `init()` menggantikan navigasi yang sedang berjalan, dan kliknya hilang diam-diam. Klaim reviewer bahwa klik itu berubah menjadi muat ulang halaman penuh keliru: pemeriksa skeptis menunjukkan buktinya artefak tes, karena file yang ditunda adalah kamus bahasa, bukan modul pola. Yang nyata adalah klik yang hilang.

Perbaikannya (`10d10c2`): halaman Create memanggil `designState.hold()` di `beforeNavigate` untuk navigasi non-dangkal, dan melepasnya saat `navigation.complete` selesai, berhasil atau ditolak. Selama ditahan, penulisan hash dicatat saja. Begitu semua tahanan lepas, state menulis hash yang tertunda, atau bila tidak ada, membaca `location.hash` dan menyinkronkannya (`sync()`).

`navigating` tidak bisa dipakai sebagai penjaga, karena SvelteKit baru mengosongkannya setelah callback `afterNavigate`. Perbaikan ini dijaga 3 tes browser. Uji mutasi: pada build tanpa `hold()`, ketiganya gagal.

**Pemberitahuan link (SHR-03, Lampiran B).** State menyimpan jenisnya (`'unknown-pattern'`, `'version'`), bukan teksnya, jadi kotak yang terbuka ikut berganti bahasa. Urutannya tetap: pola tak dikenal lebih dulu, lalu versi. Bila keduanya berlaku, satu kotak berisi dua kalimat dengan satu tombol Tutup. Hash ditulis ulang dengan `p=arcs` dan `v=1`, jadi memuat ulang tidak menampilkannya lagi. Setelah Tutup, fokus pindah ke `<main>`.

**Deteksi device (DEV-03, U1).** `detectDevice(screen, devicePixelRatio, coarsePointer)`:

- Ukuran = tiap sisi layar × `devicePixelRatio`, dibulatkan dan dipotong ke 320–7680 supaya `writeLink` tidak menolaknya.
- Di layar sentuh (`matchMedia('(pointer: coarse)')`) sisi pendek menjadi lebar.
- Preset cocok bila untuk kedua sisinya `100 × |selisih| ≤ sisi preset` (bilangan bulat, tanpa galat desimal).
- Bila tidak ada yang cocok, hasilnya `w` dan `h` ("Layar ini").
- State menyimpan `detected` untuk label "Terdeteksi" di Sesi 7.

**Preview (DEV-05, MODE-01).**

- Kedua varian dirender dari seed dan komposisi yang sama dan ditampilkan sebagai `<img>` dengan data URI dari string SVG yang sama dengan ekspor. CSP mengizinkannya.
- Gambar memakai rasio persis ukuran hasil, tanpa direntangkan. Bingkai 4 px dan sela 2 px dipasang.
- `chooseArrangement` memilih kiri-kanan atau atas-bawah, yang membuat kedua gambar lebih besar (MODE-03). Bila persis sama besar: lanskap bertumpuk, potret berdampingan (jawaban 5). Tampilan sementara selalu Berdampingan, dan `m` dibaca dan ditulis ulang apa adanya.
- Rumus ukuran ada di `layout.ts` dan di CSS (`cqw` dan `cqh`). Sebuah tes e2e memeriksa keduanya sepakat dalam 1 px. Sela antarubin dibaca dari token `--space-7` (`48px`) lewat `getComputedStyle`; asumsi satuan px dijaga tes yang sama.
- Panggung `70dvh` (jawaban 4).

**Palet (COL-01).** 12 palet dengan ID permanen, HEX versi terang, dan latar (`auto` untuk sembilan, HEX manual untuk Fajar, Malam, dan Kelopak). Senja memakai `81b29a f2cc8f e07a5f 3d405b` dengan Latar Otomatis (jawaban 6). Sebelas lainnya dan semua nama English tidak berubah dari rencana.

**ENG-07.** Banyak `schedule()` dalam satu frame menjadi satu render lewat `requestAnimationFrame`. Tiap render dicatat dengan `performance.measure('falette:render')`, dan entri dibersihkan bila sudah mencapai 200.

**Pindah bahasa.** Pemilih bahasa Sesi 2 memakai `goto` biasa, jadi komponen dipakai ulang dan `onMount` tidak berjalan lagi. Hash, desain, seed, dan render tidak berubah. Semua `t()` ada di templat atau `$derived`, jadi alt gambar, keterangan, dan kotak pemberitahuan yang sedang terbuka berganti bahasa.

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 error, 0 peringatan (448 file) |
| `npm run lint` | Bersih (Prettier dan ESLint) |
| `npm run test:unit -- --run` | 947 tes di 32 file lulus (296 baru). Snapshot ENG-08 tidak berubah. |
| Tes Playwright, Chromium | 253 tes lulus (166 baru; 87 sudah ada di `d843fdc`) |
| `npm run build` | Berhasil, 7 halaman |

**Catatan `npm test` di container ini.** Skrip `npm test` menjalankan Playwright dengan konfigurasi repositori, yang mencari `chrome-headless-shell` r1248. Container hanya punya Chromium r1243, jadi `npm test` gagal di bagian e2e sebelum satu tes pun jalan. Tes unit di skrip itu lulus. Tes Playwright kujalankan dengan konfigurasi lokal (`previews/pw.local.config.ts`, tidak ikut git) yang menunjuk `/opt/pw-browsers/chromium`, dan CI memakai konfigurasi aslinya (`e2e-chromium` hijau). Firefox dan WebKit tidak ada di container, jadi hanya CI yang menjalankannya.

Tes baru:

| File | Jumlah | Isi |
| --- | --- | --- |
| `tests/detect.test.ts` | 38 | Tiap preset dikenali dari ukurannya, contoh perangkat, batas 1%, pemotongan 320–7680, hasil selalu diterima `writeLink` |
| `tests/palettes.test.ts` | 21 | 12 palet dengan warna, urutan slot, dan latar yang disetujui; nama di kedua kamus; `resolveColors` untuk 1–12 warna tanpa tanda "terlalu mirip" |
| `tests/patterns/list.test.ts` | 10 | `PATTERN_LIST` sama dengan modul |
| `tests/create/complete.test.ts` | 24 | Pengisian nilai awal, `hasDesignKeys` |
| `tests/create/seed.test.ts` | 12 | Seed 1–99999, tidak sama dengan sebelumnya |
| `tests/create/variants.test.ts` | 45 | MODE-01 untuk tiap `m` dan tiap pola |
| `tests/create/layout.test.ts` | 38 | `chooseArrangement` termasuk seri; konstanta yang dipasang ke CSS |
| `tests/create/frame-scheduler.test.ts` | 19 | Satu render per frame; pembersihan entri hanya milik sendiri |
| `tests/create/design-state.test.ts` | 89 | Alur muat, hash, pemberitahuan, `update`, `hold`, deteksi layar, state terpisah per kunjungan |
| `tests/create-state.e2e.ts` | 166 | Hash dan riwayat (T3), pemberitahuan, navigasi, preview dan rasio gambar, tata letak di banyak lebar, tanpa scroll horizontal, axe, mode warna paksa |

**T3 (hash milik Create).** Tes membungkus `history.replaceState` dan mencatat `scrollY`, `document.activeElement`, `history.length`, dan jumlah render sebelum dan sesudah tiap pemanggilan oleh Create: penulisan awal, penulisan ulang setelah `#main` dengan halaman bisa digulir dan tombol Tutup berfokus, dan penulisan ulang setelah menempel hash lain. Hasilnya: riwayat tidak bertambah, argumen pertama tiap pemanggilan bukan `null`, fokus dan gulir tidak berubah, dan render bertambah tepat sekali untuk desain yang dimuat ulang dan nol kali untuk hash tanpa kunci desain.

**Pindah bahasa dan tombol Kembali.** Tes memindahkan Create dari `/id/create/#…` (dengan kotak pemberitahuan terbuka) ke `/en/create/` lewat navigasi sisi klien: penanda pada `<h1>` bertahan, hash, `src` gambar, dan jumlah render sama, dan teks berganti ke Inggris. Satu tes memastikan Kembali dari Create sampai ke Home.

---

## Pengukuran

**JS awal** (gzip, semua `script` sampai jaringan diam, termasuk keempat modul pola yang dimuat setelah mount):

| Halaman | Sesi 3 | Sesi 1 | Batas |
| --- | --- | --- | --- |
| `/en/` | 38.547 B | 37.717 B | 100 KB |
| `/en/create/` | 50.606 B | 37.720 B | 200 KB |
| `/id/create/` | 50.579 B | | 200 KB |

Kenaikan Create ±12,9 KB berasal dari kode Create dan keempat modul pola. Kenaikan Home ±0,8 KB kemungkinan dari kamus yang bertambah (kunci Create dan palet ada di kamus yang sama); penyebabnya tidak kuukur terpisah. `budget.e2e.ts` lulus.

**ENG-07** (≤ 50 ms laptop, ≤ 100 ms ponsel). Yang diukur adalah `performance.measure('falette:render')`, yaitu satu render pasangan (kedua varian dan data URI-nya). Tiap kombinasi pola dan preset (4 × 6 perwakilan: `and-fhd20`, `ios-63`, `ipad-pro-13`, `mba-13`, `desk-uw`, `desk-5k`) diukur lima kali (seed 42–46), masing-masing render pertama setelah muat ulang halaman, jadi mesin JavaScript belum hangat. Chromium di container ini, dengan dan tanpa CPU diperlambat 4×. Angka di bawah adalah yang terburuk di antara keenam preset, dalam ms.

| Pola | CPU 1×: median / maks (kombinasi terlambat) | CPU 4×: median / maks (kombinasi terlambat) |
| --- | --- | --- |
| `arcs` | 0,6 / 1,5 (`and-fhd20`) | 3,1 / 10,5 (`and-fhd20`) |
| `hills` | 1,0 / 1,1 (`ipad-pro-13`) | 5,4 / 11,1 (`and-fhd20`) |
| `waves` | 1,5 / 1,6 (`desk-uw`) | 6,6 / 10,8 (`desk-uw`) |
| `gradient` | 1,0 / 1,2 (`ios-63`) | 6,0 / 7,9 (`desk-uw`) |

Yang paling lambat: 1,6 ms tanpa perlambatan dan 11,1 ms dengan perlambatan 4×, jauh di bawah 50 ms dan 100 ms. Batasannya:

- Lima kali per kombinasi, jadi "maks" adalah yang terbesar dari lima.
- Pengukuran tidak mencakup decode gambar dan penggambaran.
- Perlambatan 4× hanya perkiraan ponsel kelas menengah; ponsel asli belum diuji.
- Skrip pengukurnya ada di `previews/`, yang diabaikan git, jadi tidak ikut repositori.
- Pemeriksaan ENG-07 di CI tidak ada, karena runner CI tidak stabil untuk waktu.

---

## Review independen

Setelah kode selesai, lima pemeriksa terpisah membaca pohon kerja, masing-masing dengan satu sudut pandang: `spec` (PRD dan rencana), `rules` (AGENTS.md), `break` (mencoba merusak), `ui` (tampilan di browser), dan `tests` (kekuatan tes). Mereka menemukan 23 hal (satu di antaranya ditemukan dua lensa sekaligus). Temuan lalu diperiksa pemeriksa skeptis yang tugasnya menyanggah, dan temuan berlabel bug mendapat dua pemeriksa; 21 pemeriksaan selesai. Dua dimulai tanpa hasil (temuan `break` nomor 4, dan pemeriksa kedua untuk temuan `tests` pertama), dan lima temuan `tests` lainnya tidak sempat diperiksa, karena kuhentikan workflow-nya setelah triase. Aku menanganinya sendiri, dan itu tertulis di tabel.

| Lensa | Temuan | Hasil pemeriksaan | Yang kulakukan |
| --- | --- | --- | --- |
| spec dan break | Tautan ke `/create/` tanpa hash menghapus hash dan tak pernah ditulis ulang | Dikonfirmasi oleh tiga pemeriksa; satu menyanggah karena belum ada tautan di branch ini yang bisa memicunya (Sesi 2 akan menambahnya) | Diperbaiki di `10d10c2`, dengan tes unit dan 3 tes browser |
| break | Penulisan hash pertama menggantikan navigasi yang sedang berjalan, katanya jadi muat ulang penuh | Klaim muat ulang disanggah (artefak tes); efek sebenarnya, klik hilang | Diperbaiki dengan `hold()` yang sama |
| break | `update()` tidak atomik: desain berubah dulu, `writeLink` bisa melempar | Disanggah: tak ada pemanggil di `src/` | Kuperbaiki juga, karena murah: hash dihitung lebih dulu |
| break | `write()` memercayai `location.hash` padahal `goto` sebelumnya belum mendarat, dan tes memodelkan penulisan sinkron | Pemeriksaan tidak selesai | Kutangani di `publish()`: hash yang berbeda dari yang terakhir diserahkan ditulis walau bar masih menunjukkan hash lama. Tes unit dan e2e. |
| ui | Tombol Tutup keluar dari kotak dan halaman bergulir ke samping pada teks 200% | Dikonfirmasi oleh dua pemeriksa; satu mereproduksinya lewat ukuran font bawaan browser 32 px | Diperbaiki di `e655484` (`flex-wrap`, `min-inline-size`, `overflow-wrap`), dengan tes e2e |
| ui | Cincin fokus `<main>` setelah Tutup tampil sebagai satu garis biru | Disanggah: cincin diwajibkan design system dan fokus ke `<main>` ada di rencana | Cincin tidak dihapus; kugeser ke dalam (`outline-offset: -2px`). Diterima FaL ([catatan 5](#penyimpangan-dan-catatan)). |
| ui, rules | Keterangan Terang dan Gelap memakai `12px`, design system `0.75rem` | Disanggah: literal itu ada di rencana yang disetujui | Tidak diubah. Tindak lanjut di [catatan 4](#penyimpangan-dan-catatan). |
| spec | Sela bingkai tanpa properti warna lokal, padahal rencana menyebutnya | Dikonfirmasi (selisih kecil) | Diperbaiki: `--frame-gap-color` |
| spec | Tabel file di rencana tidak memuat `design-state.test.ts` dan perubahan `site.e2e.ts` | Disanggah sebagai cacat (rencana bukan tempat catatan itu) | `rencana.md` tidak diubah; keduanya tercatat di laporan ini |
| spec | Kalimat versi tampil sebelum kalimat pola tak dikenal | Disanggah: tidak ada teks yang menetapkan urutan | Kuubah ke urutan tetap (pola, lalu versi) |
| rules | Komentar `seed.ts` menyebut PAT-04 dan PAT-05 untuk rentang seed | Disanggah | Komentar kutulis ulang |
| rules | `DesignState` dan `RENDER_MEASURE` diekspor tanpa pemakai | Disanggah | Ekspor keduanya kuhapus. Getter `status` tetap, karena tes membacanya. |
| rules | Komentar penjadwal bilang yang "tertua" dihapus, padahal semua entri | Disanggah | Komentar kutulis ulang; efeknya untuk Sesi 4 ada di [catatan Sesi 4](#catatan-untuk-sesi-4-dan-seterusnya) |
| rules | Peta folder `AGENTS.md` tidak menyebut `detect.ts` | Disanggah: rencana membatasi dua baris, dan AGENTS.md tidak boleh diubah tanpa diminta | Tidak diubah |
| rules | Commit palet memuat teks lain dan commit Create besar | Disanggah | Riwayat tidak ditulis ulang |
| tests | Tes palet hanya mengunci warna Senja | Disanggah: sesuai cakupan yang disetujui | Kuperkuat: semua 12 palet dikunci (warna, urutan, latar) |
| tests | `layout.test.ts` tidak mengunci properti mana membawa nilai apa | Tidak selesai diperiksa | Kuperkuat |
| tests | Tes "link tanpa `s`" tak memeriksa seed yang dihasilkan | Tidak selesai diperiksa | Kuperkuat: seed `25000` dari fungsi acak 0,25 |
| tests | MODE-01 tidak diuji untuk `m=light` dan `m=dark` | Tidak selesai diperiksa | Kuperkuat: tiap `m` dan tiap pola |
| tests | Sambungan `coarsePointer` dari lingkungan ke deteksi tak diuji | Tidak selesai diperiksa | Ditambah 2 tes (layar sentuh dan bukan) |
| tests | Tes penjadwal menerima 200 atau 201 entri dan hanya melihat ukurannya sendiri | Tidak selesai diperiksa | Kuperkuat: jumlah pasti, dan hanya entri sendiri yang dibersihkan |

Catatan lain dari pemeriksa `tests` yang tidak kutindaklanjuti: menghapus penjaga `devicePixelRatio ≤ 0` atau memetakan sisi tak hingga ke 7680 tidak membuat tes gagal, tetapi rencana tidak mengatur perilaku itu; `complete.test.ts` selalu memberi default Arcs; dan dua tes di `layout.test.ts` ("hanya side atau stacked", "membesar saat panggung membesar") tidak bisa gagal secara berarti. Pemeriksa `ui` juga mencatat hal yang bukan temuan, dan semuanya sudah ada di [Hal terbuka](#hal-terbuka-dan-belum-diuji).

**Uji kekuatan tes.** Tes e2e navigasi mulanya lulus walau perbaikannya dibuang: satu mengecek hash sebelum navigasinya mendarat, dan satu mulai dari hash lengkap sehingga penulisan awal `init()` tidak berbuat apa-apa. Keduanya kuperbaiki (menunggu `history.length` bertambah, dan mulai dari URL kosong). Setelah itu build tanpa `hold()` gagal di ketiga tes.

---

## CI

| Run | Commit | `verify` | `e2e-chromium` | `e2e-firefox-webkit` (informasi) |
| --- | --- | --- | --- | --- |
| 1 | `393031c` | Lulus | Lulus | Gagal: 2 tes (172 lulus). Keduanya tes redirect Sesi 1 di `site.e2e.ts`, di Firefox. |
| 2 | `c85dac9` | Lulus | Gagal: dua tes redirect yang sama | Dibatalkan, digantikan run 3 |
| 3 | `67fc87d` | Dibatalkan | Dibatalkan | Dibatalkan, digantikan run 4 |
| 4 | `7c4557d` | Lulus | Lulus | Gagal: 4 tes (484 lulus), keempatnya tes baruku |
| 5 | `282c89b` | Lulus | Lulus | Gagal: 4 tes yang sama (502 lulus, 11,0 menit) |
| 6 | `ae53fc9` | Lulus | Lulus | Gagal: 1 tes (505 lulus, 10,9 menit), hanya tes WebKit mode warna paksa. Ketiga tes Firefox lulus. |
| 7 | `2239e77` (laporan pertama) | Lulus | Lulus | Gagal: tes WebKit yang sama (505 lulus, 7,5 menit) |
| 8 | `747b1fd` | Lulus | Lulus | **Lulus: 506 dari 506 tes (8,9 menit)** |

Workflow membatalkan run lama di branch yang sama. Commit `10d10c2` dan `e655484` didorong bersama `282c89b`, jadi tidak punya run sendiri. Commit laporan terakhir hanya menambah dokumen; CI-nya berjalan sendiri dan hasilnya kulaporkan di PR.

**Run 1 dan 2: dua tes redirect Sesi 1 (`67fc87d`).** `site.e2e.ts` punya dua tes yang membuka `/create/` dan memeriksa URL akhirnya persis sama dengan yang diharapkan: "browser in Indonesian › `/create/` keeps the query and hash" dan "browser in German › falls back to English". Sekarang Create menulis hash lengkap setelah dimuat, jadi URL persis itu berubah setelah halaman terhidrasi, dan hasilnya bergantung pada siapa yang lebih dulu (balapan). Aku melonggarkan keduanya menjadi pencocokan awalan URL (regex), tanpa mengubah maksudnya: bahasa dan query tetap diperiksa. Dua pernyataan itu milik Sesi 1, jadi aku mencatatnya di sini dan di [catatan 1](#penyimpangan-dan-catatan). Setelah itu lulus 30 dari 30 pengulangan lokal.

**Run 4 dan 5: empat tes baruku gagal di Firefox dan WebKit.**

| Browser | Tes | Penyebab | Keadaan |
| --- | --- | --- | --- |
| Firefox | `first load without a hash … writes every key with the starting values` | Mengharapkan `w=1280`, `h=720`, tetapi layar yang dilaporkan Firefox 1366 × 768. Chromium melaporkan viewport sebagai layarnya. Kodenya benar (DEV-03 membaca layar yang dilaporkan browser); asumsi tesnya yang keliru. | Diperbaiki di `545145b` |
| Firefox | `hash changes … a partial link is completed with the starting values and written back` | Sama | Diperbaiki di `545145b` |
| Firefox | `reading a link … an unknown d is missing, without a notice: the detected size` | Sama | Diperbaiki di `545145b` |
| WebKit | `layout of the preview … forced colors: the frame keeps its own colors, with a CanvasText line` | `getComputedStyle(frame).forcedColorAdjust` bernilai `undefined` di WebKit, jadi properti `forced-color-adjust` tampaknya tidak dikenal di build WebKit Playwright. Pernyataan `matchMedia('(forced-colors: active)')` sebelumnya lulus, jadi emulasinya bekerja. Penyebab lain belum kuperiksa. | Diperbaiki di `747b1fd` (keputusan FaL, lihat di bawah) |

**Perbaikan tiga tes Firefox.** Setiap blok `describe` yang bergantung pada layar bawaan memanggil `test.use({ screen: { width: 1280, height: 720 } })`. Tidak ada pernyataan yang berubah. Tes lain di file yang sama sudah memakai `screen` eksplisit dan lulus di Firefox. Karena Firefox tidak ada di container, kuperiksa lewat tiruan: Chromium dengan layar 1366 × 768 (`previews/pw.screen.config.ts`, tidak ikut git). Sebelum perbaikan ketiga tes gagal dengan angka yang sama persis dengan log CI; sesudahnya lulus, dan seluruh 166 tes file itu lulus di layar 1366 × 768 maupun 1280 × 720.

### Tes mode warna paksa di WebKit (`747b1fd`, keputusan FaL)

Tes ini gagal di WebKit karena `getComputedStyle(frame).forcedColorAdjust` bernilai `undefined`: Safari belum mendukung `forced-color-adjust`, dan build WebKit di CI memang tidak punya propertinya. Pernyataan `matchMedia('(forced-colors: active)')` sebelumnya lulus, jadi emulasi mode warna paksanya bekerja.

AGENTS.md melarang mengubah atau melewati tes supaya lulus, jadi aku menyerahkan pilihannya ke FaL. FaL memilih memeriksa fitur, bukan nama browser:

- Pernyataan `adjust` (`'none'`) hanya dibuat bila `CSS.supports('forced-color-adjust', 'none')` benar. Browser ditanya soal propertinya, bukan disebut namanya, jadi pernyataan itu berlaku sendiri begitu WebKit mendukungnya.
- Bila tidak dikenal, tes menambahkan anotasi `note` ("this browser does not support forced-color-adjust, so 'none' was not checked"), supaya terlihat di laporan Playwright bahwa pernyataan itu dilewati.
- Tiga pernyataan lain tetap berlaku di semua browser: mode warna paksa aktif, garis bingkai `CanvasText`, dan gambar termuat.
- Alasannya tertulis di komentar tes.

**Hasil.** Run 8 (`747b1fd`): Firefox dan WebKit lulus 506 dari 506 tes. Kodenya tidak berubah: `Preview.svelte` tetap menulis `forced-color-adjust: none` seperti di `implementation.md`, dan Chromium dan Firefox menjalankannya.

**Diperiksa di Chromium** (WebKit tidak ada di container):

1. Dengan CSS asli tes lulus.
2. Pada build tanpa `forced-color-adjust: none`, tes gagal dengan `Expected: "none"`, `Received: "auto"`. Jadi pernyataan itu tetap efektif di browser yang mendukung propertinya.
3. Dengan `CSS.supports` dipaksa menjawab `false` untuk properti itu (salinan tes sementara, sudah dihapus), tes lulus dan hanya pernyataan `adjust` yang dilewati.

**Akibatnya, dan ini perlu FaL tahu.** Pada percobaan tambahan, build tanpa aturan CSS bingkai sama sekali (tanpa `forced-color-adjust` dan tanpa `border-color: CanvasText`), dengan `CSS.supports` dipaksa `false`, tetap lulus. Sebabnya: dalam mode warna paksa browser sendiri memaksa warna garis ke `CanvasText`, jadi pernyataan garis itu benar dengan atau tanpa CSS halaman. Maka **di WebKit tes ini tidak lagi memeriksa CSS bingkai kita**; ia hanya memeriksa bahwa mode itu aktif, garisnya `CanvasText`, dan gambar termuat. Pemeriksaan CSS-nya efektif di Chromium dan Firefox saja, dan di WebKit baru berlaku lagi bila Safari mendukung `forced-color-adjust`.

---

## Jawaban FaL yang diminta dicatat

| No. | Jawaban FaL | Keadaan di kode dan laporan |
| --- | --- | --- |
| 1 | `matchMedia('(pointer: coarse)')`; catat belum diuji di perangkat nyata | Dipakai di `browserEnvironment`. **Belum diuji di perangkat nyata.** Hanya lewat emulasi `hasTouch` Playwright dan nilai yang disuntikkan ke unit. |
| 2 | Kotak polos, dua kalimat bila dua pemberitahuan, tanpa judul dan ikon; catat gayanya menyusul | Dipasang. **Gayanya menyusul saat komponen Notice dibangun.** Setelah rencana, PR [#23](https://github.com/FaLjourney/falette/pull/23) menaruh di design system bahwa pemberitahuan link adalah pesan peringatan `color-honey` dengan ikon, dan tombol Tutup bertepi 2 px. Dugaanku di rencana (peringatan) ternyata sama. Tombol Tutup sekarang bertepi 1 px dan tanpa keadaan hover atau tekan. |
| 3 | Hash tanpa kunci desain: desain tetap, hash ditulis ulang; entri riwayat sisa dari tautan lewati diterima | Dipasang dan diuji dengan `<a href="#main">` yang disisipkan tes. **Setiap klik tautan lewati meninggalkan satu entri riwayat dengan URL yang sama**, dan Kembali sekali tidak mengubah apa pun. Tautan lewati sungguhan dari Sesi 2 belum kuuji. |
| 4 | `70dvh`, selalu Berdampingan sampai Sesi 4 dan 8 | Dipasang |
| 5 | Aturan MODE-03; seri: lanskap bertumpuk, potret berdampingan | `chooseArrangement`, diuji di `layout.test.ts` |
| 6 | Senja empat warna, Latar Otomatis; sebelas palet lain dan nama English tetap | Dipasang; tabelnya sama dengan yang kemudian tertulis di design system lewat PR #23 |
| 7 | "Light", "Dark", dan dua alt yang memuat nama pola | Dipasang di kedua kamus |
| 8 | Sesi 2 menulis tautan lewati dan `id="main"` di Home; Sesi 3 memiliki `create/+page.svelte` | `<main id="main" tabindex="-1">` dan `<h1>` tersembunyi di Create |
| 9 | "Tanpa bingkai" di PRD berarti tanpa bodi device; bingkai 4 px dan sela 2 px dipasang, bayangan menunggu token Sesi 2 | Bingkai dan sela dipasang. **Bayangan belum dipasang.** Warna garis masih `--color-border-strong` (abu-abu), dan panggung `--color-surface`, sampai token Sesi 2 ada. |
| 10 | Satu `eslint-disable-next-line` untuk `goto` | `design.svelte.ts:41`, dengan alasannya di komentar. Tidak ada `eslint-disable` lain di kode baru. |
| 11 | Modul pola gagal dimuat: kerangka tanpa pesan; catat sebagai hal terbuka | **Dicatat sebagai hal terbuka: butuh teks dari PRD.** Create tetap berupa bingkai kosong, section tetap `aria-busy="true"`, dan tidak ada pesan galat. FaL, setelah membaca laporan: tetap hal terbuka, teksnya menyusul lewat PRD, bukan di sesi ini. |
| 12 | Kontrak Sesi 2 diterima | Dipakai: hash dibaca dari `location.hash`, dan callback navigasi Create mengabaikan navigasi dangkal. Pemilih bahasa Sesi 2 belum ada di main, jadi pindah bahasa diuji dengan `<a href>` yang disisipkan tes. |

---

## Tangkapan layar

Dari build lokal di Chromium, bukan dari link Preview. Senja empat warna, seed 42.

Desktop 1440 × 900, terang, English, Hills di `desk-fhd`:

![Create desktop, terang](layar-desktop-fhd.png)

Ultrawide 1440 × 900, terang, English, Waves di `desk-uw` (gambar lanskap, tampil kiri-kanan menurut aturan PRD):

![Create ultrawide, terang](layar-ultrawide.png)

Ponsel 390 × 844, gelap, Indonesia, Arcs di `ios-63`:

![Create ponsel, gelap, Indonesia](layar-ponsel-gelap-id.png)

Kedua pemberitahuan sekaligus (`p=zzz&v=2`), 1024 × 760, terang, Indonesia:

![Kotak pemberitahuan dengan dua kalimat](layar-pemberitahuan.png)

---

## Penyimpangan dan catatan

1. **Dua pernyataan di `tests/site.e2e.ts` berubah** (`67fc87d`), padahal itu tes Sesi 1 ([bagian CI](#ci)). Pemeriksa `tests` menilai pelonggaran itu "masuk akal tetapi lebih lemah". Ia tetap memeriksa bahasa dan query.
2. **Dua hal tidak ada di tabel file rencana:** `tests/create/design-state.test.ts` dan perubahan `tests/site.e2e.ts`. `rencana.md` tidak kuubah.
3. **Perubahan setelah rencana disetujui:** `hold()` dan `sync()` di `design.svelte.ts` serta `beforeNavigate` di halaman Create (ditemukan review), properti `--frame-gap-color`, dan urutan tetap pemberitahuan. Tidak ada yang mengubah keputusan 1–12.
4. **Keterangan Terang dan Gelap `12px`.** Rencana yang disetujui menulisnya sebagai literal, tetapi `tokens.json` menyebut token `label` (`0.75rem`), dan `px` tidak ikut ukuran teks. Kubiarkan. Yang menyusun ulang keterangan di Sesi 4 sebaiknya memakai tokennya.
5. **Cincin fokus `<main>`.** Setelah Tutup lewat keyboard, `<main>` selebar halaman menggambar cincin yang terpotong. Kugeser ke dalam dengan `outline-offset: -2px` di `create/+page.svelte`. Cincinnya tidak dihapus. Ini keputusanku; FaL menerimanya setelah membaca laporan.
6. **PR [#23](https://github.com/FaLjourney/falette/pull/23) masuk ke main setelah rencana ini**, hanya dokumen. Aku membaca selisihnya: palet, aturan seri susunan, kotak pemberitahuan satu pesan dua kalimat, dan fokus ke `<main>` sama dengan yang kubangun. Branch ini tidak kugabung dengan main (`git merge-tree` tidak menunjukkan konflik).
7. **Jumlah tes dasar.** Laporan Sesi 1 menulis 661 tes unit dan 101 tes Playwright. Di `d843fdc` aku mengukur 87 tes Playwright Chromium (`--list`) dan, dari selisih, 651 tes unit. Aku tidak bisa mencocokkan angka Sesi 1. Sesi ini tidak mengubah tes lain selain dua pernyataan di catatan 1.
8. **Contoh deteksi device adalah aritmetika dari rumus, bukan perangkat nyata.** Termasuk baris `1470 × 956 @2` (MacBook Air 13″ dengan resolusi bawaan macOS), yang jatuh ke "Layar ini", bukan `mba-13`. Hasilnya sah; rumus tidak kuubah.
9. **Pengumuman rute.** Di Chromium, elemen `#svelte-announcer` (`aria-live="assertive"`) berisi "Create · Falette" sekali setelah muat, baik dengan maupun tanpa hash di URL, karena penulisan hash pertama adalah navigasi dangkal. Penulisan berikutnya belum kuamati. Dengan pembaca layar nyata belum diuji.
10. **Skrip pengukuran dan tangkapan layar** (`previews/`) diabaikan git, jadi tidak ikut repositori.

---

## Hal terbuka dan belum diuji

**Butuh teks dari PRD (bukan di sesi ini):**

- Teks untuk modul pola yang gagal dimuat (jawaban 11).

**Belum diuji:**

- Perangkat nyata: deteksi layar sentuh, ukuran layar yang dilaporkan, dan penggambaran di Safari iOS dan Android.
- Pembaca layar: `aria-busy` yang tidak pernah hilang bila pola gagal dimuat, pengumuman rute di atas, dan kotak `role="alert"`.
- Tautan lewati dan pemilih bahasa Sesi 2 yang sungguhan; keduanya diganti `<a href>` sisipan di tes.
- Firefox dan WebKit di luar CI: tidak ada di container, jadi pemeriksa `ui` hanya menjalankan Chromium. Di CI, tes tata letak dan rasio gambar (yang memakai `cq` di dalam properti kustom) lulus di keduanya.
- Bayangan keras dan `--color-surface-sunken` (token Sesi 2). Garis bingkai sekarang abu-abu, bukan hitam dan putih seperti di design system.
- Perubahan tata letak saat kotak pemberitahuan muncul atau ditutup (panggung bergeser). Tidak ada syarat CLS di PRD atau design system, jadi tidak kuubah. Di layar ponsel dengan kotak terbuka, dasar panggung berada di bawah lipatan (693,6 px di 320 × 568).
- Pengaruh gulir: link yang ditempel dan mengubah ukuran wallpaper bisa menggeser gulir lewat scroll anchoring browser. Tes e2e mematikan `overflow-anchor` supaya mengukur penulisan Create saja.
- Gradient: id gradasi SVG berbeda antara varian terang dan gelap. Tes MODE-01 menyamarkan id sebelum membandingkan bentuknya.
- Ketahanan ENG-07 di ponsel nyata, dan di Firefox dan WebKit.
- CSS bingkai dalam mode warna paksa di WebKit: tidak terperiksa sampai Safari mendukung `forced-color-adjust` ([CI](#tes-mode-warna-paksa-di-webkit-747b1fd-keputusan-fal)).

---

## Catatan untuk Sesi 4 dan seterusnya

- **Acak** cukup memanggil `designState.update({ seed })`. Kasus T3 untuk penulisan akibat Acak belum ada; rencana induk perlu menambahkannya ke daftar uji Sesi 4 (butuh persetujuan FaL).
- **Entri `falette:render` tidak pernah melewati 200:** penjadwal membersihkannya begitu mencapai 200. Tes yang menghitung render lewat `getEntriesByName('falette:render').length` (seperti tes T3 di sini) tidak bisa memakainya sebagai penghitung yang terus naik setelah 200 render. Tes geser slider di Sesi 4 dan 5 perlu mencatat sendiri.
- **Batas `replaceState` di Safari** bisa kena saat slider digeser di Sesi 5, karena tiap perubahan menulis hash. Setahuku Safari membatasi sekitar 100 panggilan per 30 detik, tetapi angka itu dari ingatanku dan tidak kuverifikasi di sesi ini, dan belum diuji di Safari mana pun. Sesi 5 perlu memikirkan penulisan hash yang ditunda (debounce).
- **Tinggi panggung** `70dvh` diganti Sesi 4 dengan sisa tinggi layar setelah navbar dan panel ada. Pilihan susunan Berdampingan di Sesi 3 bisa berbeda dari hasil akhirnya, karena panggung sementara selebar halaman.
- **Properti kustom lokal** yang disiapkan untuk token Sesi 2: `--frame-gap-color` di `Preview.svelte` (pengganti `--color-surface-sunken`, satu baris). Ruang bayangan 8 px sudah dikurangkan dari lebar ubin.
- **`m`** tetap dibaca dan ditulis kembali apa adanya, tetapi tampilan selalu `pair` sampai Sesi 8.
- **Getter `status`** di state hanya dibaca tes. Sesi yang menambah pesan galat pemuatan pola akan memakainya.
- **Baris peta folder `AGENTS.md`** untuk `src/lib/presets/` belum menyebut `detect.ts`. Aku tidak menambahnya karena rencana membatasi perubahan AGENTS.md pada dua baris.
