# Sesi 4: Tata letak Create, Acak, dan Unduh — rencana

Sesi 4 dari [rencana Fase 1b](../rencana.md).

**Status:** menunggu persetujuan FaL. Belum ada kode. Pertanyaan yang perlu dijawab ada di [Perlu keputusan FaL](#perlu-keputusan-fal).

**Pengecekan awal:**

- main `9a8c82f` (PR #22) sudah memuat Sesi 2 dan Sesi 3: `docs/laporan/fase-1b/02-navbar/laporan.md` dan `03-desain-hash-preview/laporan.md` ada, `src/app.css` berisi token design system (mis. `--color-coral`, `--shadow-pop`, `--color-surface-sunken`), dan `src/lib/components/create/` berisi `design.svelte.ts`, `Preview.svelte`, `layout.ts`, serta `LinkNotice.svelte`. Branch `claude/quirky-mayer-klx894` dimulai dari main itu.
- Sesi 11 (Home statis) berjalan bersamaan di branch lain (D2, gelombang 2). Aturan agar kami tidak bentrok ada di [Sesi 11 berjalan bersamaan](#sesi-11-berjalan-bersamaan).
- Rincian Sesi 4 di rencana induk ditulis sebelum desain akhir. Tiap perbedaannya dengan PRD dan design system ada di [Perbedaan dan pertentangan](#perbedaan-dan-pertentangan); PRD dan design system yang berlaku.

**Bahan yang dibaca:** AGENTS.md; rencana induk (bagian 3, Sesi 4, T2, T4, U3, D2); PRD 8.1, PAT-04, EXP-01, EXP-04 sampai EXP-07, DEV-02, NFR Aksesibilitas, dan Lampiran A; `docs/design-system/implementation.md` (Akordeon, Lembar bawah Create, Panggung preview Create, Tombol Unduh nonaktif, Pintasan keyboard, "Create: yang digambar di artboard tetapi belum ada di PRD", dan Pemberitahuan link); `docs/design-system/README.md`; catatan komponen AccordionRow, Button, Choice, dan PatternTile; laporan Sesi 2 dan Sesi 3 (catatan untuk sesi lain dan hal terbuka); serta kode `src/lib/components/create/`, `src/lib/export/`, dan `src/lib/presets/`.

**Papan desain yang terbaca.** Dari kanvas "Falette — Desain UI baru" aku membaca kode sumber kedelapan papan Create lewat berkasnya: Create terang dan gelap (`Create.dc.html`, `CreateDark.dc.html`), Create ponsel terang dan gelap, Create tablet terang dan gelap, "Create, keadaan gagal" (`CreateStates.dc.html`), dan "Create, ukuran di luar batas" (`CreateStates2.dc.html`). Papan terang dan gelap memakai markup yang sama dan hanya berbeda tema; papan tablet memakai markup papan ponsel; kedua papan keadaan memakai markup desktop dengan keadaan awal lain (Ekspor terbuka dengan ekspor gagal; Perangkat terbuka dengan ukuran Custom 9000 px). Yang kubaca adalah markup, CSS, dan skripnya, bukan gambar papan yang dirender. Tautan `#page-dcb81aee8d83` yang FaL kirim menunjuk ke kanvas yang sama; `canvas.json` tidak mencatat halaman bernama itu, jadi aku membaca semua papan Create.

---

## Cakupan

| ID | Yang dikerjakan di Sesi 4 | Yang menunggu sesi lain |
| --- | --- | --- |
| Bagian 8.1 | Desktop (≥ 1024 px): preview di kiri, panel akordeon lima baris di kanan, setinggi satu layar tanpa scroll halaman. Di bawah 1024 px: preview, bilah ringkasan lima kartu, dan lembar dari bawah. Bar aksi Acak dan Unduh selalu terlihat. Judul baris dan kartu menampilkan pilihan aktif. | Isi kelima bagian (Sesi 5 sampai 10). Baris dan lembar yang dibuka di Sesi 4 hanya memuat judul, kecuali baris Ekspor untuk pesan PNG (lihat EXP-06 dan EXP-07). Menyembunyikan bar aksi saat keyboard terbuka: baru perlu saat ada isian teks (Sesi 6 dan 7). |
| PAT-04 | Tombol Acak dan pintasan R hanya mengganti seed | |
| EXP-01, EXP-05 | Unduh PNG berdimensi persis ukuran desain, dengan nama `falette-{pola}-{mode}-{lebar}x{tinggi}-{seed}.png`, memakai `svgToPng`, `exportFileName`, dan `downloadFile` dari Fase 1a | SVG dan Kode SVG (Sesi 10) |
| EXP-04 | Varian yang diunduh mengikuti tampilan preview. Selama tampilan masih Berdampingan (sampai Sesi 8), itu varian Terang (Bagian 8.7). | Pilihan varian di panel Ekspor (Sesi 10) |
| EXP-06 | Usulan di [pertanyaan 2](#perlu-keputusan-fal): satu baris teks PNG terlalu besar, dan tombol Unduh nonaktif selama baris itu tampil | Kotak lengkap dengan "Unduh lebih kecil" dan "Unduh SVG" (Sesi 10) |
| EXP-07 | Indikator proses ("Menyiapkan…"), tombol tidak bisa ditekan lagi selama berkas dibuat, UI tidak beku (worker Fase 1a). Bila gagal: satu baris teks gagal ekspor, dan Unduh tetap aktif. | Tawaran ukuran setengah luas dan kotak gagal (Sesi 10) |
| DEV-02 | Nama ke-14 preset di `en.json` dan `id.json` dengan ID preset sebagai kunci (U3) | Daftar preset dan label Terdeteksi (Sesi 7) |
| NFR Aksesibilitas | Kepala baris akordeon dengan `aria-expanded`; lembar memindahkan fokus ke dalamnya, tertutup dengan Selesai, Esc, atau digeser ke bawah, lalu mengembalikan fokus ke kartu asal; semua kontrol bisa dipakai dengan keyboard; `prefers-reduced-motion` | |

Tampilan Mode tetap Berdampingan sampai Sesi 8 (catatan Sesi 3), juga di ponsel. Bandingkan, yang menurut MODE-03 menjadi tampilan awal di bawah 1024 px, baru datang di Sesi 8.

---

## Berkas

| Berkas | Baru atau ubah | Isi |
| --- | --- | --- |
| `src/lib/components/create/ControlPanel.svelte` | Baru | Panel desktop: `<aside>` bernama, lima baris akordeon, area gulir, dan bar aksi di dasar panel |
| `src/lib/components/create/SummaryBar.svelte` | Baru | Lima kartu ringkasan di bawah 1024 px, masing-masing tombol dengan nama bagian, pilihan aktif, dan visual kecil |
| `src/lib/components/create/BottomSheet.svelte` | Baru | `<dialog>` non-modal yang dibuka dengan `show()`: garis pegangan, judul (`<h2>`), tombol Selesai, isi yang bisa digulir, penangan Esc dan geser ke bawah |
| `src/lib/components/create/ActionBar.svelte` | Baru | Acak (pop sekunder) dan Unduh (pop utama), dipakai panel desktop dan tata letak lembar |
| `src/lib/components/create/Thumbnail.svelte` | Baru | Gambar kecil hasil `render()` untuk kartu Pola; dipakai ulang di Sesi 5 |
| `src/lib/components/create/summary.ts` | Baru | Fungsi murni untuk teks ringkasan: nama preset atau "lebar × tinggi", nama palet terkurasi atau Kustom (jawaban 12: dicocokkan dari `pal` saja), tampilan, dan "format, varian" |
| `src/lib/components/create/download.svelte.ts` | Baru | Keadaan Unduh: siap, sibuk, terlalu besar, gagal. Memanggil `checkPngSize`, `svgToPng`, `exportFileName`, dan `downloadFile`; tanpa teks |
| `src/lib/components/create/design.svelte.ts` | Ubah | Satu metode `shuffle()` yang memanggil `update({ seed: randomSeed(seed lama, env.random) })`, supaya tes bisa mengarahkan seed seperti di Sesi 3 |
| `src/lib/components/create/Preview.svelte` | Ubah | Tinggi panggung `70dvh` diganti sisa tinggi; latar panggung `--color-surface-sunken`, tepi 1 px; bingkai mendapat `--shadow-pop`; warna sela 2 px mengikuti latar di belakang bingkai (sunken di panggung desktop, `--color-bg` di tata letak lembar) |
| `src/lib/components/create/layout.ts` | Ubah bila perlu | Hanya bila angka ruang keterangan atau bayangan berubah; rumus tetap |
| `src/lib/components/Icon.svelte` | Ubah | Ikon acak, unduh, ponsel, dan mode (lingkaran setengah terisi), SVG inline sendiri (jawaban 10) |
| `src/routes/[lang=lang]/create/+page.svelte` | Ubah | Susunan halaman di kedua tata letak, pintasan R, dan sambungan ke Unduh |
| `src/lib/i18n/en.json`, `id.json` | Ubah | Kunci di [Tabel teks](#tabel-teks-id-dan-en) |
| `tests/create/summary.test.ts`, `tests/create/download.test.ts`, `tests/create/design-state.test.ts` | Baru, baru, ubah | Tes unit |
| `tests/create-layout.e2e.ts`, `tests/create-download.e2e.ts` | Baru | Tes browser |
| `tests/create-state.e2e.ts` | Ubah bila perlu | Hanya bila tesnya membaca tinggi panggung `70dvh`; pernyataannya tidak dilonggarkan |
| `docs/laporan/fase-1b/04-tata-letak-create/` | Baru | Rencana ini, lalu `laporan.md` dan tangkapan layar |

Yang tidak kusentuh: engine, modul pola, `src/lib/export/` (hanya dipakai), `src/lib/share/`, `presets.json`, snapshot ENG-08, PRD, katalog, AGENTS.md, `src/app.css`, layout bahasa, navbar, `src/routes/[lang=lang]/+page.svelte`, dan komponen Home. Tidak ada dependensi baru. Versi engine tetap 1.

---

## Cara kerja

**Desktop (≥ 1024 px).** Halaman setinggi `100dvh` dikurangi navbar, tanpa scroll halaman. `<main>` berpadding 24 px atas dan 32 px sisi serta bawah, dengan celah 24 px. Preview mengambil sisa lebar; panel selebar 380 px setinggi panggung. Di dalam panel hanya area baris yang bergulir; bar aksi menempel di dasarnya. Judul baris menempel di area gulir: judul yang terbuka dan judul di atasnya menumpuk di tepi atas, judul sesudahnya di tepi bawah, dan membuka sebuah baris mengembalikan gulir ke atas (catatan AccordionRow). Pola terbuka saat halaman dibuka; membuka satu baris menutup yang lain, dan mengetuk baris yang terbuka menutupnya (papan desain).

**Di bawah 1024 px.** Navbar 56 px, lalu preview, bilah ringkasan lima kartu, dan bar aksi, semuanya setinggi satu layar. Mengetuk kartu membuka lembar setinggi 404 px menggantikan bilah ringkasan (papan desain; lihat [pertanyaan 5](#perlu-keputusan-fal)); preview mengecil tetapi tetap terlihat, dan bar aksi tetap di tempat. Fokus pindah ke lembar. Lembar tertutup dengan Selesai, Esc, atau geser ke bawah pada bagian kepala lembar (garis pegangan dan judul), lalu fokus kembali ke kartu asal. Lembar adalah dialog non-modal: preview, Acak, dan Unduh tetap bisa dipakai, tanpa perangkap fokus (catatan Lembar bawah Create).

**Geser ke bawah.** Kepala lembar mengikuti jari lewat pointer events. Dilepas setelah turun minimal 64 px, lembar tertutup; kurang dari itu, kembali ke tempatnya. Isi lembar yang bergulir tidak ikut menangani geseran. Angka 64 px usulanku ([pertanyaan 8](#perlu-keputusan-fal)). Tanpa animasi buka-tutup, karena Create tidak punya gerak hias; dengan `prefers-reduced-motion`, lembar juga tidak ikut bergeser selama diseret dan hanya tertutup bila geseran cukup jauh.

**Acak dan R.** Acak memanggil `shuffle()`: seed baru 1–99999 yang tidak sama dengan seed lama, lalu hash ditulis tanpa menambah riwayat (SHR-01). R melakukan hal yang sama, kecuali bila fokus di isian teks (`input` selain range dan color, `textarea`, `select`, `contenteditable`), di dalam daftar pilihan (`role="listbox"`, seperti dropdown bahasa), atau bila Ctrl, Cmd, atau Alt ditekan. Tekanan yang berulang karena tombol ditahan diabaikan, supaya penulisan hash tetap sedikit (catatan Sesi 3 soal batas `replaceState` di Safari). Di desktop tombol Acak menampilkan petunjuk "R" (`aria-hidden`) seperti di AccordionRow; di tata letak lembar tidak. Bila bar aksi lebih sempit dari 330 px, Acak menjadi tombol persegi 52 px berikon saja, dengan tulisan "Acak" tetap ada untuk pembaca layar dan sebagai `title`.

**Unduh.**

1. Label "Unduh PNG". Saat ditekan: tombol `aria-disabled="true"` dan label "Menyiapkan…" tanpa ikon; penangan klik tidak melakukan apa-apa selama sibuk.
2. SVG varian yang diunduh dirender dari desain saat itu, lalu `svgToPng` membuatnya di worker (atau di thread utama bila worker tidak bisa), dan `downloadFile` menyimpannya dengan nama EXP-05. Ukuran berkas sama dengan ukuran desain (EXP-01).
3. Selesai atau gagal, tombol kembali aktif dengan label "Unduh PNG".
4. `checkPngSize` dijalankan setiap kali ukuran desain berubah. Fungsi ini hanya menguji canvas di atas 4096 × 4096 px, sekali per ukuran, jadi ke-14 preset tidak pernah diuji. Bila tidak muat, pesan PNG terlalu besar tampil dan Unduh nonaktif ([pertanyaan 2](#perlu-keputusan-fal)).

**Teks ringkasan.**

| Bagian | Teks | Visual kartu (di bawah 1024 px) |
| --- | --- | --- |
| Perangkat | Nama preset dari kamus; ukuran Layar ini atau Custom sebagai "lebar × tinggi" | Ikon ponsel (satu ikon untuk semua kategori, seperti papan) |
| Pola | Nama pola dari modulnya (Arcs, Hills, Waves, Gradient) | Thumbnail 28 × 28 px hasil `render()` dengan pola, palet, dan seed yang aktif |
| Warna | Nama palet terkurasi bila `pal` sama persis, warna dan urutannya; selain itu Kustom | Strip warna palet versi terang |
| Mode | Nama tampilan yang sedang terlihat: Berdampingan sampai Sesi 8 | Ikon lingkaran setengah terisi |
| Ekspor | "PNG, Terang" | Ikon unduh |

---

## Nilai dari papan desain

Nilai diambil dari CSS papan, bukan markupnya (T2): tidak ada atribut `style` di HTML prerender. Ukuran yang dihitung (lebar ubin, tinggi lembar saat diseret) dipasang lewat JavaScript setelah mount, seperti di Sesi 3.

| Bagian | Nilai papan | Di kode |
| --- | --- | --- |
| Padding `<main>` desktop | 24, 32, 32 px; celah 24 px | `--space-5`, `--space-6` |
| Panggung | Padding 28 px, tepi 1 px `color-border-strong`, latar `color-surface-sunken` | Padding `calc(var(--space-5) + var(--space-1))`, lihat [pertanyaan 7](#perlu-keputusan-fal) |
| Celah ubin | 48 px mendatar, 32 px menurun | `--space-7`, `--space-6` |
| Bingkai | Tepi 4 px, sela 2 px, `shadow-pop` (6 px) | Sesuai; ruang bayangan 8 px di `layout.ts` tetap |
| Panel | 380 px, tepi 2 px, latar `color-surface` | Lihat [pertanyaan 11](#perlu-keputusan-fal) |
| Kepala baris | Tinggi minimal 56 px, padding sisi 16 px, panah 14 px di kiri, judul 13 px gaya label, ringkasan 14 px `color-text-muted` di kanan, garis antarbaris 1 px | Sesuai |
| Bar aksi | Padding 16, 20, 20, 16 px; garis atas 2 px; Acak dan Unduh setinggi 52 px dengan `shadow-pop-s`, tepi 4 px, berjarak 16 px | Padding `--space-4` ditambah 4 px ruang bayangan di kanan dan bawah (catatan AccordionRow) |
| Kartu ringkasan | Tinggi minimal 96 px, tepi 2 px, ikon 28 px, nama 12 px tebal, ringkasan 12 px redup, celah 2 px | Sesuai |
| Lembar | Tinggi 404 px, garis atas 4 px, kepala 56 px, garis pegangan 36 × 4 px | Sesuai |
| Ruang preview di bawah 1024 px | Padding 8 px 20 px; ubin diperkecil sampai muat di sisa tinggi | `--space-2`, `calc(var(--space-4) + var(--space-1))` |

Ukuran huruf 12, 13, dan 14 px ditulis sebagai rem (0.75, 0.8125, 0.875) seperti README Tipografi, karena tidak ada token ukuran huruf.

---

## Cara menguji

Semua tes di lebar 360, 390, 800, 1280, dan 2560 px, tema terang dan gelap, bahasa en dan id, tanpa scroll mendatar (bagian 3 rencana induk), plus pemeriksaan axe dan CSP yang sudah ada.

**Unit (Vitest).**

- `summary.test.ts`: tiap preset memberi nama dari kamus; ukuran yang bukan preset memberi "lebar × tinggi"; ke-12 palet memberi namanya; palet yang satu warnanya diubah, urutannya ditukar, atau jumlah slotnya beda memberi Kustom; `bg` tidak memengaruhi nama.
- `download.test.ts`: keadaan sibuk menolak tekanan kedua; berhasil dan gagal sama-sama kembali ke siap; ukuran yang tidak muat menjadi terlalu besar dan menolak Unduh; ukuran yang muat lagi membatalkannya. Pembuat PNG dan pengunduh disuntikkan.
- `design-state.test.ts`: `shuffle()` hanya mengganti seed, tidak pernah ke seed yang sama, dan menulis satu hash.

**Browser (Playwright).**

- Desktop 1280 × 800: urutan Perangkat, Pola, Warna, Mode, Ekspor; Pola terbuka saat dibuka; membuka satu baris menutup yang lain; `aria-expanded` sesuai; halaman tidak bergulir; Acak dan Unduh terlihat saat area panel digulir; judul ringkasan sesuai hash (mis. `d=ios-63` memberi "iPhone", `w=1000&h=1000` memberi "1000 × 1000", palet Senja dan palet ubahan).
- 390 dan 800 px: lima kartu dengan visual; mengetuk kartu membuka lembar, fokus pindah ke dalamnya, preview tetap terlihat, Acak dan Unduh tetap bisa ditekan; Selesai, Esc, dan geseran 64 px menutup lembar dan mengembalikan fokus ke kartu asal; geseran pendek tidak menutup.
- PAT-04: Acak dan R hanya mengganti `s`, kunci lain di hash tetap, dan `history.length` tidak bertambah; R tidak berlaku saat fokus di isian teks (isian sisipan di tes) dan di dropdown bahasa.
- T3 untuk Acak (catatan Sesi 3, butuh persetujuan FaL, [pertanyaan 9](#perlu-keputusan-fal)): hash yang ditulis Acak tidak memicu muat ulang desain, dan fokus serta posisi gulir tidak berubah. Render dihitung sendiri, bukan lewat `getEntriesByName`, karena entri dibersihkan di 200.
- EXP-01, EXP-05: Unduh menghasilkan PNG dengan dimensi desain dan nama yang benar, untuk preset potret, preset lanskap, dan ukuran `w`/`h`.
- EXP-07: selama berkas dibuat, tombol `aria-disabled` dan berlabel "Menyiapkan…", dan halaman tetap merespons; kegagalan yang ditiru (pembuat PNG dibuat gagal lewat skrip awal tes) memunculkan baris gagal ekspor, dan Unduh tetap aktif.
- EXP-06: batas Safari iOS ditiru lewat skrip awal tes yang membuat canvas di atas 16,7 MP gagal digambar; `w=7680&h=4320` memunculkan baris PNG terlalu besar dan Unduh `aria-disabled`; mengganti hash ke ukuran yang muat mengaktifkannya lagi.
- Gerak dikurangi: lembar tidak bergeser saat diseret.

Firefox dan WebKit berjalan di CI sebagai job informasi (T5), dan hasilnya kusebut di laporan. Laporan juga memuat langkah uji ekspor di iPhone untuk FaL (T4): ukuran hasil deteksi, `d=desk-5k` (14,7 MP), `w=7680&h=4320` (33,2 MP), dan `p=gradient` untuk melihat banding (Q11).

---

## Tabel teks ID dan EN

Semua kunci baru berada di dalam blok `create` yang sudah ada, setelah `create.preview`, ditambah satu blok baru `presets` tepat setelah blok `palettes`. Tidak ada kunci di blok `home` atau `navbar`.

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `create.panel.label` | Pengaturan | Settings | Papan (`aria-label` panel) |
| `create.section.device` | Perangkat | Device | NFR Bahasa |
| `create.section.pattern` | Pola | Pattern | PRD 8.1, usulan EN |
| `create.section.color` | Warna | Color | PRD 8.1, usulan EN |
| `create.section.mode` | Mode | Mode | PRD 8.1 |
| `create.section.export` | Ekspor | Export | PRD 8.1, usulan EN |
| `create.summary.size` | {width} × {height} | {width} × {height} | PRD 8.1 |
| `create.summary.custom` | Kustom | Custom | PRD 8.1, usulan EN |
| `create.summary.view.pair` | Berdampingan | Side by side | MODE-03, usulan EN |
| `create.summary.export` | {format}, {variant} | {format}, {variant} | Rencana induk |
| `create.summary.variant.light` | Terang | Light | MODE-01 |
| `create.actions.shuffle` | Acak | Shuffle | PAT-04; EN dari HOME-18 |
| `create.actions.download` | Unduh {format} | Download {format} | Catatan AccordionRow, usulan EN |
| `create.actions.preparing` | Menyiapkan… | Preparing… | README (aturan label), usulan EN |
| `create.sheet.done` | Selesai | Done | PRD 8.1, usulan EN |
| `create.export.tooLarge` | PNG {width} × {height} px terlalu besar. Melebihi batas PNG di browser ini. | PNG {width} × {height} px is too large. Exceeds this browser's PNG limit. | Tabel teks 8.7 (judul dan isi digabung) |
| `create.export.failed` | PNG gagal dibuat. Browser kehabisan memori atau menolak ukuran ini. Coba ukuran lebih kecil atau unduh SVG. | Couldn't create the PNG. The browser ran out of memory or couldn't handle this size. Try a smaller size or download the SVG. | Tabel teks 8.7 (judul dan isi digabung) |
| `presets.ios-69` | iPhone Pro Max | iPhone Pro Max | Lampiran A |
| `presets.ios-63` | iPhone | iPhone | Lampiran A |
| `presets.and-qhd` | Android QHD+ | Android QHD+ | Lampiran A |
| `presets.and-fhd20` | Android FHD+ | Android FHD+ | Lampiran A |
| `presets.ipad-pro-13` | iPad 13″ | iPad 13″ | Lampiran A |
| `presets.ipad-11` | iPad 11″ | iPad 11″ | Lampiran A |
| `presets.tab-wqxga` | Tablet Android 16:10 | Android tablet 16:10 | Lampiran A, usulan EN |
| `presets.mbp-16` | MacBook Pro 16″ | MacBook Pro 16″ | Lampiran A |
| `presets.mba-13` | MacBook Air 13″ | MacBook Air 13″ | Lampiran A |
| `presets.lap-wuxga` | Laptop 16:10 | Laptop 16:10 | Lampiran A |
| `presets.desk-5k` | 5K | 5K | Lampiran A |
| `presets.desk-4k` | 4K UHD | 4K UHD | Lampiran A |
| `presets.desk-uw` | Ultrawide | Ultrawide | Lampiran A |
| `presets.desk-fhd` | Full HD | Full HD | Lampiran A |

Nama tampilan Terang dan Gelap untuk ringkasan Mode, serta Gelap untuk ringkasan Ekspor, baru dibutuhkan di Sesi 8 dan 10, jadi tidak kutambah sekarang. Kata "Kustom" untuk palet sudah tertulis di PRD 8.1. "Layar ini" dan "Custom" tidak muncul di ringkasan, karena keduanya tampil sebagai lebar × tinggi.

---

## Perbedaan dan pertentangan

| No. | Sumber yang berbeda | Isi | Yang kuikuti |
| --- | --- | --- | --- |
| P1 | Rencana induk T4 dan PRD EXP-06 | T4 hanya meminta satu baris teks. EXP-06 kini juga meminta tombol Unduh nonaktif selama kotak PNG terlalu besar tampil. | PRD; pembagian Sesi 4 dan 10 di [pertanyaan 2](#perlu-keputusan-fal) |
| P2 | Rencana induk jawaban 16 (a) dan design system | Jawaban 16 (a): fokus terkunci di lembar, preview tidak bisa disentuh. Catatan Lembar bawah Create: dialog non-modal, tanpa perangkap fokus atau `inert`, preview dan Acak serta Unduh tetap dipakai. PRD hanya meminta fokus pindah ke lembar lalu kembali ke kartu. | Design system |
| P3 | `implementation.md` (Akordeon) dan catatan AccordionRow, NFR Aksesibilitas, papan | `implementation.md` meminta `<details name="create-panel">` tanpa JavaScript. AccordionRow dan papan memakai `<button>` dengan `aria-expanded` di dalam `<h2>`, judul menempel di area gulir, dan gulir kembali ke atas saat baris dibuka. NFR menyebut `aria-expanded` secara harfiah. | Belum dipilih: [pertanyaan 1](#perlu-keputusan-fal) |
| P4 | PRD 8.1 dan papan | PRD: panel "±360 px". Papan dan catatan Choice: 380 px. | [Pertanyaan 11](#perlu-keputusan-fal) |
| P5 | PRD 8.1 dan papan | PRD: "Pilihan aktif tiap bagian selalu terlihat", di semua layar. Papan ponsel menyembunyikan bilah ringkasan selama lembar terbuka; yang terlihat hanya judul lembar. | [Pertanyaan 5](#perlu-keputusan-fal) |
| P6 | PRD 8.1 dan PRV-05 | "Tanpa bingkai" berarti tanpa bingkai device (keterangan FaL). Tepi 4 px dan bayangan keras dari design system tetap dipakai. | Keterangan FaL |
| P7 | MODE-03 dan urutan sesi | Di bawah 1024 px tampilan awal seharusnya Bandingkan. Sampai Sesi 8 tampilan tetap Berdampingan, juga di ponsel, sehingga dua wallpaper kecil tampil berdampingan di atas bilah ringkasan. | Urutan sesi; ringkasan Mode menulis tampilan yang benar-benar terlihat ([pertanyaan 6](#perlu-keputusan-fal)) |
| P8 | Rencana induk Sesi 4 dan papan | Rencana induk menyebut pilihan aktif sebagai teks saja. Papan dan PRD 8.1 menambah visual kecil di kartu ponsel. | PRD dan papan |
| P9 | AGENTS.md (jarak hanya dari token) dan papan | Papan memakai 28 px (padding panggung) dan 20 px (padding bar aksi dan ruang preview ponsel), yang bukan token. | Jumlah dua token, mis. 24 + 4 px ([pertanyaan 7](#perlu-keputusan-fal)) |
| P10 | README (sela bingkai "berwarna latar") dan papan | Papan desktop mewarnai sela 2 px dengan `color-surface-sunken` (warna panggung), papan ponsel dengan `color-bg`. Kubaca "latar" sebagai latar di belakang bingkai, jadi keduanya cocok. | Papan, sesuai catatan Sesi 3 |
| P11 | Rencana induk Sesi 4 dan berkasnya | Rencana induk tidak menyebut `summary.ts`, `download.svelte.ts`, ikon baru, dan metode `shuffle()`. | Ditambah di tabel Berkas |
| P12 | Catatan AccordionRow dan PRD | Petunjuk "R" di tombol Acak desktop tidak ada di PRD, tetapi tertulis di catatan komponen (bukan di daftar "belum ada di PRD"). Ia hanya tanda visual `aria-hidden` untuk pintasan PAT-04. | Design system; bisa dibuang bila FaL menganggapnya fitur baru |

### Di papan tetapi belum ada di PRD

Tidak kubangun sebelum FaL memutuskan. Yang menyentuh sesi ini:

| No. | Hal | Di papan | Bila disetujui |
| --- | --- | --- | --- |
| B1 | Tombol Urungkan di bar aksi, dengan Ctrl/Cmd+Z | Tombol kecil 44 × 52 px di kiri Acak | PAT-06 (P1). Keputusan FaL di kritik keempat memindahkannya ke bawah preview bersama Ulangi, belum digambar. |
| B2 | Tautan Ulangi di baris status bawah preview, dengan Ctrl/Cmd+Shift+Z atau Ctrl+Y | Muncul sesudah Urungkan | PAT-06 |
| B3 | Baris keterangan di bawah preview: "lebar × tinggi px, seed N" | Selalu tampil | Tidak tercatat di daftar "belum ada di PRD", tetapi juga tidak ada di PRD |
| B4 | Kata "seed N" sebagai tombol yang membuka penjelasan seed | Di baris B3 | Butuh B3 |
| B5 | "Unduhan dimulai." dan tautan "Cara memasang wallpaper" setelah Unduh | Di baris status | |
| B6 | Penanda "Yang diunduh" di samping label ubin saat Berdampingan | Di keterangan ubin | |
| B7 | Panel dirapatkan di layar lebih pendek dari 880 px (dan 700 px) | Judul baris 48 px, lalu 44 px | Tanpa ini, di laptop 1366 × 768 judul baris di bawah Pola bisa terdorong ke tepi bawah area gulir; judul tetap terlihat karena menempel |
| B8 | Kartu ringkasan dua baris (tiga dan dua) di bawah lebar 372 px | | Tanpa ini, di 360 px tiap kartu sekitar 70 px dan label "Perangkat" bisa patah di tengah kata |
| B9 | Lembar lebih pendek untuk Pola dan Warna (324 px) dan Mode (132 px) | | Tanpa ini semua lembar 404 px |
| B10 | Lembar dipendekkan di layar yang sangat pendek (sisa tinggi minus 320 px, minimal 132 px) | | Tanpa ini, di 360 × 640 lembar 404 px menyisakan sekitar 90 px untuk preview |
| B11 | Baris Ekspor dan lembar Ekspor terbuka sendiri saat ekspor gagal | Papan keadaan gagal | Lihat [pertanyaan 3](#perlu-keputusan-fal) |

Hal lain di daftar "belum ada di PRD" menyentuh sesi lain: varian Keduanya dan "Salin kode" sebagai tombol utama (Sesi 10), kalimat bantuan Format (Sesi 10), pesan Ukuran di luar batas (Sesi 7), dan pesan salah HEX (Sesi 6).

---

## Sesi 11 berjalan bersamaan

- **Berkas yang tidak kusentuh:** `src/routes/[lang=lang]/+page.svelte`, komponen Home, `src/routes/[lang=lang]/+layout.svelte`, navbar, `src/app.css`, `tests/home.e2e.ts`, `tests/helpers/site.ts`, dan `tests/a11y.e2e.ts`. Sebelum push aku memeriksa `git diff --name-only origin/main...HEAD`.
- **Token:** tidak ada token baru. Yang kupakai sudah ada di `src/app.css`: warna, `--space-1` sampai `--space-7`, `--shadow-pop-s`, dan `--shadow-pop`.
- **Kamus:** kunciku di dalam blok `create` dan blok baru `presets` setelah `palettes`, sedangkan Sesi 11 menambah ke blok `home`. `tests/i18n.test.ts` membandingkan urutan kunci kedua berkas, jadi sesi yang digabung belakangan me-rebase dan menjaga urutan yang sama.
- **`Icon.svelte`:** aku menambah empat ikon. Bila Sesi 11 juga menambah ikon, bentrokannya hanya di daftar nama; sesi yang digabung belakangan menggabungkan keduanya.
- **Uji ukuran JavaScript** dihitung per PR, jadi hasil di main kuperiksa lagi setelah salah satu PR digabung.

---

## Perlu keputusan FaL

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Markup akordeon** (P3) | (a) `<button aria-expanded>` di dalam `<h2>`, seperti AccordionRow, papan, dan bunyi NFR; butuh JavaScript kecil, dan judul menempel serta gulir ke atas bisa dibuat. (b) `<details name="create-panel">` seperti `implementation.md`; tanpa JavaScript untuk buka-tutup, tetapi atribut `aria-expanded` tidak ditulis (browser melaporkan keadaannya sendiri) dan gulir ke atas tetap butuh JavaScript. |
| 2 | **Pembagian EXP-06 dan T4** (P1) | (a) Sesi 4: satu baris teks PNG terlalu besar di baris dan lembar Ekspor, dan Unduh `aria-disabled` dengan `aria-describedby` ke baris itu, supaya pembaca layar tahu alasannya. Sesi 10: kotak lengkap dengan tombol "Unduh lebih kecil" dan "Unduh SVG", dan aktif lagi saat format diganti. Selama Sesi 4 sampai 10, ukuran hanya bisa diganti lewat link. (b) Sesi 4 hanya baris teks seperti T4, Unduh tetap aktif dan gagal seperti biasa; aturan nonaktif menunggu Sesi 10. |
| 3 | **Tempat baris gagal ekspor** (EXP-07, B11) | (a) Di baris dan lembar Ekspor, tempat kotak Sesi 10 nanti, dan baris atau lembar itu terbuka sendiri saat gagal seperti papan. (b) Di baris Ekspor tanpa membukanya; ringkasan Ekspor tidak berubah, jadi kegagalan bisa tidak terlihat. |
| 4 | **Hal B1 sampai B10** | Mohon jawab per nomor: bangun di Sesi 4, tunda, atau tidak. Usulku: tunda B1 sampai B6 (butuh teks dan perilaku baru); B7 sampai B10 bisa masuk Sesi 4 bila disetujui, karena hanya mengubah ukuran. |
| 5 | **Bilah ringkasan saat lembar terbuka** (P5) | (a) Ikuti papan: lembar menggantikan bilah ringkasan; judul lembar menyebut bagian yang terbuka. (b) Bilah tetap terlihat di atas lembar sesuai bunyi PRD, sehingga preview lebih kecil lagi. |
| 6 | **Ringkasan Mode dan varian unduhan sampai Sesi 8** (P7) | (a) Mengikuti tampilan yang terlihat: Berdampingan dan varian Terang, walau link membawa `m=dark`. (b) Mengikuti `m` di link, walau preview masih menampilkan keduanya. |
| 7 | **Jarak 28 px dan 20 px** (P9) | (a) Jumlah dua token: `--space-5` + `--space-1` dan `--space-4` + `--space-1`. (b) Dibulatkan ke token terdekat: 24 px dan 16 px. (c) Token baru di `src/app.css`; butuh izinmu, dan Sesi 11 sedang berjalan. |
| 8 | **Jarak geser untuk menutup lembar** | (a) 64 px. (b) Seperempat tinggi lembar. (c) Angka lain. |
| 9 | **Tes T3 untuk Acak** (catatan Sesi 3) | (a) Ditambah ke tes Sesi 4. (b) Tidak. |
| 10 | **Tinggi lembar bawaan** | (a) 404 px untuk kelima bagian, kecuali B9 dan B10 disetujui. (b) Angka lain. |
| 11 | **Lebar panel desktop** (P4) | (a) 380 px seperti papan dan catatan Choice ("±360" di PRD kubaca sebagai perkiraan). (b) 360 px. |

---

## Setelah disetujui

1. Kode di branch ini, commit kecil dengan ID kebutuhan di pesannya.
2. `npm run check`, `npm run lint`, `npm test`, dan `npm run build`, lalu CI.
3. `laporan.md` dengan tangkapan layar desktop 1280 × 800 dan ponsel 390 × 844, terang dan gelap, termasuk lembar terbuka, keadaan sibuk, dan baris PNG terlalu besar; hasil job Firefox dan WebKit; ukuran JavaScript awal Create; dan langkah uji ekspor di iPhone (T4).
