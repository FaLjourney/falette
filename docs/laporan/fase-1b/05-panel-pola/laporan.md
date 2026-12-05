# Sesi 5: Panel Pola — laporan

Sesi 5 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban 1–6 dan catatan jarak papan. Branch `claude/keen-mccarthy-r3do53`, di PR [#26](https://github.com/FaLjourney/falette/pull/26) (draft).

**Status:** kode dan tes selesai. `check`, `lint`, dan tes unit lulus (1150 tes). `build` berhasil. Tes Playwright Chromium lokal lulus (512 dari 512). Tiga perbaikan dari review FaL sudah masuk ([Perbaikan setelah review FaL](#perbaikan-setelah-review-fal)). Di CI, `verify`, `e2e-chromium`, dan `e2e-firefox-webkit` lulus ([bagian CI](#ci)).

**Yang perlu FaL ketahui lebih dulu:** jawaban 3 meminta `flush()` saat `pagehide` "supaya muat ulang atau menutup tab tepat setelah menggeser tidak kehilangan nilai terakhir". Bagian menutup tab dan meninggalkan halaman terpenuhi. Bagian **muat ulang tidak bisa dipenuhi dari halaman**: Chromium memuat ulang URL yang dimiliki entri saat muat ulang diminta. URL itu ditetapkan sebelum `pagehide`, `beforeunload`, dan `visibilitychange` berjalan. Rinciannya ada di [catatan 1](#penyimpangan-dan-catatan).

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `bdc3bd7` | `param-text.ts`, `en.json`, `id.json`, tes unit | Label parameter (kelompok `patternPanel`) dan format nilai "60%", "135°", "5" | PAT-02, NFR Bahasa |
| `b1dfc28` | `thumbnails.ts`, tes unit | Konfigurasi render ubin dan kartu, aspek per tata letak, penjadwal "dua frame tenang" | PAT-03, ENG-07 |
| `11b1d3a` | `design.svelte.ts`, tes unit | `update(…, { live: true })` dengan jeda 500 ms, `flush()`, tulisan yang ditolak browser, getter `patterns` | SHR-01 |
| `6d91d45` | `design.svelte.ts`, tes unit | `flush({ now: true })`: tulisan sinkron untuk halaman yang sedang ditutup | SHR-01 |
| `9870a4e` | `PatternPanel`, `PatternTile`, `ParamControl`, `radio-group.ts` | Panel Pola: empat ubin, slider, pilihan Jenis | PAT-01, PAT-02, PAT-03, NFR Aksesibilitas |
| `be2faf4` | halaman Create, `ControlPanel`, `BottomSheet`, `SummaryBar` | Snippet `patternContent`, pilih pola dan ubah parameter, gambar kartu Pola, `flush` saat `pagehide` | 8.1, ENG-07, SHR-01 |
| `f6da469` | `tests/create-pattern.e2e.ts` | Tes browser panel Pola (31 tes) | PAT-01–03, ENG-07, SHR-01 |
| `262e3be` | halaman Create, tes browser | Temuan review independen ([Review independen](#review-independen)) | SHR-01 |
| `c8359ef` | `thumbnails.ts`, `PatternTile`, `PatternPanel`, `SummaryBar`, halaman Create, tes unit | Satu gambar potret 3:4 per pola, ditampilkan bagian bawahnya; nama pola rata tengah | PAT-03 |
| `0977c70` | `ControlPanel.svelte` | Ringkasan di kanan judul baris berbobot 400 | 8.1 |
| `b827728` | `tests/create-pattern.e2e.ts` | Tes potongan gambar ubin, nama rata tengah, dan bobot ringkasan | PAT-03, 8.1 |
| Commit laporan | `laporan.md`, `gambar/*.png` | Laporan ini dan tangkapan layar | |

Yang tidak disentuh: `Preview.svelte` (Sesi 8), `src/lib/presets/` (Sesi 7), `src/lib/palettes/` (Sesi 6), komponen Home (Sesi 11b), `Icon.svelte`, `summary.ts`, `src/app.css`, engine, modul pola, `link.ts`, `frame-scheduler.ts`, snapshot ENG-08, PRD, katalog, dan AGENTS.md. Tidak ada dependensi baru dan tidak ada token baru. Versi engine tetap 1.

Di berkas bersama, perubahannya hanya bagian Pola:
- `ControlPanel` dan `BottomSheet`: satu prop `patternContent` dan satu wadah `hidden`. Di `ControlPanel` juga bobot ringkasan judul baris (permintaan FaL).
- `SummaryBar`: komentar prop `thumbnail` dan `object-position: bottom` pada gambar kartu Pola.
- Halaman Create: snippet, dua fungsi, gambar kartu, dan `pagehide`, ditambah satu perubahan di `beforeNavigate` ([catatan 2](#penyimpangan-dan-catatan)).

---

## Cara kerja

**Panel.** `PatternPanel` dirender lewat snippet `patternContent`. Di desktop snippet itu masuk ke baris Pola. Di bawah 1024 px ia masuk ke lembar Pola. Isinya:
- empat ubin dalam `role="radiogroup"` bernama "Pola"/"Pattern";
- slider dan pilihan parameter pola terpilih tepat di bawahnya, tanpa judul (jawaban 1).

Memilih pola menulis `p` dan `x` (parameter awal katalog) dalam satu tulisan hash (PAT-02).

**Ubin (PAT-03, ENG-07).** Gambar ubin adalah `render()` tiap pola dengan:
- palet, latar, dan seed desain;
- parameter awal pola itu;
- varian sesuai tema website (jawaban 18 a).

Semua gambar dirender di satu kanvas potret 3:4 (240 × 320), seperti wallpaper ponsel. Bentuk ubin tetap mengikuti tata letak (jawaban 4): 4:3 di panel desktop, 2:1 di desktop pendek (B6), 1:1 di lembar ponsel, dan 16:10 dari 600 px. Ubin menampilkan bagian bawah gambar dengan `object-fit: cover` dan `object-position: bottom`, jadi berganti bentuk ubin tidak perlu render baru. Ubin dirender ulang hanya bila seed, palet, latar, atau tema berubah, dan hanya saat panel terlihat. Nama pola rata tengah. Mengubah parameter tidak merender ulang ubin. Penjadwalnya merender di frame pertama sesudah satu frame penuh tanpa perubahan. Jadi perubahan di frame N dirender preview di N+1 dan ubin paling cepat di N+2; keduanya tidak pernah jatuh di frame yang sama. Waktu render dicatat sebagai `falette:thumbnails`, bukan `falette:render`.

**Kartu Pola.** Gambar potret 3:4 yang sama untuk pola terpilih, dengan parameter yang sedang dipakai (jawaban 2 a), ditampilkan bagian bawahnya di kotak 28 × 28. Dirender oleh penjadwal yang sama. Kartu hanya dirender saat kartu terlihat (`!wide && sheet === null`), jadi tidak pernah di desktop. Prop `onrender` milik `Preview.svelte` tidak dipakai lagi.

**Slider.** Setiap `input` memanggil `update(…, { live: true })`. Desain berubah seketika, jadi preview mengikuti tiap frame. Hash ditulis paling sering sekali per 500 ms, dan nilai terakhir selalu ditulis paling lambat 500 ms sesudah input terakhir (jawaban 3). `change` tidak dipakai karena ikut terpicu di setiap langkah panah.

Nilai tampil dan `aria-valuetext` memakai `Intl.NumberFormat`:
- persen untuk rentang 0–1;
- derajat sempit untuk `angle`;
- angka biasa untuk yang lain.

Di desktop pendek slider menjadi satu baris (label 104 px, penggeser, nilai 40 px). Tinggi penggeser 32 px untuk `pointer: fine` dan 44 px untuk `pointer: coarse` (jawaban 6).

**Tulisan yang ditolak.** Bila `replaceState` melempar galat (sinkron atau lewat promise `goto` yang ditolak), galatnya ditangkap dan hash tidak dianggap tertulis:
- Hash yang masih ada di bar tetap dianggap milik Create, jadi `hashchange` tidak mengembalikan desain lama.
- Tulisan berikutnya, atau `flush()`, membawa desain terbaru.

**Halaman ditutup.** `pagehide` dan `beforeNavigate` dengan `willUnload` memanggil `flush({ now: true })`. Panggilan ini menulis desain terbaru dengan `history.replaceState` langsung, sebelum fungsi kembali. `goto` tidak dipakai di sini karena ia menulis beberapa task kemudian, saat halaman sudah hilang.

**Keyboard.** Satu Tab per kelompok (roving `tabindex`). Panah, Home, dan End memindahkan fokus sekaligus memilih, dengan putaran di ujung. Tombol yang ditahan (`event.repeat`) tidak memilih lagi, sama dengan aturan R (B13), supaya pilihan tidak menulis hash puluhan kali per detik.

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 galat, 0 peringatan (486 file) |
| `npm run lint` | Prettier dan ESLint bersih |
| `npx vitest run` | 1150 lulus (37 berkas) |
| `npm run build` | Berhasil |
| `npx playwright test --project=chromium` | 512 lulus |
| Tes rawan flaky (geser, Acak, ditolak, Back) | `--repeat-each=4`: 20 dari 20 lulus |

**Tes unit baru:**
- `param-text.test.ts`: setiap parameter dan opsi punya label di kedua kamus, tanpa label berlebih; teks tabel yang disetujui; format en/id; derau float 0.6000000000000001 tetap "60%".
- `thumbnails.test.ts`: bentuk ubin per tata letak; satu kanvas 3:4; konfigurasi; ubin memakai parameter awal; kartu memakai parameter desain; SVG sama dengan `render()` untuk 4 pola × 2 varian; varian gelap hanya beda warna; penjadwal tenang.
- `design-state.test.ts` (hanya tambahan, kasus lama tidak diubah):
  - tulisan live pertama langsung;
  - ledakan input menjadi satu tulisan berisi nilai terakhir tepat 500 ms kemudian;
  - geseran 2 detik ≤ ⌊T / 500⌋ + 1;
  - `flush()` dan `flush({ now: true })`;
  - update biasa membuang tulisan tertunda;
  - hash yang ditempel menang;
  - `hold()` dan `destroy()`;
  - tulisan yang melempar dan yang ditolak.

**Tes browser baru (`create-pattern.e2e.ts`, 34 tes):**
- Desktop 1440 × 900, terang dan gelap: empat ubin 4:3 berisi `render()` kanvas 3:4, `object-fit: cover`, `object-position: 50% 100%`; nama pola rata tengah; ringkasan judul baris berbobot 400; slider dua baris setinggi 44 px; tepi ubin terpilih 4 px; gambar kartu tidak dirender. Mengubah ukuran layar dari 1440 × 900 ke 1280 × 720 mengubah ubin menjadi 2:1 tanpa `falette:thumbnails` baru dan tanpa mengganti gambarnya.
- Desktop pendek 1280 × 720: ubin 2:1, slider satu baris setinggi 32 px. Dengan `hasTouch` (`pointer: coarse`): 44 px.
- Klik Hills: tepat satu tulisan berisi `p=hills` dan `x=layers:5,height:0.5,softness:0.6`.
- Keyboard: panah, End, Tab, dan pilihan Jenis; `aria-valuetext` "65%" dan "135°"; label Indonesia.
- ENG-07:
  - mengubah parameter tidak menambah `falette:thumbnails`;
  - pada Acak, ubin dirender sekali di frame sesudah preview;
  - saat menggeser, `falette:render` paling banyak satu per frame (penghitung lewat `performance.measure` yang dibungkus, bukan `getEntriesByName`).
- SHR-01 dan T3: geseran sekitar 2 detik memanggil `replaceState` paling banyak ⌊T / 500⌋ + 1 kali; `history.length` tetap; tanpa `hashchange`; fokus dan `scrollY` tetap; hash memuat nilai terakhir.
- `replaceState` tiruan yang melempar: tanpa `pageerror`; `hashchange` tidak mengembalikan desain lama; langkah berikutnya menulis desain terbaru.
- Tinggalkan halaman tepat sesudah menggeser, lalu Back: URL memuat nilai terakhir.
- Lembar di 390 × 844, 360 × 640, dan 800 × 1024: ubin 1:1 atau 16:10; setiap ubin dan slider bisa dicapai di dalam lembar; Esc mengembalikan fokus ke kartu. Gambar kartu sama dengan `render()` kanvas 3:4 dengan parameter desain, ditampilkan bagian bawahnya, dan berganti saat pola berganti.
- Forced colors: outline 3 px pada ubin dan opsi terpilih. Axe bersih di 1440 dan 390 px, terang dan gelap. Lebar 360, 390, 800, 1280, dan 2560 px: tanpa gulir menyamping, empat ubin sebaris.

**Tes sesi lain:** tidak ada yang diubah. Satu helper `fakeEnvironment` di `design-state.test.ts` mendapat metode baru `writeNow` (wajib ada di antarmuka); baris lamanya tidak berubah.

### Ukuran dan waktu

| Ukuran | Hasil | Batas |
| --- | --- | --- |
| JavaScript awal `/en/create/`, gzip | 66 846 B | 200 KB |
| JavaScript awal `/en/`, gzip | 55 910 B | 100 KB |
| Render empat ubin di 1440 × 900 | median 0,6 ms, maks 1,3 ms | |
| Render empat ubin di 1280 × 720 | median 0,5 ms, maks 2,0 ms | |
| Render empat ubin di 390 × 844 | median 0,2 ms, maks 0,3 ms | |
| Render empat ubin di 800 × 1024 | median 0,2 ms, maks 0,4 ms | |

Semua ukuran merender kanvas 240 × 320 yang sama; bedanya hanya derau pengukuran. Waktu diukur dari 20 kali Acak per ukuran di Chromium headless di container. Ini bukan perangkat nyata.

---

## Penyimpangan dan catatan

1. **Muat ulang tepat sesudah menggeser bisa kehilangan langkah terakhir (jawaban 3).** Kucoba tiga cara di Chromium: `replaceState` sinkron di `pagehide`, di `beforeunload`, dan di `visibilitychange`. Ketiganya tidak mengubah URL yang dimuat ulang. Sebaliknya, ketiganya berhasil untuk Back dan untuk menutup tab (entri riwayat ikut diperbarui), jadi `pagehide` tetap dipasang. Yang hilang paling banyak langkah dalam 500 ms terakhir sebelum muat ulang. Satu-satunya cara menutupnya adalah menulis setiap langkah, dan itu bertentangan dengan batas Safari. Tes browser untuk muat ulang tidak ada. Penggantinya adalah tes "tinggalkan halaman, lalu Back".
2. **`beforeNavigate` di halaman Create berubah.** SvelteKit memanggil `beforeNavigate` di `beforeunload` (`willUnload: true`). Sebelumnya halaman lalu memanggil `hold()`. Akibatnya `flush()` di `pagehide` tidak menulis apa pun, dan tahanannya tidak pernah dilepas bila halaman kembali dari back-forward cache (semua tulisan hash berikutnya tertahan). Bug kedua sudah ada sejak Sesi 3. Sekarang navigasi yang menutup halaman langsung memanggil `flush({ now: true })` tanpa `hold()`.
3. **`flush({ now: true })` memakai `history.replaceState` langsung, bukan `goto`.** Dalam mode dev, SvelteKit memberi peringatan untuk itu. Di build produksi tidak ada peringatan. `history.state` milik SvelteKit dipertahankan.
4. **Setelah `replaceState` melempar, SvelteKit tertinggal dalam keadaan "sedang navigasi"** (`is_navigating`) sampai `goto` berikutnya berhasil. Selama itu SvelteKit melewatkan callback `beforeNavigate` di `beforeunload`, jadi hanya `flush` di `pagehide` yang berjalan. Itu tetap cukup. Syarat jawaban 3 terpenuhi: tanpa galat yang tidak tertangani, dan tulisan berikutnya membawa desain terbaru.
5. **Tombol yang ditahan di kelompok radio tidak memilih lagi.** Ini tambahan di luar rencana, mengikuti aturan R (B13), supaya ubin dan pilihan Jenis tidak menulis hash puluhan kali per detik. Tekanan yang cepat dan berulang tetap menulis sekali per tekanan; batas 500 ms hanya untuk slider.
6. **Rencana baris 168** menyebut ubin dirender "dua frame atau lebih sesudah render preview". Mekanisme yang disetujui (baris 107) memberi N+2 sesudah perubahan, yaitu satu frame sesudah preview. Tesnya memeriksa yang kedua: ubin selalu di frame sesudah preview, tidak pernah di frame yang sama.
7. **Label parameter dicari dengan cast `as MessageKey`**, dijaga oleh tes unit yang gagal bila ada parameter tanpa label. Rencana menyebut fungsi pemeriksa; cast ini penyimpangan kecil.
8. **Gambar ubin Arcs di 4:3 dan 2:1 dulu hampir kosong.** Sudah diselesaikan tanpa mengubah modul pola: semua gambar dirender potret 3:4 dan ditampilkan bagian bawahnya ([Perbaikan setelah review FaL](#perbaikan-setelah-review-fal)).
9. **Navigasi di dalam aplikasi tepat sesudah menggeser** (mis. tautan Home di navbar) membuang tulisan tertunda. Entri Create di riwayat bisa memuat langkah sebelum 500 ms terakhir. Ini tidak diminta dan tidak kutangani.
10. **Container saja:** Playwright meminta Chromium 1248, sedangkan container punya 1243. Kubuat symlink `chromium-1248 → chromium-1243` di `/opt/pw-browsers`, seperti di Sesi 4. CI tidak terpengaruh.

**Untuk sesi lain:**
- Sesi 6 (color picker) bisa memakai `update(patch, { live: true })`. Ubin dirender ulang setelah geseran warna berhenti satu frame.
- Sesi 8 boleh menghapus prop `onrender` di `Preview.svelte`, karena tidak dipakai lagi.
- Sesi 10 sebaiknya memanggil `designState.flush()` sebelum Salin link.

---

## Review independen

Satu pemeriksa terpisah membaca diff `c6daedb..HEAD`. Ia tidak menemukan bug serius maupun pelanggaran aturan. Temuannya:

| # | Temuan | Tindakan |
| --- | --- | --- |
| 1 | Tes Back bisa flaky: penekanan panah pertama bisa jatuh dalam 500 ms dari tulisan awal | Diperbaiki: tunggu 500 ms dulu (`262e3be`) |
| 2 | Tes tulisan ditolak lulus juga tanpa penanganan penolakan, karena pemulihannya lewat Acak | Diperbaiki: periksa `hashchange` sesudah penolakan, lalu pulih lewat langkah slider |
| 3 | Tes Back bisa lulus dari memori back-forward cache | Diperbaiki: periksa `location.hash` sesudah Back |
| 4 | `beforeNavigate` hanya memeriksa `type === 'leave'`, padahal tautan keluar aplikasi juga menutup halaman | Diperbaiki: memakai `willUnload` |
| 5 | Keadaan navigasi SvelteKit tertinggal setelah penolakan | Dicatat ([catatan 4](#penyimpangan-dan-catatan)) |
| 6 | `flush()` tidak mengulang tulisan `goto` yang masih di jalan saat `pagehide` | Dicatat; jendelanya beberapa milidetik |
| 7 | Tulisan bukan live tanpa batas laju | Dicatat ([catatan 5](#penyimpangan-dan-catatan)) |
| 8 | Ukuran px di slider (104, 40, 44, 32) | Ukuran dari rencana dan design system, bukan warna, jarak, atau radius; dibiarkan |

---

## Perbaikan setelah review FaL

FaL menerima catatan 1, 2, 3, dan 5, lalu meminta tiga perbaikan:

| # | Permintaan | Yang kuubah |
| --- | --- | --- |
| 1 | Gambar ubin dari satu kanvas potret 3:4, tampilkan bagian bawahnya; kartu Pola dengan cara yang sama | `THUMBNAIL_SIZE` 240 × 320 menggantikan ukuran per bentuk. Ubin dan kartu memakai `object-fit: cover` dan `object-position: bottom`. Bentuk ubin tetap (jawaban 4) dan tidak lagi memicu render. |
| 2 | Nama pola di ubin rata tengah | `text-align: center` pada nama ubin |
| 3 | Ringkasan judul baris berbobot 400 | `font-weight: 400` pada `.summary` di `ControlPanel.svelte`, hanya bobotnya |

Tes browser menangkap satu bug selama perbaikan 1. Tinggi bingkai gambar berasal dari `aspect-ratio`, jadi `block-size: 100%` pada `<img>` tidak berlaku, dan gambar 240 × 320 tampil dengan rasio aslinya. Sekarang gambar diletakkan `position: absolute; inset: 0` di dalam bingkainya.

Tes yang berubah, semuanya milik sesi ini: harapan gambar ubin dan kartu kini dihitung dari kanvas 3:4. Tes baru: potongan dan posisi gambar di setiap bentuk ubin, berganti bentuk tanpa render baru, nama rata tengah, dan bobot ringkasan.

---

## Daftar cek untuk FaL

1. Buka Create di link Preview.
2. Geser salah satu slider.
3. Pindah ke situs lain lewat bilah alamat.
4. Tekan Back.
5. Tekan Acak.

Yang diharapkan: hash di bilah alamat ikut berubah (nilai `s=` baru). Langkah ini memeriksa perbaikan `beforeNavigate` ([catatan 2](#penyimpangan-dan-catatan)) di browser yang memakai back-forward cache, yang tidak bisa kuuji di container. Hasilnya hanya kucatat bila kamu menempelkan screenshot atau keluaran `curl` (aturan bukti).

---

## Tangkapan layar

Semua di `/id/create/`, contoh desain Arcs seed 42 palet Senja, skala 2.

| Layar | Berkas |
| --- | --- |
| Desktop 1440 × 900, terang | [gambar/desktop-1440x900-terang.png](gambar/desktop-1440x900-terang.png) |
| Desktop 1440 × 900, gelap | [gambar/desktop-1440x900-gelap.png](gambar/desktop-1440x900-gelap.png) |
| Ponsel 390 × 844, lembar Pola, terang | [gambar/ponsel-390x844-terang.png](gambar/ponsel-390x844-terang.png) |
| Ponsel 390 × 844, lembar Pola, gelap | [gambar/ponsel-390x844-gelap.png](gambar/ponsel-390x844-gelap.png) |
| Tablet 800 × 1024, lembar Pola | [gambar/tablet-800x1024-terang.png](gambar/tablet-800x1024-terang.png) |
| Desktop pendek 1280 × 800 | [gambar/desktop-pendek-1280x800-terang.png](gambar/desktop-pendek-1280x800-terang.png) |
| Ponsel 390 × 844, kartu (gambar kartu Pola) | [gambar/ponsel-390x844-kartu-terang.png](gambar/ponsel-390x844-kartu-terang.png) |

Semua tangkapan layar diambil ulang setelah perbaikan dari review FaL.

---

## Belum diuji

- Firefox dan WebKit lokal; hasil CI ada di bawah.
- Safari sungguhan dengan batas `replaceState`. Penolakannya hanya ditiru dengan `replaceState` yang melempar.
- Perangkat sentuh nyata: tinggi slider 44 px di `pointer: coarse` hanya diuji dengan emulasi `hasTouch`.
- Muat ulang tepat sesudah menggeser ([catatan 1](#penyimpangan-dan-catatan)).
- Kembali dari back-forward cache sesudah perbaikan `beforeNavigate`: Chromium headless di Playwright tidak memakai cache itu di tes ini. Langkahnya ada di [Daftar cek untuk FaL](#daftar-cek-untuk-fal).
- Pembaca layar sungguhan (VoiceOver, NVDA). Yang diuji hanya peran, nama, dan `aria-valuetext` lewat Playwright dan axe.

---

## CI

PR [#26](https://github.com/FaLjourney/falette/pull/26), commit `09b0f1b`: semua kode dan tes, termasuk tiga perbaikan dari review FaL, ditambah laporan ini sebelum bagian CI diisi.

| Job | Hasil |
| --- | --- |
| `verify` (check, lint, tes unit, build) | Lulus |
| `e2e-chromium` | Lulus |
| `e2e-firefox-webkit` | Lulus |
| Vercel Preview Comments | Lulus |

Job di commit kode `b827728` dibatalkan otomatis karena push laporan `09b0f1b` menyusul. Isi kodenya sama dengan `09b0f1b`. Sebelum perbaikan, ketiga job juga lulus di `39ee3aa`. Commit sesudah `09b0f1b` hanya mengisi bagian ini (dokumen saja).
