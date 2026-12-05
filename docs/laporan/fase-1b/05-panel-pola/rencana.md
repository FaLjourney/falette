# Sesi 5: Panel Pola — rencana

Sesi 5 dari [rencana Fase 1b](../rencana.md), gelombang 3 (D2).

**Status:** disetujui FaL dengan jawaban di bawah. Kode dikerjakan di branch ini; PR tetap draft sampai laporan selesai. Bila isi rencana di bawah berbeda dengan jawaban ini, jawaban yang berlaku.

**Jawaban FaL** (untuk [Perlu keputusan FaL](#perlu-keputusan-fal)):

| No. | Jawaban |
| --- | --- |
| 1 | (a) "Lapisan" (Layers), tanpa judul. Tabel teks ID dan EN disetujui. |
| 2 | (a) Kartu Pola memakai parameter yang sedang dipakai. |
| 3 | (a), dengan tiga perubahan. **Jeda 500 ms**, bukan 250 ms: Safari lama membatasi 100 panggilan per 30 detik, dan 250 ms bisa sampai 121 per 30 detik; tes menghitung batasnya dengan ⌊T / 500⌋ + 1. **Bila `replaceState` tetap melempar**, hash tidak dianggap tertulis: tanpa galat yang tidak tertangani, dan tulisan berikutnya membawa desain terbaru; diuji dengan `replaceState` tiruan yang melempar. **`flush()` dipanggil saat `pagehide`**, supaya muat ulang atau menutup tab tepat setelah menggeser tidak kehilangan nilai terakhir. |
| 4 | (b) Aspek design system menggantikan 2:1 dari jawaban 18 (a): 4:3 di panel, 1:1 di lembar ponsel, 16:10 mulai lebar 600 px seperti papan. B6 dibangun: 2:1 dan slider satu baris di desktop pendek. |
| 5 | (a) B1 sampai B5 ditunda. |
| 6 | Tinggi penggeser di desktop pendek: 32 px bila penunjuk utama halus (`pointer: fine`), 44 px bila kasar (`pointer: coarse`). Di luar desktop pendek tetap 44 px. Ada tes untuk keduanya. |
| Tambahan | Jarak 10 px dari papan dibulatkan ke `--space-2` (8 px), seperti di Sesi 4, bukan `calc(var(--space-1) * 2.5)`. Jarak 2 px dan 6 px tetap turunan token seperti di Sesi 4. |

**Pengecekan awal:**

- main `837b219` (merge PR #25) sudah memuat Sesi 4: `docs/laporan/fase-1b/04-tata-letak-create/laporan.md` ada, dan `ControlPanel.svelte` serta `BottomSheet.svelte` ada di `src/lib/components/create/`. Branch `claude/keen-mccarthy-r3do53` dimulai dari main itu.
- Sesi 6 (Warna), 7 (Perangkat), 8 (Mode), dan 11b (section Home baru) bisa berjalan bersamaan di branch lain. Aturan agar tidak bentrok ada di [Sesi lain yang berjalan bersamaan](#sesi-lain-yang-berjalan-bersamaan).

**Bahan yang dibaca:**

- AGENTS.md; rencana induk bagian 3, rincian Sesi 5, pertanyaan dan jawaban 18 dan 19 (a), T2, dan D2.
- PRD Bagian 8.1 dan 8.3, PAT-01 sampai PAT-03, ENG-07, SHR-01, Lampiran B, NFR Aksesibilitas; wireframe `panel-pola.png`.
- Katalog Pola: parameter `arcs`, `hills`, `waves`, `gradient`; skema parameter di `src/lib/patterns/*.ts`.
- `docs/design-system/implementation.md` bagian Akordeon, Lembar bawah Create, Slider, Hover tekan dan fokus, Mode warna paksa, dan "Create: yang digambar di artboard tetapi belum ada di PRD"; catatan komponen PatternTile, Field, Choice, dan AccordionRow.
- Laporan Sesi 3 dan 4: catatan untuk sesi berikutnya dan hal terbuka.
- Kode: halaman Create, `design.svelte.ts`, `ControlPanel`, `BottomSheet`, `SummaryBar`, `summary.ts`, `Preview.svelte` (hanya dibaca), `frame-scheduler.ts`, `variants.ts`, `link.ts`, `render.ts`, `theme.svelte.ts`, dan tes Create yang ada.

**Papan desain yang berhasil kubaca** (artifact `9624ae95-…`, versi `1796472910-6242`, lewat `read_file`; markup dan skripnya, bukan gambar):

| Papan | Berkas | Terbaca | Yang kuambil |
| --- | --- | --- | --- |
| Create terang | `Create.dc.html` | Ya | Baris Pola: kisi ubin, slider, segmen Jenis, aturan layar pendek |
| Create gelap | `CreateDark.dc.html` | Ya | Markup Pola sama dengan papan terang; hanya tema yang beda |
| Create ponsel | `CreateMobile.dc.html` | Ya | Lembar Pola, ubin 1:1, gambar kecil kartu Pola |
| Create tablet | `CreateTablet.dc.html` | Ya | Ubin 16:10 (sama dengan berkas ponsel, dipilih menurut lebar) |
| Create, keadaan gagal | `CreateStates.dc.html` | Ya | Tidak ada yang menyangkut Pola (baris Ekspor terbuka) |
| Create, ukuran di luar batas | `CreateStates2.dc.html` | Ya | Tidak ada yang menyangkut Pola (baris Perangkat terbuka) |

Papan ponsel gelap dan tablet gelap tidak kubuka terpisah; bagian Pola-nya sama dengan versi terang, seperti pasangan desktop.

**Pemeriksaan draf:** draf pertama rencana ini (commit `95f621a`) diperiksa dua pemeriksa terpisah, satu terhadap PRD, rencana induk, dan design system, satu terhadap kode dan tes. Kedua puluh temuan mereka kuperiksa sendiri; semuanya benar dan sudah dimasukkan di sini. Yang terbesar: `change` pada slider terpicu di setiap langkah panah keyboard, jadi penulisan hash tidak boleh bergantung padanya; viewport 1280 × 800 (dan bawaan Playwright 1280 × 720) sudah termasuk desktop pendek; `Intl` menulis "135 deg" di English tanpa `unitDisplay: 'narrow'`; dan urutan render ubin terhadap preview serta aturan `lastWritten` untuk tulisan tertunda perlu ditulis persis.

---

## Cakupan

| ID | Yang dibangun di sesi ini |
| --- | --- |
| PAT-01 | Empat pola MVP tampil sebagai ubin di panel Pola, urut seperti `PATTERN_LIST` |
| PAT-02 | Kontrol parameter dibentuk otomatis dari skema pola: slider untuk `number`, segmen untuk `choice` |
| PAT-03 | Gambar di tiap ubin dirender engine (`render()`), bukan gambar statis |
| ENG-07 | Slider memicu paling banyak satu render preview per frame; ubin tidak dirender ulang saat slider digeser |
| SHR-01 | Hash tetap ditulis tanpa menambah riwayat saat slider digeser, tanpa melewati batas `replaceState` Safari (lihat [Penulisan hash saat slider digeser](#penulisan-hash-saat-slider-digeser)) |
| 8.1 | Isi baris Pola di panel desktop dan di lembar ponsel/tablet; gambar kecil di kartu Pola |
| NFR Aksesibilitas | Ubin dan segmen sebagai `radiogroup`, slider berlabel, keyboard penuh, mode warna paksa |

**Tidak dibangun:** kategori dan pencarian pola (PAT-08, P1), seed yang bisa dilihat, diedit, dan disalin (PAT-05, P1), undo/redo (PAT-06, P1), dan pemuatan modul per ubin saat terlihat (ENG-10, P1). Keempat modul tetap dimuat sekaligus seperti sekarang.

---

## Berkas

| Berkas | Baru/ubah | Isi | ID |
| --- | --- | --- | --- |
| `src/lib/components/create/PatternPanel.svelte` | Baru | Kisi empat ubin (`radiogroup`) dan kontrol parameter pola terpilih. Prop `active` (bagian Pola sedang terlihat). Dipakai di baris desktop dan lembar | PAT-01, PAT-02, PAT-03 |
| `src/lib/components/create/PatternTile.svelte` | Baru | Satu ubin: `<button role="radio">`, gambar dari engine, nama pola | PAT-03 |
| `src/lib/components/create/ParamControl.svelte` | Baru | Satu kontrol dari satu `ParamDef`: slider berlabel dengan nilai berformat, atau segmen untuk `choice` | PAT-02 |
| `src/lib/components/create/param-text.ts` | Baru | Tanpa Svelte: format nilai slider ("60%", "135°", "5") per bahasa lewat `Intl.NumberFormat`, dan pencarian label parameter yang bertipe (lihat [Tabel teks](#tabel-teks-id-dan-en)) | PAT-02, NFR Bahasa |
| `src/lib/components/create/thumbnails.ts` | Baru | Tanpa Svelte: konfigurasi render ubin dan gambar kartu (jawaban 18 a), aspek per tata letak, dan penjadwal "dua frame tenang" dengan `FrameEnvironment` yang bisa diganti di tes | PAT-03, ENG-07 |
| `src/lib/components/create/radio-group.ts` | Baru | Pindah fokus dan pilih dengan panah, Home, End di kelompok radio (satu pemberhentian Tab) | NFR Aksesibilitas |
| `src/lib/components/create/design.svelte.ts` | Ubah | `update(patch, { live: true })` dengan tulisan hash yang dibatasi, dan `flush()` | SHR-01 |
| `src/lib/components/create/ControlPanel.svelte` | Ubah | Prop snippet `patternContent` dan wadah isi baris Pola, seperti `exportContent` | 8.1 |
| `src/lib/components/create/BottomSheet.svelte` | Ubah | Prop snippet `patternContent` dan wadah bagian Pola | 8.1 |
| `src/lib/components/create/SummaryBar.svelte` | Ubah | Hanya komentar prop `thumbnail` (isinya kini gambar kecil pola, bukan potongan preview); markup tetap | 8.1 |
| `src/routes/[lang=lang]/create/+page.svelte` | Ubah | Snippet `patternContent`, sambungan pilih pola dan ubah parameter, flag `active` untuk panel, dan gambar kartu Pola | 8.1, PAT-01 |
| `src/lib/i18n/en.json`, `id.json` | Ubah | Kelompok baru `patternPanel` di tingkat atas (lihat [Tabel teks](#tabel-teks-id-dan-en)) | NFR Bahasa |
| `tests/create/param-text.test.ts` | Baru | Format nilai di en dan id; setiap parameter dan pilihan keempat modul punya label di kedua kamus | PAT-02, NFR Bahasa |
| `tests/create/thumbnails.test.ts` | Baru | Konfigurasi render ubin dan kartu; penjadwal dua frame tenang dengan frame palsu | PAT-03, ENG-07 |
| `tests/create/design-state.test.ts` | Ubah (tambah) | Kasus baru untuk `live` dan `flush`; kasus lama tidak diubah | SHR-01 |
| `tests/create-pattern.e2e.ts` | Baru | Tes browser panel Pola | PAT-01–03, ENG-07, SHR-01, T3 |
| `docs/laporan/fase-1b/05-panel-pola/` | Baru | Rencana ini, lalu `laporan.md` dan tangkapan layar | |

`ControlPanel` dan `BottomSheet` hanya mendapat satu prop dan satu wadah untuk Pola. `Icon.svelte`, `summary.ts`, `src/app.css`, engine, modul pola, `link.ts`, `frame-scheduler.ts`, snapshot ENG-08, `Preview.svelte`, `src/lib/palettes/`, `src/lib/presets/`, dan komponen Home tidak disentuh. Tidak ada dependensi baru dan tidak ada token baru. Versi engine tetap 1.

Rencana induk menyebut `Thumbnail.svelte` (Sesi 4, tidak dibuat) dan dua berkas untuk Sesi 5 (`PatternPanel.svelte`, `ParamControl.svelte`). Berkas tambahan di atas memisahkan logika tanpa Svelte supaya bisa diuji unit.

---

## Cara kerja

### Ubin pola (PAT-01, PAT-03)

- Empat `<button role="radio" aria-checked>` di dalam `<div role="radiogroup">` bernama "Pola" lewat `aria-label` dari kunci yang sudah ada, `create.section.pattern` (Choice: nama kelompok berisi judul barisnya). Satu pemberhentian Tab: ubin terpilih `tabindex="0"`, yang lain `-1`. Panah kiri/kanan/atas/bawah, Home, dan End memindahkan fokus sekaligus memilih (Pintasan keyboard, Choice). Akordeon sendiri tetap tanpa navigasi panah (Akordeon).
- Memilih pola memanggil `designState.update({ pattern, params: normalizeParams(module.params, {}) })`: parameter kembali ke nilai awal katalog (jawaban 19 a). `p` dan `x` berubah di hash dalam satu tulisan.
- Isi gambar mengikuti jawaban 18 (a): palet, latar, dan seed desain yang sedang dipakai, parameter awal tiap pola, dan varian mengikuti tema website (`theme.dark` dari `theme.svelte.ts`, yang sudah diisi `ThemeToggle` di navbar Create). Gambar ditampilkan sebagai `<img src="data:image/svg+xml,…" alt="">` seperti preview; namanya ada di teks ubin, jadi gambar dekoratif.
- **Aspek** (PatternTile): 4:3 di panel desktop, 1:1 di lembar ponsel, 16:10 di lembar tablet. Di desktop pendek (tinggi di bawah 880 px) design system memakai 2:1 (AccordionRow); itu butuh keputusan FaL ([pertanyaan 4](#perlu-keputusan-fal)). Ukuran render mengikuti aspek itu (lebar 320 px, mis. 320 × 240 untuk 4:3), karena komposisi engine menyesuaikan rasio (DEV-05), bukan dipotong dari satu gambar. Aspek dipilih dengan `matchMedia` memakai batas yang sama dengan CSS; hanya keempat ubin untuk aspek yang sedang tampil yang dirender.
- **Kapan dirender:** hanya saat bagian Pola terlihat. Wadah baris dan lembar menyimpan isinya terpasang walau tersembunyi (`hidden`), jadi halaman mengoper `active = wide ? openRow === 'pattern' : sheet === 'pattern'` ke `PatternPanel`. Ubin dirender saat `active` menjadi benar, dan dirender ulang bila palet, latar, seed, tema, atau aspek berubah. Parameter tidak memengaruhi ubin, jadi slider tidak pernah memicu render ubin.

### ENG-07 dengan ubin yang ikut berubah (jawaban 18 a)

- Preview tetap memakai penjadwalnya sendiri (`Preview.svelte`, tidak diubah): paling banyak satu render per frame, di frame tepat sesudah perubahan.
- Ubin memakai penjadwal sendiri di `thumbnails.ts`, bukan `createFrameScheduler` (yang selalu mencatat `falette:render` dan akan mengubah hitungan tes Sesi 3). Aturannya: **ubin dirender di frame pertama sesudah satu frame penuh tanpa perubahan.** Dua `requestAnimationFrame` berantai; setiap perubahan baru memulai lagi dari awal. Perubahan di frame N dirender preview di frame N+1, dan ubin paling cepat di N+2, jadi preview dan ubin tidak pernah jatuh di frame yang sama. Saat palet digeser terus di color picker Sesi 6, ubin menunggu sampai geseran berhenti.
- Render ubin diukur dengan `performance.measure('falette:thumbnails')`, bukan `falette:render`. Waktunya dilaporkan (median di Chromium lokal, desktop dan profil CPU 4× lebih lambat).

### Gambar kecil di kartu Pola (ponsel dan tablet)

Kartu Pola sekarang memotong bagian tengah gambar preview (`onrender` dari `Preview.svelte`), dan untuk Arcs potongan itu hampir kosong. Usulku: **kartu memakai gambar 1:1 pola terpilih dari penjadwal ubin**, dirender di kanvas persegi sendiri seperti papan ponsel (28 × 28 px tampil, render 1:1). Isinya sama dengan ubin (palet, latar, seed, tema); parameternya [pertanyaan 2](#perlu-keputusan-fal). Satu render kecil, bukan empat, dan hanya bila kartu terlihat: `!wide && sheet === null`. `SummaryBar` tetap terpasang di desktop (hanya disembunyikan CSS), jadi tanpa syarat itu gambar kartu akan ikut dirender di desktop.

Akibatnya halaman tidak lagi mengoper `onrender` ke `Preview`. Prop itu opsional dan tetap ada di `Preview.svelte`, yang milik Sesi 8; aku tidak menghapusnya. Laporan akan mencatat bahwa prop itu tidak dipakai lagi, supaya Sesi 8 bisa menghapusnya bila setuju.

### Kontrol parameter (PAT-02)

- Dibentuk dari `pattern.params` urut skema. `number` menjadi `<label>` berisi nama di kiri, nilai di kanan (`tabular-nums`, `color-text-muted`), dan `<input type="range" min max step>` di bawahnya (Slider, Field). `choice` menjadi segmen: kelompok `radiogroup` bernama lewat `aria-labelledby` ke labelnya, tombol `role="radio"`, yang aktif berisi `color-accent` dengan teks `color-on-accent` (Choice).
- **Nilai** dari slider dilewatkan `normalizeParams` sebelum masuk state, supaya `design.params` (yang dirender preview dan diekspor) sama dengan isi link (SHR-02). Hash sendiri sudah bersih karena `writeLink()` juga menormalkan, jadi tes `curve:0.65` di hash lulus dengan atau tanpa langkah ini; tes unit memeriksa state-nya.
- **Format nilai** (Slider, Field): parameter 0–1 sebagai persen (`style: 'percent'`, "60%"), `angle` sebagai derajat (`style: 'unit', unit: 'degree', unitDisplay: 'narrow'`, "135°"; tanpa `narrow` English menulis "135 deg"), lainnya angka bulat ("5"). Sudah kucoba di Node: en dan id sama-sama "60%", "135°", "5". Format yang sama ditulis di `aria-valuetext`. Aturan pilih format: `min` 0 dan `max` 1 berarti persen; kunci `angle` berarti derajat; selebihnya angka. Rencana induk menulis "0,6" dengan koma desimal; lihat [pertentangan 1](#perbedaan-dan-pertentangan).
- **Layar desktop pendek:** slider satu baris (label 104 px, penggeser, nilai 40 px rata kanan) menurut Field dan AccordionRow, dan jarak ubin–kontrol 12 px. Ini bagian dari daftar "belum ada di PRD" di design system: [pertanyaan 4](#perlu-keputusan-fal). Tinggi penggesernya: [pertanyaan 6](#perlu-keputusan-fal).
- Tidak ada judul "Parameter Arcs" di atas slider: wireframe memuatnya, papan tidak. Design system yang berlaku untuk tampilan.

### Penulisan hash saat slider digeser

**Verifikasi batas Safari.** Di kode WebKit saat ini (`Source/WebCore/page/History.cpp`, cabang main), `pushState` dan `replaceState` berbagi satu penghitung per jendela utama dengan batas **100 panggilan per 10 detik** (`stateObjectTimeSpan { 10_s }`, `perStateObjectTimeSpanLimit = 100`). Panggilan ke-101 dalam jendela itu melempar `SecurityError` "Attempt to use history.replaceState() more than 100 times per 10 seconds". Panggilan dengan URL yang sama tetap dihitung. Laporan Sesi 3 menduga 100 per 30 detik: itu angka versi WebKit yang lebih lama; yang sekarang lebih ketat. Chromium dan Firefox juga membatasi, dengan angka yang belum kuverifikasi dari kode sumbernya. Sumber: [History.cpp di WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/page/History.cpp), [WebKit bug 257269](https://bugs.webkit.org/show_bug.cgi?id=257269), [Blink-dev PSA](https://groups.google.com/a/chromium.org/g/blink-dev/c/TyvBybEFIKU), [Mozilla bug 1314912](https://bugzilla.mozilla.org/show_bug.cgi?id=1314912).

**Masalahnya.** `goto(…, { shallow: true, replace: true })` memanggil `history.replaceState` sekali per tulisan. Slider memicu `input` di setiap langkah: geseran cepat di layar 60 Hz bisa lebih dari 100 tulisan dalam 10 detik, dan menahan panah keyboard sekitar 30 per detik. Untuk `<input type="range">`, `change` juga terpicu di setiap langkah panah, bukan saat tombol dilepas, jadi `change` tidak bisa dipakai sebagai tanda "gerakan selesai". Setelah batas terlewati, tulisan berikutnya gagal dan hash tertinggal dari desain.

**Usulku:** `designState.update(patch, { live: true })` untuk setiap `input` slider (dan nanti color picker Sesi 6), dengan aturan berikut.

1. Desain berubah seketika, jadi preview tetap mengikuti setiap frame (ENG-07).
2. **Aturan tulis:** tulisan `live` berikutnya tidak lebih awal dari waktu tulisan `live` sebelumnya + 250 ms. Bila jedanya sudah lewat, hash ditulis langsung; bila belum, satu timer menulis desain terbaru tepat saat jeda itu habis. Untuk geseran selama T ms, jumlah tulisan paling banyak ⌊T / 250⌋ + 1, atau 41 dalam 10 detik, untuk pointer maupun keyboard, jauh di bawah 100.
3. **`lastWritten`:** selama tulisan tertunda, `lastWritten` dan `waiting` tidak disentuh. Timer memanggil `publish(writeLink(design, pattern))` yang sudah ada, jadi aturan `holds > 0 → waiting` dan `earlierOnItsWay` tetap berlaku, dan `sync()` tidak menganggap hash lama di bilah alamat sebagai hash orang lain.
4. `sync()` membuang timer hanya bila ia memuat hash orang lain (SHR-01: hash yang ditempel tetap dimuat). `destroy()` membuang timer. `update()` tanpa `live` membuang timer lalu menulis langsung seperti sekarang, karena desain terbarunya ikut di tulisan itu.
5. `flush()` menulis tulisan tertunda sekarang juga, bila ada. Tidak dipanggil dari `change`; disediakan untuk Salin link di Sesi 10, yang perlu hash sama dengan desain saat disalin.
6. Riwayat tidak bertambah (tetap `replace`), dan hash tidak pernah terkirim ke server. Hash tertinggal paling lama 250 ms dari slider.

Kenapa tidak membatasi semua tulisan di satu tempat: Acak dan pilihan lain sudah satu tulisan per tindakan, dan tes Sesi 3 dan 4 memeriksa bahwa tulisan itu langsung terjadi. Dengan `live`, tes lama tidak berubah. Alternatifnya ada di [pertanyaan 3](#perlu-keputusan-fal).

### Isi baris dan lembar

- Halaman memasang `{#snippet patternContent()}` berisi `<PatternPanel>`, dan mengopernya ke `ControlPanel` (desktop) atau `BottomSheet` (di bawah 1024 px) menurut `wide`, sama seperti `exportContent`. Hanya satu salinan panel Pola ada di DOM, jadi ID tidak ganda.
- Tinggi lembar Pola mengikuti Sesi 4: `min(324px, max(132px, 100dvh − navbar − 320px))`, jadi di 360 × 640 sekitar 264 px. Isinya bergulir di dalam lembar (`.content`) bila tidak muat.
- Nilai papan yang dipakai (diambil sebagai nilai, bukan markup; T2): padding isi baris 4/16/20 px (sudah ada di `.body`), jarak ubin–kontrol 16 px desktop, 12 px desktop pendek, dan 12 px lembar, celah antarubin 8 px, padding ubin 8 px, jarak gambar–nama 6 px, nama 0.8125rem gaya `control`, tinggi slider 44 px, jarak label–slider 2 px, jarak antarkontrol 10 px, segmen setinggi 44 px dengan celah 6 px. Angka yang bukan token ditulis persis sebagai turunan token, seperti di Sesi 4: 6 px `calc(var(--space-1) * 1.5)`, 2 px `calc(var(--space-1) / 2)`, 10 px `calc(var(--space-1) * 2.5)`.
- **Ubin diam:** tepi 2 px `color-border-strong`. **Terpilih:** latar `color-selected` dan tepi 4 px, digambar dengan `border-width` 4 px dan padding dikurangi 2 px supaya ukuran ubin tidak bergeser (Choice dan PatternTile menyebut tepi, bukan bayangan). Dengan begitu `outline` hanya dipakai focus ring, karena di kelompok radio ubin terpilih sering juga yang terfokus (Hover, tekan, dan fokus: tiap keadaan mengubah properti berbeda).
- **Hover** (di dalam `@media (hover: hover)`): `color-surface-sunken` pada yang belum terpilih. **Tekan:** geser 2 px dengan `translate`, di dalam `prefers-reduced-motion: no-preference`, dengan `translate: 0px` sejak awal. **Fokus:** focus ring 3 px `color-focus` di luar tepi (`outline-offset` positif).
- **Mode warna paksa:** tepi 4 px tetap terlihat karena `border`. Tanda terpilih `outline: 3px solid Highlight` dengan `outline-offset: -3px` (Mode warna paksa); saat ubin terpilih juga terfokus, focus ring dipindah ke luar seperti `IconButton.svelte`, jadi keduanya terlihat. Gambar ubin dan gambar kartu diberi `forced-color-adjust: none` dengan tepi `CanvasText`.

---

## Cara menguji

**Unit (Vitest):**

- `param-text.test.ts`: `curve` 0.6 menjadi "60%" di en dan id, 0.05 menjadi "5%", `angle` 135 menjadi "135°" di en dan id (menangkap "135 deg"), `layers` 5 menjadi "5", `frequency` 2 menjadi "2". Setiap kunci di `params` keempat modul, dan setiap pilihan `choice`, punya label di `en.json` dan `id.json`.
- `thumbnails.test.ts`: konfigurasi render ubin memakai palet, latar, dan seed desain, parameter awal katalog (bukan parameter desain), varian sesuai tema, dan ukuran sesuai aspek; SVG ubin sama dengan `render()` untuk konfigurasi itu. Penjadwal dengan frame palsu: perubahan di frame N dirender paling cepat di N+2; perubahan di setiap frame menunda render; satu render untuk banyak perubahan; tidak memakai nama `falette:render`.
- `design-state.test.ts` (kasus baru, timer palsu): tulisan `live` pertama langsung; tulisan beruntun dalam 250 ms menjadi satu tulisan tertunda berisi nilai terakhir, ditulis tepat 250 ms sesudah tulisan sebelumnya; geseran 2 detik menulis paling banyak 9 kali; `flush()` menulis yang tertunda dan tidak menulis bila tidak ada; `update()` biasa membuang tulisan tertunda dan menulis langsung; hash yang ditempel saat ada tulisan tertunda dimuat dan tulisan tertunda dibuang; tulisan tertunda lalu `hold()` dan pelepasannya: desain tidak kembali ke hash lama dan hash tertunda ditulis; `destroy()` membuang tulisan tertunda.

**Browser (`tests/create-pattern.e2e.ts`, Chromium; Firefox dan WebKit di CI):**

- **Desktop 1440 × 900** (di atas batas 880 px, jadi tata letak biasa): baris Pola terbuka berisi empat ubin 4:3 urut Arcs, Hills, Waves, Gradient; ubin terpilih sesuai `p`; SVG tiap ubin sama dengan `render()` untuk palet, latar, seed desain, parameter awal, dan varian tema (pertanyaan 18); di tema gelap varian ubin gelap; slider dua baris (label dan nilai di atas penggeser).
- **Desktop pendek 1280 × 720** (bawaan Playwright): bentuk ubin dan slider sesuai jawaban pertanyaan 4 dan 6; kelima judul baris tetap terlihat saat Pola terbuka.
- Memilih Hills mengganti `p` dan `x` dalam satu tulisan, `x` berisi nilai awal Hills (pertanyaan 19); ringkasan baris berganti menjadi Hills; preview berganti.
- Keyboard: Tab masuk ke ubin terpilih saja; panah dan Home/End memindahkan fokus dan memilih; Tab berikutnya ke kontrol pertama. Segmen Jenis di Gradient sama. Ubin yang terpilih sekaligus terfokus menampilkan tepi 4 px dan focus ring.
- Slider: punya nama yang dapat diakses (label), `aria-valuetext` "60%" dan "135°", nilai tampil sama; panah kanan menaikkan satu langkah dan hash berisi `curve:0.65`; di `/id/create/` labelnya Indonesia.
- Mengganti parameter tidak merender ulang ubin (penghitung sendiri lewat `PerformanceObserver` untuk `falette:thumbnails`).
- Acak dan perubahan palet lewat hash merender ulang ubin sekali, dua frame atau lebih sesudah render preview, tidak di frame yang sama.
- **ENG-07:** slider digeser cepat (event `input` beruntun di banyak frame, plus satu ledakan dalam satu frame): jumlah `falette:render` tidak melebihi jumlah frame, dihitung dengan `PerformanceObserver` dan penghitung frame sendiri, bukan `getEntriesByName` (catatan Sesi 3).
- **SHR-01 dan T3 saat menggeser:** geseran terus-menerus selama T ms, dengan pointer dan dengan panah keyboard yang ditahan: `history.replaceState` dipanggil paling banyak ⌊T / 250⌋ + 1 kali (dihitung dari input pertama sampai 250 ms sesudah input terakhir), `history.length` tetap, tidak ada `hashchange`, tidak ada render ulang dari hash sendiri, fokus tetap di slider, dan `scrollY` tetap; paling lama 250 ms sesudah input terakhir, hash memuat nilai terakhir.
- Lembar di 390 × 844, 360 × 640, dan 800 × 1024: kartu Pola membuka lembar berisi panel yang sama; ubin 1:1 di ponsel dan 16:10 di tablet; di 360 × 640 semua ubin dan slider bisa dicapai dengan menggulir isi lembar, dan tidak ada yang keluar dari lembar; Selesai dan Esc tetap mengembalikan fokus ke kartu.
- Kartu Pola: gambar 1:1 dari engine untuk pola terpilih, sama dengan `render()` untuk konfigurasinya (bukan potongan preview), berganti saat pola berganti. Di desktop gambar kartu tidak dirender.
- Mode warna paksa (Chromium, `forcedColors: 'active'`): ubin terpilih punya `outline` 3 px; gambar ubin punya `forced-color-adjust: none`.
- axe terang dan gelap dengan baris Pola terbuka dan dengan lembar Pola terbuka.
- Lebar 360, 390, 800, 1280, dan 2560 px tanpa scroll mendatar; en dan id.
- Uji CSP dan uji ukuran JavaScript yang sudah ada tetap lulus; ukuran JavaScript awal Create dilaporkan.

**Tes Sesi 3 dan 4 dan dampaknya:**

| Tes | Dampak | Usul |
| --- | --- | --- |
| `create-state.e2e.ts`, semua tes tanpa viewport (bawaan 1280 × 720, desktop pendek): hitungan `falette:render` dan panggilan `replaceState` (mis. "renders once after loading", ENG-07, T3, Acak) | Baris Pola kini terbuka berisi ubin yang dirender saat dimuat | Tidak berubah: ubin memakai `falette:thumbnails` dan tidak pernah menulis hash. Bila salah satunya gagal, itu kesalahan kodeku, bukan alasan mengubah tes |
| `create-layout.e2e.ts`, gambar kartu Pola | Satu-satunya pemeriksaan adalah `src` berupa `data:image/svg+xml` | Tidak berubah; tetap lulus dengan gambar kecil dari engine |
| `create-layout.e2e.ts`, tes tanpa scroll halaman di 1024 × 640, 1280 × 800, dan 2560 × 1440 | Baris Pola kini berisi ubin dan slider | Tidak berubah: isi yang lebih tinggi bergulir di area gulir panel yang sudah ada |

Tidak ada tes lama yang kuubah. Bila tes lain gagal, kuperiksa kodenya dulu dan kulaporkan sebelum mengubah tes.

---

## Tabel teks ID dan EN

Kelompok baru `patternPanel` di tingkat atas `en.json` dan `id.json`, dengan urutan kunci sama di kedua berkas. Nama kelompok ubin memakai `create.section.pattern` yang sudah ada. Nama pola tidak diterjemahkan (nama produk dari `PATTERN_LIST`, seperti papan dan wireframe).

Label parameter memakai kunci per pola, supaya pola baru dengan kunci yang sama (mis. `height`) bisa punya arti lain. `t()` hanya menerima kunci literal (`MessageKey`), jadi `param-text.ts` mencari label lewat pembantu yang memeriksa ID pola dan kunci parameter terhadap kelompok `patternPanel` sebelum memanggil `t()`. Pola baru tetap tidak butuh perubahan komponen (ENG-03), tetapi butuh label di kamus; tes unit di atas membuat CI gagal bila labelnya belum ada, jadi Create tidak pernah mogok karena label hilang.

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `patternPanel.params.arcs.layers` | Lapisan | Layers | Papan; wireframe "Jumlah lapisan" ([pertanyaan 1](#perlu-keputusan-fal)) |
| `patternPanel.params.arcs.curve` | Kelengkungan | Curve | Papan, wireframe, PAT-02 |
| `patternPanel.params.arcs.focus` | Titik fokus | Focus point | Papan, wireframe, PAT-02 |
| `patternPanel.params.hills.layers` | Lapisan | Layers | Papan |
| `patternPanel.params.hills.height` | Tinggi | Height | Papan |
| `patternPanel.params.hills.softness` | Kelembutan | Softness | Papan |
| `patternPanel.params.waves.layers` | Lapisan | Layers | Papan |
| `patternPanel.params.waves.amplitude` | Amplitudo | Amplitude | Papan |
| `patternPanel.params.waves.frequency` | Frekuensi | Frequency | Papan |
| `patternPanel.params.gradient.type` | Jenis | Type | Papan |
| `patternPanel.params.gradient.angle` | Sudut | Angle | Papan |
| `patternPanel.params.gradient.spread` | Sebaran | Spread | Papan |
| `patternPanel.options.gradient.type.linear` | Linear | Linear | Papan |
| `patternPanel.options.gradient.type.radial` | Radial | Radial | Papan |

Teks English belum ada di PRD maupun papan; usulanku di kolom English. Nilai berformat ("60%", "135°") tidak masuk kamus; dibentuk `Intl.NumberFormat` menurut bahasa halaman.

**Teks yang tidak dibutuhkan sesi ini:** pesan modul pola gagal dimuat. Keempat modul dimuat sekaligus saat Create dibuka (Sesi 3); bila gagal, Create tetap bingkai kosong seperti sekarang. Memilih pola dan merender ubin memakai modul yang sudah ada di memori, jadi sesi ini tidak menambah jalur gagal baru dan tidak butuh teks itu. Teks itu baru dibutuhkan bila modul dimuat per ubin (ENG-10, P1) atau bila PRD menambahkan pesan untuk kegagalan awal.

---

## Perbedaan dan pertentangan

Rincian Sesi 5 di rencana induk ditulis sebelum desain akhir. Bila berbeda, PRD dan design system yang berlaku. Yang menyangkut jawaban FaL yang sudah tercatat tidak kuputuskan sendiri; semuanya masuk [Perlu keputusan FaL](#perlu-keputusan-fal).

| No. | Rencana induk atau sumber lain | PRD / design system | Usulku |
| --- | --- | --- | --- |
| 1 | Rencana induk: nilai tampil dengan koma desimal ("0,6"); wireframe juga "0,6" | Slider dan Field: nilai berformat seperti "60%" atau "135°", di teks dan `aria-valuetext`; papan memakai persen | Persen dan derajat (design system menang atas wireframe dan rincian sesi) |
| 2 | Jawaban 18 (a): "kotak 2:1 seperti wireframe" | PatternTile: 4:3 di panel, 1:1 di lembar ponsel, 16:10 di tablet; AccordionRow: 2:1 di desktop pendek | Aspek design system. Karena ini mengganti bagian dari jawaban FaL: [pertanyaan 4](#perlu-keputusan-fal) |
| 3 | Jawaban 18 (a): varian mengikuti tema website | Papan: ubin selalu memakai latar terang. PatternTile tidak mengatur varian di Create | Jawaban 18 (a): papan bukan PRD, dan design system tidak bertentangan |
| 4 | Jawaban 18 (a): parameter awal tiap pola | Papan: ubin pola terpilih memakai parameter yang sedang digeser | Jawaban 18 (a); ini juga yang menjaga ENG-07 |
| 5 | Jawaban 19 (a): parameter kembali ke nilai awal saat pola diganti | Papan mengingat parameter tiap pola selama kunjungan (pilihan 19 b) | Jawaban 19 (a) |
| 6 | Design system sendiri: catatan Slider meminta area sentuh 44 px di semua ukuran layar | Field dan AccordionRow: penggeser 32 px di desktop pendek | Pertentangan di dalam design system. Batas desktop pendek hanya soal tinggi, tanpa syarat jenis penunjuk, jadi tablet mendatar ≥ 1024 px dan < 880 px tinggi (mis. 1180 × 820) juga kena: [pertanyaan 6](#perlu-keputusan-fal) |
| 7 | Rencana induk: label parameter di kamus | Wireframe: "Jumlah lapisan" dan judul "Parameter Arcs"; papan: "Lapisan" tanpa judul | Papan ([pertanyaan 1](#perlu-keputusan-fal)) |
| 8 | Papan: slider Sudut berlangkah 5 | Skema `gradient.ts`: `angle` berlangkah 1; PAT-02 membentuk kontrol dari skema | Langkah 1 dari skema; mengubah skema mengubah hasil engine |
| 9 | Laporan Sesi 3: batas Safari 100 per 30 detik | Kode WebKit sekarang: 100 per 10 detik | 100 per 10 detik ([Penulisan hash](#penulisan-hash-saat-slider-digeser)) |
| 10 | Rencana induk Sesi 4 menyebut `Thumbnail.svelte` dipakai ulang di Sesi 5 | Tidak dibuat di Sesi 4 (laporan Sesi 4, catatan 3) | `PatternTile.svelte` dan `thumbnails.ts` baru di sesi ini |
| 11 | Akordeon di design system: `<details name>` tanpa JavaScript | Sesi 4 memakai `<button aria-expanded>` (jawaban 1 Sesi 4) | Tidak kuubah; isi Pola masuk ke wadah baris yang ada |
| 12 | Rencana induk: uji tangkapan layar desktop 1280 × 800 | AccordionRow: di bawah tinggi 880 px panel dirapatkan, jadi 1280 × 800 adalah desktop pendek | Tangkapan layar desktop biasa di 1440 × 900, ditambah desktop pendek 1280 × 800 |

### Di papan tetapi belum ada di PRD (menyentuh sesi ini)

Tidak kubangun tanpa keputusan FaL ([pertanyaan 5](#perlu-keputusan-fal)).

| No. | Di papan | Status di PRD | Usulku |
| --- | --- | --- | --- |
| B1 | Kata "seed N" di bawah preview sebagai tombol yang membuka keterangan arti seed | Seed yang terlihat adalah PAT-05 (P1) | Tunda |
| B2 | Tombol Urungkan, tautan Ulangi, dan Ctrl/Cmd+Z untuk Acak | PAT-06 (P1) | Tunda |
| B3 | Parameter tiap pola diingat selama kunjungan | Bertentangan dengan jawaban 19 (a) | Tunda |
| B4 | Ubin pola terpilih ikut berubah saat slider digeser | Bertentangan dengan jawaban 18 (a) | Tunda |
| B5 | Langkah Sudut 5 | Bertentangan dengan skema `gradient` | Tunda |
| B6 | Desktop pendek (tinggi di bawah 880 px): ubin 2:1, slider satu baris, jarak ubin–kontrol 12 px | Daftar "belum ada di PRD" di design system menyebut panel yang dirapatkan; Sesi 4 B7 hanya menyetujui judul baris 48 dan 44 px | Bangun, sebagai lanjutan B7 Sesi 4: tanpa itu kelima judul baris tidak muat saat Pola terbuka di laptop 1366 × 768 dan 1280 × 720 |

---

## Sesi lain yang berjalan bersamaan

- **Berkas yang tidak kusentuh:** `Preview.svelte` (Sesi 8), `src/lib/presets/` (Sesi 7), `src/lib/palettes/` (Sesi 6), komponen Home (Sesi 11b), `src/app.css`, `Icon.svelte`, dan `summary.ts`.
- **Berkas bersama yang kuubah sedikit:** halaman Create (snippet Pola, sambungan, flag `active`, gambar kartu), `ControlPanel` dan `BottomSheet` (satu prop dan satu wadah untuk Pola), `SummaryBar` (komentar prop), `design.svelte.ts` (opsi `live` dan `flush()`, tanpa mengubah perilaku `update()` biasa). Sesi lain yang menambah snippet untuk bagiannya akan menyentuh baris yang berdekatan; konflik merge di sana sederhana.
- **Kamus:** semua kunci baru di kelompok tingkat atas `patternPanel`, di akhir kedua berkas, supaya tidak bercampur dengan `create.*` yang juga diubah sesi lain.
- **Untuk Sesi 6:** color picker bisa memakai `update(patch, { live: true })` dari sesi ini, supaya geseran warna juga tidak melewati batas Safari. Ubin pola dirender ulang setelah geseran warna berhenti satu frame penuh.
- **Untuk Sesi 10:** Salin link memanggil `flush()` dulu, atau membaca desain, supaya link sama dengan desain walau hash masih tertunda.
- PR yang digabung belakangan disesuaikan dengan main dan CI-nya diulang (D2).

---

## Perlu keputusan FaL

Pilihan a adalah rekomendasiku.

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Label parameter.** Papan menulis "Lapisan" tanpa judul; wireframe menulis "Jumlah lapisan" dan judul "Parameter Arcs" di atas slider. | (a) Mengikuti papan: "Lapisan" (Layers), tanpa judul. (b) "Jumlah lapisan" (Number of layers), tanpa judul. (c) Seperti wireframe, dengan judul "Parameter {pola}"; teks judul perlu disetujui. |
| 2 | **Parameter gambar di kartu Pola** (ponsel dan tablet). | (a) Parameter yang sedang dipakai, seperti papan ponsel; gambar diperbarui setelah slider berhenti satu frame penuh, jadi tetap satu render preview per frame. (b) Parameter awal, sama dengan ubin, jadi slider tidak memengaruhi kartu sama sekali. (c) Tetap potongan tengah preview seperti Sesi 4. |
| 3 | **Penulisan hash saat slider digeser.** | (a) `update(…, { live: true })`: paling banyak satu tulisan per 250 ms selama digeser (41 per 10 detik), tulisan terakhir selalu menyusul; perilaku lain tidak berubah. (b) Semua tulisan hash dibatasi satu per 250 ms di satu tempat (`design.svelte.ts`); lebih aman untuk tindakan apa pun, tetapi beberapa tes Sesi 3 dan 4 perlu menunggu tulisan tertunda. (c) Hash hanya ditulis 500 ms setelah geseran berhenti (debounce); paling sedikit tulisan, tetapi hash tertinggal selama digeser. |
| 4 | **Aspek ubin.** Jawaban 18 (a) menyebut kotak 2:1 seperti wireframe; design system menyebut 4:3 di panel, 1:1 di lembar ponsel, 16:10 di tablet, dan 2:1 di desktop pendek (B6). Batas tablet tidak berangka di PatternTile; PRD menyebut tablet 768–1023 px; papan memakai lebar 600 px. | (a) Aspek design system menggantikan 2:1 dari jawaban 18 (a), B6 dibangun, dan 16:10 mulai 768 px seperti PRD. (b) Sama, tetapi 16:10 mulai 600 px seperti papan. (c) Tetap 2:1 di semua layar seperti jawaban 18 (a). |
| 5 | **B1–B5** di [Di papan tetapi belum ada di PRD](#di-papan-tetapi-belum-ada-di-prd-menyentuh-sesi-ini) (B6 ikut pertanyaan 4). | (a) Semua ditunda. (b) FaL memilih satu per satu. |
| 6 | **Tinggi penggeser slider di desktop pendek** ([pertentangan 6](#perbedaan-dan-pertentangan)). | (a) 44 px seperti catatan Slider: tetap satu baris, hanya lebih tinggi, dan aman untuk tablet mendatar yang memakai tata letak desktop. (b) 32 px seperti Field dan AccordionRow. |

---

## Setelah disetujui

1. Commit kecil per bagian: format nilai, label, dan penjadwal ubin (unit), `live`/`flush` di state desain, komponen panel dan sambungannya, tes browser, lalu laporan dan tangkapan layar (desktop 1440 × 900 dan ponsel 390 × 844, terang dan gelap; tablet 800 × 1024; desktop pendek 1280 × 800).
2. `npm run check`, `npm run lint`, `npm test`, `npm run build`, dan Playwright Chromium lokal; CI `verify` dan `e2e-chromium` hijau, hasil Firefox dan WebKit disebut di laporan.
3. Satu pemeriksa terpisah membaca diff sebelum laporan, seperti Sesi 4.
4. Laporan menyebut ID kebutuhan, hasil uji, ukuran JavaScript awal Create, waktu render ubin, dan yang belum diuji (perangkat nyata, Safari iOS sungguhan untuk batas `replaceState`).
