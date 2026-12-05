# Sesi 5: Panel Pola — rencana

Sesi 5 dari [rencana Fase 1b](../rencana.md), gelombang 3 (D2).

**Status:** menunggu persetujuan FaL. Belum ada kode. Pertanyaan yang perlu dijawab ada di [Perlu keputusan FaL](#perlu-keputusan-fal).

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
| `src/lib/components/create/PatternPanel.svelte` | Baru | Kisi empat ubin (`radiogroup`) dan kontrol parameter pola terpilih. Dipakai di baris desktop dan lembar | PAT-01, PAT-02, PAT-03 |
| `src/lib/components/create/PatternTile.svelte` | Baru | Satu ubin: `<button role="radio">`, gambar dari engine, nama pola | PAT-03 |
| `src/lib/components/create/ParamControl.svelte` | Baru | Satu kontrol dari satu `ParamDef`: slider berlabel dengan nilai berformat, atau segmen untuk `choice` | PAT-02 |
| `src/lib/components/create/param-format.ts` | Baru | Format nilai slider ("60%", "135°", "5") per bahasa lewat `Intl.NumberFormat`, tanpa Svelte | PAT-02 |
| `src/lib/components/create/thumbnails.svelte.ts` | Baru | Render ubin: aspek per tata letak, isi menurut jawaban 18 (a), dijadwalkan terpisah dari preview | PAT-03, ENG-07 |
| `src/lib/components/create/radio-group.ts` | Baru | Pindah fokus dan pilih dengan panah, Home, End di kelompok radio (satu pemberhentian Tab) | NFR Aksesibilitas |
| `src/lib/components/create/design.svelte.ts` | Ubah | `update(patch, { live: true })`: hash ditulis tertunda saat digeser, plus `flush()` | SHR-01 |
| `src/lib/components/create/ControlPanel.svelte` | Ubah | Prop snippet `patternContent` dan wadah isi baris Pola, seperti `exportContent` | 8.1 |
| `src/lib/components/create/BottomSheet.svelte` | Ubah | Prop snippet `patternContent` dan wadah bagian Pola | 8.1 |
| `src/lib/components/create/SummaryBar.svelte` | Ubah | Hanya komentar prop `thumbnail` (isinya kini gambar kecil pola, bukan potongan preview); markup tetap | 8.1 |
| `src/routes/[lang=lang]/create/+page.svelte` | Ubah | Snippet `patternContent`, sambungan pilih pola dan ubah parameter, sumber gambar kartu Pola | 8.1, PAT-01 |
| `src/lib/i18n/en.json`, `id.json` | Ubah | Kelompok baru `patternPanel` di tingkat atas (lihat [Tabel teks](#tabel-teks-id-dan-en)) | NFR Bahasa |
| `tests/create/param-format.test.ts` | Baru | Format nilai di en dan id | PAT-02 |
| `tests/create/thumbnails.test.ts` | Baru | Konfigurasi render ubin: palet, latar, seed, parameter awal, varian, aspek | PAT-03 |
| `tests/create/design-state.test.ts` | Ubah (tambah) | Kasus baru untuk `live` dan `flush`; kasus lama tidak diubah | SHR-01 |
| `tests/create-pattern.e2e.ts` | Baru | Tes browser panel Pola | PAT-01–03, ENG-07, SHR-01, T3 |
| `docs/laporan/fase-1b/05-panel-pola/` | Baru | Rencana ini, lalu `laporan.md` dan tangkapan layar | |

`ControlPanel` dan `BottomSheet` hanya mendapat satu prop dan satu wadah untuk Pola. `Icon.svelte`, `summary.ts`, `src/app.css`, engine, modul pola, `link.ts`, snapshot ENG-08, `Preview.svelte`, `src/lib/palettes/`, `src/lib/presets/`, dan komponen Home tidak disentuh. Tidak ada dependensi baru. Versi engine tetap 1.

Rencana induk menyebut `Thumbnail.svelte` (Sesi 4, tidak dibuat) dan dua berkas untuk Sesi 5 (`PatternPanel.svelte`, `ParamControl.svelte`). Berkas tambahan di atas memisahkan logika tanpa Svelte supaya bisa diuji unit.

---

## Cara kerja

### Ubin pola (PAT-01, PAT-03)

- Empat `<button role="radio" aria-checked>` di dalam `<div role="radiogroup" aria-label="Pola">` (Choice, PatternTile). Satu pemberhentian Tab: ubin terpilih `tabindex="0"`, yang lain `-1`. Panah kiri/kanan/atas/bawah, Home, dan End memindahkan fokus sekaligus memilih (Pintasan keyboard, Choice). Akordeon sendiri tetap tanpa navigasi panah (Akordeon).
- Memilih pola memanggil `designState.update({ pattern, params: normalizeParams(module.params, {}) })`: parameter kembali ke nilai awal katalog (jawaban 19 a). `p` dan `x` berubah di hash dalam satu tulisan.
- Isi gambar mengikuti jawaban 18 (a): palet, latar, dan seed desain yang sedang dipakai, parameter awal tiap pola, dan varian mengikuti tema website (`data-theme` di `<html>`, dibaca lewat `theme.svelte.ts` yang sudah dipasang `ThemeToggle`). Gambar ditampilkan sebagai `<img src="data:image/svg+xml,…" alt="">` seperti preview; namanya ada di teks ubin, jadi gambar dekoratif.
- **Aspek** (PatternTile): 4:3 di panel desktop, 2:1 di panel desktop yang pendek (tinggi di bawah 880 px, AccordionRow), 1:1 di lembar ponsel, 16:10 di lembar tablet. Ukuran render mengikuti aspek itu (lebar 320 px, mis. 320 × 240 untuk 4:3), karena komposisi engine menyesuaikan rasio (DEV-05), bukan dipotong dari satu gambar. Aspek dipilih dengan `matchMedia` memakai batas yang sama dengan CSS; hanya keempat ubin untuk aspek yang sedang tampil yang dirender. Batas tablet: [pertanyaan 4](#perlu-keputusan-fal).
- **Kapan dirender:** hanya saat bagian Pola terbuka (baris desktop atau lembar), dan dirender ulang bila palet, latar, seed, tema, atau aspek berubah. Parameter tidak memengaruhi ubin, jadi slider tidak pernah memicu render ubin.

### ENG-07 dengan ubin yang ikut berubah (jawaban 18 a)

- Preview tetap memakai penjadwalnya sendiri (`Preview.svelte`, tidak diubah): paling banyak satu render per frame.
- Ubin memakai jadwal terpisah: setelah perubahan palet, latar, seed, atau tema, keempat ubin dirender sekali, **setelah perubahan berhenti satu frame** (frame berikutnya yang tidak membawa perubahan baru). Saat palet digeser terus di color picker Sesi 6, ubin menunggu sampai geseran berhenti, jadi tiap frame tetap berisi paling banyak satu render preview. Saat Acak, ubin muncul satu frame setelah preview.
- Slider parameter tidak mengubah apa pun yang dibaca ubin, jadi selama slider digeser yang berjalan hanya render preview.
- Render keempat ubin diukur dengan `performance.measure('falette:thumbnails')` dan dilaporkan (median di Chromium lokal, desktop dan profil CPU 4× lebih lambat). Ini bukan render preview, jadi tidak dihitung sebagai `falette:render`.

### Gambar kecil di kartu Pola (ponsel dan tablet)

Kartu Pola sekarang memotong bagian tengah gambar preview (`onrender` dari `Preview.svelte`), dan untuk Arcs potongan itu hampir kosong. Usulku: **kartu memakai gambar 1:1 pola terpilih dari jadwal ubin**, dirender di kanvas persegi sendiri seperti papan ponsel (28 × 28 px tampil, render 1:1). Isinya sama dengan ubin (palet, latar, seed, tema), dengan parameter: [pertanyaan 2](#perlu-keputusan-fal). Gambar kartu dirender di jadwal yang sama dengan ubin, termasuk saat bagian Pola tertutup, karena kartu selalu terlihat di bawah 1024 px. Satu render kecil, bukan empat.

Akibatnya halaman tidak lagi mengoper `onrender` ke `Preview`. Prop itu opsional dan tetap ada di `Preview.svelte`, yang milik Sesi 8; aku tidak menghapusnya. Laporan akan mencatat bahwa prop itu tidak dipakai lagi, supaya Sesi 8 bisa menghapusnya bila setuju.

### Kontrol parameter (PAT-02)

- Dibentuk dari `pattern.params` urut skema. `number` menjadi `<label>` berisi nama di kiri, nilai di kanan (`tabular-nums`, `color-text-muted`), dan `<input type="range" min max step>` di bawahnya (Slider, Field). `choice` menjadi segmen: kelompok `radiogroup` bernama lewat `aria-labelledby`, tombol `role="radio"`, yang aktif berisi `color-accent` dengan teks `color-on-accent` (Choice).
- **Nilai** ditulis lewat `normalizeParams`, jadi hash berisi `curve:0.6`, bukan `0.6000000000000001`.
- **Format nilai** (Slider, Field): parameter 0–1 sebagai persen ("60%"), `angle` sebagai derajat ("135°"), lainnya angka bulat ("5"). Format yang sama ditulis di `aria-valuetext`. Aturan pilih format: `min` 0 dan `max` 1 berarti persen; kunci `angle` berarti derajat; selebihnya angka. Rencana induk menulis "0,6" dengan koma desimal; lihat [pertentangan 1](#perbedaan-dan-pertentangan).
- **Layar desktop pendek** (tinggi di bawah 880 px): slider satu baris, label 104 px, penggeser 32 px, nilai 40 px rata kanan (Field, AccordionRow). Lihat [pertentangan 6](#perbedaan-dan-pertentangan).
- Tidak ada judul "Parameter Arcs" di atas slider: wireframe memuatnya, papan tidak. Design system yang berlaku untuk tampilan.

### Penulisan hash saat slider digeser

**Verifikasi batas Safari.** Di kode WebKit saat ini (`Source/WebCore/page/History.cpp`, cabang main), `pushState` dan `replaceState` berbagi satu penghitung per jendela utama dengan batas **100 panggilan per 10 detik** (`stateObjectTimeSpan { 10_s }`, `perStateObjectTimeSpanLimit = 100`). Panggilan ke-101 dalam jendela itu melempar `SecurityError` "Attempt to use history.replaceState() more than 100 times per 10 seconds". Panggilan dengan URL yang sama tetap dihitung. Laporan Sesi 3 menduga 100 per 30 detik: itu angka versi WebKit yang lebih lama; yang sekarang lebih ketat. Chromium dan Firefox juga membatasi, dengan angka yang belum kuverifikasi dari kode sumbernya. Sumber: [History.cpp di WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/page/History.cpp), [WebKit bug 257269](https://bugs.webkit.org/show_bug.cgi?id=257269), [Blink-dev PSA](https://groups.google.com/a/chromium.org/g/blink-dev/c/TyvBybEFIKU), [Mozilla bug 1314912](https://bugzilla.mozilla.org/show_bug.cgi?id=1314912).

**Masalahnya.** `goto(…, { shallow: true, replace: true })` memanggil `history.replaceState` sekali per tulisan. Slider memicu `input` di setiap langkah: geseran cepat di layar 60 Hz bisa lebih dari 100 tulisan dalam 10 detik, dan menahan panah di keyboard sekitar 30 per detik. Setelah batas terlewati, tulisan berikutnya gagal dan hash tertinggal dari desain.

**Usulku:** `designState.update(patch, { live: true })` untuk perubahan yang datang beruntun dari satu gerakan (event `input` slider; Sesi 6 bisa memakainya untuk color picker).

- Desain berubah seketika, jadi preview tetap mengikuti setiap frame (ENG-07).
- Hash ditulis paling banyak sekali per 250 ms: tulisan pertama langsung, lalu tulisan terakhir yang tertunda ditulis setelah jeda itu. Itu paling banyak 40 tulisan per 10 detik dari slider, jauh di bawah 100, dan masih menyisakan ruang untuk Acak dan pilihan lain.
- `change` (jari atau tetikus dilepas, atau panah keyboard dilepas) memanggil `flush()`: tulisan yang tertunda langsung ditulis, jadi hash selalu sama dengan desain begitu gerakan selesai.
- `update()` tanpa `live` tetap seperti sekarang (satu tulisan langsung) dan sekaligus membuang tulisan tertunda yang lebih lama. Navigasi ke URL lain (`hold()`) dan `destroy()` juga menulis atau membuang tulisan tertunda dengan aturan yang sudah ada. Hash yang ditempel orang lain selama tulisan tertunda tetap dimuat (SHR-01), dan tulisan tertunda dibuang.
- Riwayat tidak bertambah (tetap `replace`), dan hash tidak pernah terkirim ke server. Selama paling lama 250 ms hash tertinggal satu langkah dari slider; Salin link di Sesi 10 sebaiknya membaca desain, bukan `location.hash`. Catatan ini masuk laporan.

Kenapa tidak membatasi semua tulisan di satu tempat: Acak dan pilihan lain sudah satu tulisan per tindakan, dan tes Sesi 3 dan 4 memeriksa bahwa tulisan itu langsung terjadi. Dengan `live`, tes lama tidak berubah. Alternatifnya ada di [pertanyaan 3](#perlu-keputusan-fal).

### Isi baris dan lembar

- Halaman memasang `{#snippet patternContent()}` berisi `<PatternPanel>`, dan mengopernya ke `ControlPanel` (desktop) atau `BottomSheet` (di bawah 1024 px) menurut `wide`, sama seperti `exportContent`. Hanya satu salinan panel Pola ada di DOM, jadi ID tidak ganda.
- Tinggi lembar Pola tetap 324 px (Sesi 4, B9). Isinya bergulir di dalam lembar bila tidak muat.
- Nilai papan yang dipakai (diambil sebagai nilai, bukan markup; T2): padding isi baris 4/16/20 px (sudah ada di `.body`), jarak ubin–kontrol 16 px desktop dan 12 px lembar, celah antarubin 8 px, padding ubin 8 px, jarak gambar–nama 6 px, nama 0.8125rem gaya `control`, tinggi slider 44 px, jarak label–slider 2 px, segmen setinggi 44 px dengan celah 6 px. Angka yang bukan token diganti turunan token seperti di Sesi 4: 6 px menjadi `calc(var(--space-1) * 1.5)`, 2 px menjadi `calc(var(--space-1) / 2)`, dan jarak antarkontrol 10 px di papan menjadi `--space-3` (12 px).
- Ubin diam: tepi 2 px `color-border-strong`. Terpilih: latar `color-selected` dan tepi 4 px (tepi 2 px ditambah cincin dalam 2 px). Karena mode warna paksa membuang `box-shadow`, cincin dalam digambar dengan `outline` sisipan dan tanda terpilih di mode itu `outline: 3px solid Highlight` (Mode warna paksa). Hover (di dalam `@media (hover: hover)`) memberi `color-surface-sunken` pada yang belum terpilih; tekan menggeser 2 px dengan `translate` di dalam `prefers-reduced-motion: no-preference`; fokus memberi focus ring 3 px `color-focus`. Gambar ubin dan gambar kartu diberi `forced-color-adjust: none` dengan tepi `CanvasText` di mode warna paksa.

---

## Cara menguji

**Unit (Vitest):**

- `param-format.test.ts`: `curve` 0.6 menjadi "60%" di en dan id, `angle` 135 menjadi "135°", `layers` 5 menjadi "5", `frequency` 2 menjadi "2"; 0.05 menjadi "5%".
- `thumbnails.test.ts`: konfigurasi render ubin memakai palet, latar, dan seed desain, parameter awal katalog (bukan parameter desain), varian sesuai tema, dan ukuran sesuai aspek; SVG ubin sama dengan `render()` untuk konfigurasi itu.
- `design-state.test.ts` (kasus baru): tulisan `live` pertama langsung; tulisan beruntun dalam 250 ms menjadi satu tulisan tertunda dengan nilai terakhir (dengan timer palsu); `flush()` menulis yang tertunda dan tidak menulis bila tidak ada; `update()` biasa membuang tulisan tertunda; hash yang ditempel saat ada tulisan tertunda dimuat dan tulisan tertunda dibuang; `destroy()` membuang tulisan tertunda.

**Browser (`tests/create-pattern.e2e.ts`, Chromium; Firefox dan WebKit di CI):**

- Desktop 1280 × 800: baris Pola terbuka berisi empat ubin urut Arcs, Hills, Waves, Gradient; ubin terpilih sesuai `p`; SVG tiap ubin sama dengan `render()` untuk palet, latar, seed desain, parameter awal, dan varian tema (pertanyaan 18); di tema gelap varian ubin gelap.
- Memilih Hills mengganti `p` dan `x` dalam satu tulisan, `x` berisi nilai awal Hills (pertanyaan 19); ringkasan baris berganti menjadi Hills; preview berganti.
- Keyboard: Tab masuk ke ubin terpilih saja; panah dan Home/End memindahkan fokus dan memilih; Tab berikutnya ke kontrol pertama. Segmen Jenis di Gradient sama.
- Slider: punya nama yang dapat diakses (label), `aria-valuetext` "60%" dan "135°", nilai tampil sama; panah kanan menaikkan satu langkah dan hash berisi `curve:0.65`, bukan angka pecahan panjang; di `/id/create/` labelnya Indonesia.
- Mengganti parameter tidak merender ulang ubin (penghitung sendiri lewat `PerformanceObserver` untuk `falette:thumbnails`).
- Acak dan perubahan palet lewat hash merender ulang ubin sekali, sesudah render preview, tidak di frame yang sama.
- **ENG-07:** slider digeser cepat (event `input` beruntun di banyak frame, plus satu ledakan dalam satu frame): jumlah `falette:render` tidak melebihi jumlah frame, dihitung dengan `PerformanceObserver` dan penghitung frame sendiri, bukan `getEntriesByName` (catatan Sesi 3).
- **SHR-01 dan T3 saat menggeser:** selama 2 detik geseran terus-menerus, `history.replaceState` dipanggil paling banyak 9 kali (satu langsung, lalu satu per 250 ms), `history.length` tetap, tidak ada `hashchange`, tidak ada render ulang dari hash sendiri, fokus tetap di slider, dan `scrollY` tetap; setelah `change`, hash memuat nilai terakhir.
- Lembar di 390 × 844 dan 800 × 1024: kartu Pola membuka lembar berisi panel yang sama; ubin 1:1 di ponsel dan 16:10 di tablet; slider dan ubin bisa dipakai; Selesai dan Esc tetap mengembalikan fokus ke kartu.
- Kartu Pola: gambar 1:1 dari engine untuk pola terpilih (bukan potongan preview), berganti saat pola berganti.
- Layar pendek 1280 × 720: ubin 2:1, slider satu baris, kelima judul baris tetap terlihat saat Pola terbuka.
- Mode warna paksa (Chromium, `forcedColors: 'active'`): ubin terpilih punya `outline` 3 px; gambar ubin punya `forced-color-adjust: none`.
- axe terang dan gelap dengan baris Pola terbuka dan dengan lembar Pola terbuka.
- Lebar 360, 390, 800, 1280, dan 2560 px tanpa scroll mendatar; en dan id.
- Uji CSP dan uji ukuran JavaScript yang sudah ada tetap lulus; ukuran JavaScript awal Create dilaporkan.

**Tes Sesi 3 dan 4 yang mungkin berubah:**

| Tes | Kenapa bisa berubah | Usul |
| --- | --- | --- |
| `create-layout.e2e.ts`, kartu ponsel (visual kartu Pola) | Bila tes memeriksa bahwa gambar kartu adalah gambar preview Terang, isinya kini gambar kecil pola sendiri | Harapan disamakan: gambar dari engine untuk pola terpilih, 28 × 28 |
| `create-layout.e2e.ts`, "five rows in order, Pattern open" dan tes tanpa scroll di 1024 × 640 | Baris Pola kini berisi ubin dan slider, bukan kosong | Tidak berubah bila tetap lulus; bila panel jadi lebih tinggi dari layar, area gulir panel yang menampungnya (sudah ada), dan tesnya tetap |

Selain dua kemungkinan itu, tidak ada tes lama yang kuubah. Bila tes lain gagal, kuperiksa kodenya dulu dan kulaporkan sebelum mengubah tes.

---

## Tabel teks ID dan EN

Kelompok baru `patternPanel` di tingkat atas `en.json` dan `id.json`, dengan urutan kunci sama di kedua berkas. Nama pola tidak diterjemahkan (nama produk dari `PATTERN_LIST`, seperti papan dan wireframe). Label parameter memakai kunci per pola, supaya pola baru dengan kunci yang sama (mis. `height`) bisa punya arti lain tanpa mengubah UI (ENG-03).

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `patternPanel.label` | Pola | Pattern | Nama `radiogroup`; sama dengan judul bagian di papan |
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

Rincian Sesi 5 di rencana induk ditulis sebelum desain akhir. Bila berbeda, PRD dan design system yang berlaku.

| No. | Rencana induk atau sumber lain | PRD / design system | Yang kupakai |
| --- | --- | --- | --- |
| 1 | Rencana induk: nilai tampil dengan koma desimal ("0,6"); wireframe juga "0,6" | Slider dan Field: nilai berformat seperti "60%" atau "135°", di teks dan `aria-valuetext`; papan memakai persen | Persen dan derajat (design system) |
| 2 | Jawaban 18 (a): kotak 2:1 seperti wireframe | PatternTile: 4:3 di panel, 1:1 di lembar ponsel, 16:10 di tablet; AccordionRow: 2:1 di desktop pendek | Aspek design system; 2:1 hanya di desktop pendek |
| 3 | Jawaban 18 (a): varian mengikuti tema website | Papan: ubin selalu memakai latar terang. PatternTile tidak mengatur varian di Create | Jawaban 18 (a), karena papan bukan PRD dan design system tidak bertentangan |
| 4 | Jawaban 18 (a): parameter awal tiap pola | Papan: ubin pola terpilih memakai parameter yang sedang digeser | Jawaban 18 (a); ini juga yang menjaga ENG-07 |
| 5 | Jawaban 19 (a): parameter kembali ke nilai awal saat pola diganti | Papan mengingat parameter tiap pola selama kunjungan (pilihan 19 b) | Jawaban 19 (a) |
| 6 | Slider: area sentuh 44 px di semua ukuran layar | Field dan AccordionRow: penggeser 32 px di desktop pendek | 32 px di desktop pendek, karena aturannya lebih khusus dan hanya berlaku di desktop dengan penunjuk halus; 32 px tetap di atas 24 px WCAG 2.2 AA. Bila FaL memilih 44 px, slider satu baris di layar pendek tetap 44 px |
| 7 | Rencana induk: label parameter di kamus | Wireframe: "Jumlah lapisan" dan judul "Parameter Arcs"; papan: "Lapisan" tanpa judul | Papan ([pertanyaan 1](#perlu-keputusan-fal)) |
| 8 | Papan: slider Sudut berlangkah 5 | Skema `gradient.ts`: `angle` berlangkah 1; PAT-02 membentuk kontrol dari skema | Langkah 1 dari skema; mengubah skema mengubah hasil engine |
| 9 | Laporan Sesi 3: batas Safari 100 per 30 detik | Kode WebKit sekarang: 100 per 10 detik | 100 per 10 detik ([Penulisan hash](#penulisan-hash-saat-slider-digeser)) |
| 10 | Rencana induk Sesi 4 menyebut `Thumbnail.svelte` dipakai ulang di Sesi 5 | Tidak dibuat di Sesi 4 (laporan Sesi 4, catatan 3) | `PatternTile.svelte` dan `thumbnails.svelte.ts` baru di sesi ini |
| 11 | Akordeon di design system: `<details name>` tanpa JavaScript | Sesi 4 memakai `<button aria-expanded>` (jawaban 1 Sesi 4) | Tidak kuubah; isi Pola masuk ke wadah baris yang ada |

### Di papan tetapi belum ada di PRD (menyentuh sesi ini)

Tidak kubangun. FaL memutuskan satu per satu; jawabanku "tunda" untuk semuanya.

| No. | Di papan | Status di PRD |
| --- | --- | --- |
| B1 | Kata "seed N" di bawah preview sebagai tombol yang membuka keterangan arti seed | Seed yang terlihat adalah PAT-05 (P1) |
| B2 | Tombol Urungkan, tautan Ulangi, dan Ctrl/Cmd+Z untuk Acak | PAT-06 (P1) |
| B3 | Parameter tiap pola diingat selama kunjungan | Bertentangan dengan jawaban 19 (a) |
| B4 | Ubin pola terpilih ikut berubah saat slider digeser | Bertentangan dengan jawaban 18 (a) |
| B5 | Langkah Sudut 5 | Bertentangan dengan skema `gradient` |

---

## Sesi lain yang berjalan bersamaan

- **Berkas yang tidak kusentuh:** `Preview.svelte` (Sesi 8), `src/lib/presets/` (Sesi 7), `src/lib/palettes/` (Sesi 6), komponen Home (Sesi 11b), `src/app.css`, `Icon.svelte`, dan `summary.ts`.
- **Berkas bersama yang kuubah sedikit:** halaman Create (snippet Pola, sambungan, sumber gambar kartu), `ControlPanel` dan `BottomSheet` (satu prop dan satu wadah untuk Pola), `SummaryBar` (komentar prop), `design.svelte.ts` (opsi `live` dan `flush()`, tanpa mengubah perilaku `update()` biasa). Sesi lain yang menambah snippet untuk bagiannya akan menyentuh baris yang berdekatan; konflik merge di sana sederhana.
- **Kamus:** semua kunci baru di kelompok tingkat atas `patternPanel`, di akhir kedua berkas, supaya tidak bercampur dengan `create.*` yang juga diubah sesi lain.
- **Untuk Sesi 6:** color picker bisa memakai `update(patch, { live: true })` dan `flush()` dari sesi ini, supaya geseran warna juga tidak melewati batas Safari. Ubin pola dirender ulang setelah geseran warna berhenti satu frame.
- PR yang digabung belakangan disesuaikan dengan main dan CI-nya diulang (D2).

---

## Perlu keputusan FaL

Pilihan a adalah rekomendasiku.

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Label parameter.** Papan menulis "Lapisan" tanpa judul; wireframe menulis "Jumlah lapisan" dan judul "Parameter Arcs" di atas slider. | (a) Mengikuti papan: "Lapisan" (Layers), tanpa judul. (b) "Jumlah lapisan" (Number of layers), tanpa judul. (c) Seperti wireframe, dengan judul "Parameter {pola}"; teks judul perlu disetujui. |
| 2 | **Parameter gambar di kartu Pola** (ponsel dan tablet). | (a) Parameter yang sedang dipakai, seperti papan ponsel; gambar diperbarui setelah slider berhenti satu frame, jadi tetap satu render preview per frame. (b) Parameter awal, sama dengan ubin, jadi slider tidak memengaruhi kartu sama sekali. (c) Tetap potongan tengah preview seperti Sesi 4. |
| 3 | **Penulisan hash saat slider digeser.** | (a) `update(…, { live: true })`: tulisan pertama langsung, lalu paling banyak satu per 250 ms, dan `flush()` saat slider dilepas; perilaku lain tidak berubah. (b) Semua tulisan hash dibatasi satu per 250 ms di satu tempat (`design.svelte.ts`); lebih aman untuk tindakan apa pun, tetapi beberapa tes Sesi 3 dan 4 perlu menunggu tulisan tertunda. (c) Hash hanya ditulis saat `change` (slider dilepas); paling sedikit tulisan, tetapi hash tertinggal selama digeser. |
| 4 | **Batas lebar ubin 16:10 (tablet).** PatternTile menyebut tablet tanpa angka; PRD menyebut tablet 768–1023 px; papan memakai lebar 600 px. | (a) 768 px seperti PRD. (b) 600 px seperti papan. |
| 5 | **B1–B5** di [Di papan tetapi belum ada di PRD](#di-papan-tetapi-belum-ada-di-prd-menyentuh-sesi-ini). | (a) Semua ditunda. (b) FaL memilih satu per satu. |
| 6 | **Area sentuh slider di desktop pendek** ([pertentangan 6](#perbedaan-dan-pertentangan)). | (a) 32 px seperti Field dan AccordionRow. (b) 44 px seperti catatan Slider. |

---

## Setelah disetujui

1. Commit kecil per bagian: format nilai dan jadwal ubin (unit), `live`/`flush` di state desain, komponen panel dan sambungannya, tes browser, lalu laporan dan tangkapan layar (desktop 1280 × 800 dan ponsel 390 × 844, terang dan gelap; tablet 800 × 1024; desktop pendek 1280 × 720).
2. `npm run check`, `npm run lint`, `npm test`, `npm run build`, dan Playwright Chromium lokal; CI `verify` dan `e2e-chromium` hijau, hasil Firefox dan WebKit disebut di laporan.
3. Satu pemeriksa terpisah membaca diff sebelum laporan, seperti Sesi 4.
4. Laporan menyebut ID kebutuhan, hasil uji, ukuran JavaScript awal Create, waktu render ubin, dan yang belum diuji (perangkat nyata, Safari iOS sungguhan untuk batas `replaceState`).
