# Sesi 2: Navbar — rencana

Sesi 2 dari [rencana Fase 1b](../rencana.md), gelombang 1 (berjalan bersamaan dengan Sesi 3).

**Status:** menunggu persetujuan FaL. Belum ada kode; berkas ini satu-satunya perubahan di PR ini.

**Pengecekan awal:** main di `d843fdc` (PR #20 sudah masuk). Branch `claude/exciting-cori-zei3tp` dimulai dari ujung main itu. Di remote ada `claude/zen-clarke-i3wndr` yang berisi rencana Sesi 3 (dokumen dan empat gambar palet, belum kode), `claude/compassionate-dijkstra-ldruf0` (rencana gambar Open Graph), dan `docs/prd-home-design`. Rencana Sesi 3 kubaca: ia tidak menyentuh `app.css`, `tests/tokens.test.ts`, `[lang=lang]/+layout.svelte`, maupun komponen navbar, jadi belum ada berkas yang bentrok. Titik temunya: `en.json` dan `id.json` (kunciku di kelompok `navbar`, urutan kunci di kedua berkas sama), `AGENTS.md` (Sesi 3 menambah sendiri dua baris peta folder; aku tidak mengubah file itu), tautan lewati (butir 8), dan kontrak hash serta callback navigasi (lihat Dropdown bahasa dan Layar sempit). `npm ci` bersih dan `git status` kosong.

**Bahan yang kubaca:** AGENTS.md; rencana Fase 1b (bagian 3, rincian Sesi 2, U6, D1, D2); PRD Bagian 6 (NAV-01 sampai NAV-14), THM-01 sampai THM-08, HOME-22 dan tabel teksnya, NFR Bahasa dan Aksesibilitas; design system (`README.md` bagian Navbar, Ikon dan logo, Kisi, Gerak; `implementation.md` bagian Menu navbar, Tombol Create di navbar, Navbar Home, Tema, Hover/tekan/fokus, Mode warna paksa, Tombol pop; catatan Button dan Field; `tokens.json`); gambar `navbar.png`; markup navbar di tiga artboard kanvas desain (Home, Create, Create ponsel); rencana dan laporan Sesi 1; rencana Sesi 3 di branch `claude/zen-clarke-i3wndr`; kode di `src/` dan `tests/`.

**Cara aku memeriksa klaim teknis:** tidak menebak. Perilaku popover, lebar navbar, dan API SvelteKit kuukur dengan tiga percobaan buangan di luar repo (Chromium 158 lewat Playwright, dan build SvelteKit 3.0.1 tiruan); hasilnya ada di [Hasil pengukuran](#hasil-pengukuran). Firefox dan WebKit tidak bisa dijalankan di container ini, jadi bagian yang bergantung pada keduanya kutandai "belum terbukti" dan baru diuji di job informasi CI.

---

## Ringkasan: sembilan hal yang perlu keputusan FaL

Isi lengkapnya di [Perlu persetujuan](#perlu-persetujuan), dengan nomor yang sama. Butir yang belum dijawab FaL tidak kukerjakan: aku berhenti dan bertanya, dan tidak ada usulan yang berlaku otomatis.

| No. | Hal | Usulanku |
| --- | --- | --- |
| 1 | Pembagian NAV-13 dan NAV-14 antara Sesi 2 dan Sesi 11 | NAV-13 dan sisi halaman Create dari NAV-14 selesai di Sesi 2; Sesi 11 hanya menambah pengamat tombol hero |
| 2 | Di layar 360 sampai 379 px, navbar dengan padding sisi 32 px tidak muat (kurang 19 px di 360) | Padding sisi 16 px di bawah 400 px |
| 3 | Di 900 sampai 906 px, navbar desktop dengan padding 32 px tidak muat | Padding 24 px dan jarak antartautan 16 px di 900 sampai 959 px |
| 4 | Tinggi bar: 72 px di artboard Home, 56 px di artboard Create ponsel | 72 px di semua lebar dan halaman |
| 5 | Lebar isi bar: 1200 px di artboard Home, 1440 px di artboard Create | Ikuti kanvas (1200 px di Home, 1440 px di Create) |
| 6 | D1 butuh beberapa hal di luar daftar token di rencana induk | Kelas `.type-label`, `.type-control`, `.type-display-s`; konstanta `--navbar-height` dan `--navbar-pad`; hapus lima `--text-*` dan ganti `--font-sans`; reset `box-sizing`; `body` 1 rem; aturan `a` hanya untuk tautan di dalam teks. Tanpa `scroll-padding-top` |
| 7 | Tautan `/id/#preview` dan tiga lainnya membuat `npm run build` gagal selama Home belum punya elemen dengan id itu (bawaan SvelteKit `handleMissingId: 'fail'`, terbukti dengan build tiruan) | `handleMissingId: 'warn'` di objek `prerender` di `vite.config.ts` sampai Sesi 11 sampai 12 menambah section-nya, lalu dikembalikan ke bawaan |
| 8 | HOME-22 (tautan "Lewati ke isi", P0) belum masuk sesi mana pun, dan rencana Sesi 3 mengira Sesi 2 yang memasang tautannya | Sesi 2 menulis tautan di `+layout.svelte` dan `id="main"` di `<main>` Home; `id` di Create tetap milik Sesi 3 |
| 9 | Teks di luar PRD dan kanvas, dan satu nama aksesibel | Teks English `navbar.label`, `navbar.theme`, `navbar.language`, `navbar.languageList` (usulan); nama aksesibel logo "Falette" (kanvas), bukan "Falette, Home" |

---

## Cakupan

| Masuk Sesi 2 | Belum (sesi atau prioritas lain) |
| --- | --- |
| D1: token `src/app.css` disamakan dengan `tokens.json`, `tests/tokens.test.ts` disesuaikan (THM-01, THM-06) | NAV-07 untuk Home: garis bawah section yang sedang terlihat (P1) |
| NAV-01 logo, NAV-02 urutan dan awalan bahasa, NAV-04 sticky, NAV-05 layar sempit, NAV-06 aksesibilitas | NAV-08 gulir halus (P1) |
| NAV-09 dropdown bahasa, NAV-10 bagian menyimpan pilihan dan mengubah `lang`, U6 (`lang-404.js`) | NAV-12 tujuh bahasa tambahan (Fase 2) |
| NAV-03, THM-03, THM-05: toggle tema dengan `aria-pressed` | THM-07 `color-scheme` dan `theme-color` (P1), THM-08 transisi warna (P1) |
| NAV-13: tempat tombol Create tetap ada saat tersembunyi | Pengamat `IntersectionObserver` pada tombol Create di hero (NAV-14 sisi Home): Sesi 11, karena tombolnya baru dibuat di sana |
| NAV-14 sisi Create: Create sebagai tautan halaman aktif bergaris bawah, dan keadaan tersembunyi di Home siap dipakai Sesi 11 | HOME-22 tautan "Lewati ke isi": belum ada pemilik; usulanku di butir 8 (pertentangan 15) |
| Favicon diganti tanda logo (pertanyaan 11), ikon inline (pertanyaan 10) | Isi Home dan Create (Sesi 3 sampai 12) |

### Pembagian NAV-13 dan NAV-14 (usulan)

| Bagian | Sesi | Alasan |
| --- | --- | --- |
| NAV-13: Create di kiri tautan section, tempatnya tetap disediakan saat tersembunyi | 2 | Murni tata letak navbar. Keadaan tersembunyi memakai `visibility: hidden`, jadi lebarnya tetap dan tombol keluar dari urutan fokus (implementation.md, Tombol Create di navbar) |
| NAV-14, Create: tautan halaman aktif bergaris bawah (`aria-current="page"`), bukan tombol pop; di bawah 900 px bar tidak memuat Create dan panel memuatnya sebagai butir pertama | 2 | Tidak bergantung pada halaman lain |
| NAV-14, Home: bawaan tombol tampil (tanpa JavaScript tetap tampil); keadaan tersembunyi dipasang lewat satu nilai `$state` bersama (`navbar.createHidden`); Navbar memasang atribut `data-create-hidden` hanya di rute Home (`page.route.id`) dan hanya bila nilainya `true`, jadi di Create tautan Create tidak pernah tersembunyi (NAV-14: di sana ia tautan halaman aktif yang terlihat) | 2 | Kait yang akan dipakai Sesi 11. Di Sesi 2 halaman Home masih kerangka tanpa hero, jadi tombol di navbar selalu tampil, dan itu benar: layar pertama punya tepat satu Create |
| NAV-14, Home: `IntersectionObserver` pada baris tombol hero dengan `rootMargin` atas setinggi navbar, yang mengisi `navbar.createHidden` dan menyetelnya kembali ke `false` saat pengamatnya dibersihkan (keluar dari Home) | 11 | Butuh tombol hero. Catatan untuk rencana Sesi 11 |

Keadaan tersembunyi diuji di Sesi 2 lewat kontrak CSS-nya (atribut `data-create-hidden` pada tautan Create membuatnya `visibility: hidden`, lebar tetap, dan terlewati Tab), bukan lewat hero. Pengikatan nilai `navbar.createHidden` ke atribut itu belum bisa kuuji di Sesi 2: Playwright tidak punya akses ke modul state, dan Vitest di repo ini hanya berlingkungan `node` (tanpa uji komponen). Itu teruji di Sesi 11 lewat hero sungguhan, dan kucatat begitu di laporan.

---

## D1: samakan token dengan design system (langkah pertama, sebelum komponen)

Dikerjakan sebagai commit pertama dan terpisah, `feat(theme): sync tokens with the design system (THM-01, THM-06)`.

Perbandingan `src/app.css` dengan `docs/design-system/tokens.json` (dihitung dengan skrip, bukan dari ingatan):

| Keadaan | Jumlah | Token |
| --- | --- | --- |
| Sudah sama | 7 | `space-1` sampai `space-7` |
| Bernama sama, nilai lain | 8 | `color-bg`, `color-surface`, `color-text`, `color-text-muted`, `color-border`, `color-border-strong`, `color-accent`, `space-8` (64 jadi 72 px) |
| Belum ada | 24 | `color-surface-sunken`, `color-text-body`, `color-border-control`, `color-on-accent`, `color-selected`, `color-link`, `color-focus`, `color-paper`, `color-coral`, `color-honey`, `color-blue`, `color-pink`, `color-mint`, `color-grape`, `color-on-field`, `color-on-field-body`, `color-on-grape`, `space-9`, `radius-none`, `radius-round`, `shadow-pop-s`, `shadow-pop`, `shadow-pop-l`, `shadow-field` |
| Tidak ada di design system | 11 | `color-accent-soft`, `radius-s`, `radius-m`, `radius-l`, `radius-pill`, `font-sans`, `text-s`, `text-m`, `text-l`, `text-xl`, `text-2xl` |

Tidak ada komponen yang memakai token yang dihapus: `grep` di `src/` dan `tests/` hanya menemukan `src/app.css` dan `tests/tokens.test.ts`. Komponen yang ada hanya memakai `--space-4` dan `--space-5`.

**Perubahan di `src/app.css`**

- Ke-39 token warna, jarak, radius, dan bayangan memakai nilai persis dari `tokens.json`. Blok `:root[data-theme='dark']` hanya memuat 18 token yang nilai gelapnya berbeda: 15 warna (`color-bg`, `color-surface`, `color-surface-sunken`, `color-text`, `color-text-body`, `color-text-muted`, `color-border`, `color-border-control`, `color-border-strong`, `color-accent`, `color-on-accent`, `color-selected`, `color-link`, `color-focus`, `color-paper`) dan tiga bayangan (`shadow-pop-s`, `shadow-pop`, `shadow-pop-l`). Sepuluh token yang sama di kedua tema tidak diulang di blok gelap: enam warna tabrak, `color-on-field`, `color-on-field-body`, `color-on-grape`, dan `shadow-field`. `color-on-accent` justru berbeda (`#ffffff` terang, `#000000` gelap), jadi ia harus ada di blok gelap.
- Token yang tidak ada di design system dihapus. `--font-sans` diganti keluarga dari `tokens.json` (`"Inter Variable", Inter, "Helvetica Neue", Arial, sans-serif`) ditambah `--font-mono`. Ukuran `--text-*` lama dihapus: namanya mirip gaya `text-m` design system tetapi nilainya lain (1 rem lawan 0,9375 rem), jadi bisa menyesatkan.
- Aturan dasar mengikuti design system: `*, *::before, *::after { box-sizing: border-box }` (tanpa ini tinggi bar 12 + 44 + 12 + 4 tidak sama dengan 72 px, dan lebar yang kuukur tidak berlaku); `body` memakai `font-size: 1rem` dan `line-height: 1.5` sebagai nilai literal, sama dengan ukuran sekarang (yang tadinya lewat `--text-m`, yang kuhapus); `a` memakai `--color-link` hanya untuk tautan di dalam teks (README; `--color-accent` kini hitam atau putih), sedangkan tautan di dalam navbar menimpanya (lihat Susunan); `:focus-visible` memakai cincin 3 px `--color-focus` berjarak 2 px (README), yang ditimpa tombol pop jadi 8 px (Button/README) dan dropdown jadi cincin yang sama dengan `shadow-field` (Field/README).
- Tiga gaya tipografi yang dibutuhkan navbar ditulis sebagai kelas global di `app.css`: `.type-label` (12 px, 700, huruf besar, jarak 0,08em, tinggi baris 1,3), `.type-control` (14 px, 700, tinggi baris 1,2), dan `.type-display-s` (20 px, tinggi baris 1,2; tebal 700, dan 900 untuk nama Falette). Gaya lain ditambahkan sesi yang membutuhkannya. Alasannya: gaya `label` dipakai Navbar, tombol pop, dan footer, jadi satu tempat mencegah salinan yang melenceng.
- Dua konstanta tata letak di `:root`, dengan komentar bahwa keduanya bukan token design system: `--navbar-height: 72px` (12 + 44 + 12 + garis 4 px; dengan reset `box-sizing` di atas, terukur 72 px, W5) dan `--navbar-pad`, padding sisi bar dan panel menu: `--space-4` di bawah 400 px, `--space-6` di 400 sampai 767 px, `--space-5` di 768 sampai 959 px, `--space-6` mulai 960 px (pertentangan 5 dan 6). Satu nilai dipakai bar dan panel supaya tepi teks panel sejajar dengan logo. `--navbar-height` dipakai posisi panel menu, pengamat tombol hero dan `scroll-margin-top` section Home (Sesi 11, HOME-15), dan tinggi panggung Create (Sesi 4). Aku **tidak** menambah `scroll-padding-top` pada `html`: PRD HOME-15 dan implementation.md (baris 68 dan 70) memakai `scroll-margin-top` per section, dan bila keduanya ada, tautan jangkar mendarat dua kali setinggi navbar. Sampai Sesi 11, tautan `#preview` dan kawan-kawannya mendarat di puncak Home karena elemennya belum ada, jadi tidak ada yang tertutup.

**Perubahan di `tests/tokens.test.ts` (THM-01, THM-06)**

- Tes baru: nilai terang dan gelap tiap token di `app.css` sama dengan `docs/design-system/tokens.json`, dan `app.css` tidak punya token warna, jarak, radius, atau bayangan lain. Jadi bila design system disalin ulang, tes ini gagal sampai `app.css` menyusul.
- Tes lama "blok gelap menimpa setiap token warna" diubah menjadi "setiap token yang nilai gelapnya berbeda ditimpa, dan semua nilai warna berupa HEX". Ini perubahan sengaja karena blok gelap sekarang juga memuat tiga bayangan dan tidak lagi mengulang warna yang sama.
- Pasangan kontras diganti dengan pasangan yang benar-benar dipakai design system (dihitung dengan rumus WCAG; semua lolos di kedua tema):

| Teks atau garis | Di atas | Batas |
| --- | --- | --- |
| `color-text` | `color-bg`, `color-surface`, `color-surface-sunken`, `color-selected` | 4,5 |
| `color-text-body` | `color-bg`, `color-paper` | 4,5 |
| `color-text-muted` | `color-bg`, `color-surface-sunken`, `color-selected`, `color-paper` | 4,5 |
| `color-on-accent` | `color-accent` | 4,5 |
| `color-link` | `color-bg`, `color-paper` | 4,5 |
| `color-on-field`, `color-on-field-body` | `color-coral`, `color-honey`, `color-blue`, `color-pink`, `color-mint` | 4,5 |
| `color-on-grape` | `color-grape` | 4,5 |
| `color-focus` | `color-bg`, `color-surface-sunken`, `color-paper` | 3 |
| `color-border-strong` | `color-bg` | 3 |
| `color-border-control` | `color-bg`, `color-surface-sunken` | 3 |

  Yang paling tipis: `color-text-muted` di atas `color-selected` di tema gelap 4,53 (batas 4,5), dan `color-border-control` di atas `color-surface-sunken` di tema terang 3,99 (batas 3). Pasangan `color-text` atau `color-border-strong` di atas `color-coral` di tema gelap sengaja tidak diuji (2,78): design system melarangnya dan memakai `color-on-field` hitam di atas warna tabrak di kedua tema, yang ada di tabel di atas (7,57).

**Akibat di tes lain:** `tests/site.e2e.ts` memeriksa latar `<body>` tema gelap `rgb(19, 19, 19)`; nilai baru `color-bg` gelap adalah `#000000`, jadi tes itu diubah ke `rgb(0, 0, 0)`. Ini akibat langsung D1, bukan tes yang diubah supaya lulus.

---

## Perilaku

### Susunan dan urutan

Satu `<nav aria-label>` untuk semua lebar. Urutan di DOM sama dengan urutan visual di desktop, sehingga urutan Tab di desktop mengikuti tampilan:

`logo`, `Create`, panel menu (`Preview`, `Patterns`, `Features`, `FAQ`, dropdown bahasa), toggle tema, tombol menu (hanya di bawah 900 px).

- **Logo** (NAV-01): tautan ke `/{lang}/` dengan `aria-label` "Falette" (teks dari kanvas; namanya tetap ada saat nama Falette disembunyikan di bawah 360 px, dan memuat teks yang tampak). Tanda 28 px berisi F dari tiga persegi panjang dan titik `color-coral`; nama memakai `display-s` tebal 900 diakhiri titik persegi `color-coral` selebar 0,2em berjarak 0,06em (README, Ikon dan logo), tanpa `letter-spacing` (tokens.json tidak memberi `display-s` jarak huruf; kanvas memakai −0,02em, pertentangan 17). Di tema gelap ubin putih dan F hitam; titik tetap `color-coral`. Dibuat sebagai SVG inline; warna lewat class di CSS komponen (`currentColor` untuk ubin, `--color-bg` untuk F, `--color-coral` untuk titik), bukan atribut `style` (T2). Logo memakai `margin-right: auto`: Create, panel, toggle, dan tombol menu rata kanan, dan 16 px hanyalah jarak minimal dari logo ke yang berikutnya.
- **Warna tautan di navbar:** logo, tautan section, tautan Create (di halaman Create), dan butir panel memakai `color: var(--color-text)` dan `text-decoration: none`. Hanya tautan di dalam teks (aturan `a` global) yang `--color-link` bergaris bawah. Tombol Create di Home memakai `color-on-field` tanpa garis bawah.
- **Tautan** (NAV-02): `Create` ke `/{lang}/create/`; `Preview`, `Patterns`, `Features`, `FAQ` ke `/{lang}/#preview`, `#patterns`, `#features`, `#faq`, juga saat diklik dari Create (PRD NAV-02 menyebut lima tautan; tabel rute Home di PRD hanya memuat id `#preview`, `#features`, `#faq`, dan `#patterns` datang dari kanvas). Semuanya ditulis dengan `resolve()` dari `$app/paths` (mis. `href={resolve(`${lang}/#preview`)}`), bentuk yang lolos aturan ESLint `svelte/no-navigation-without-resolve` dan `svelte-check` (K5). Elemen dengan id itu baru ada di Sesi 11 sampai 12, dan SvelteKit **menggagalkan build** bila halaman prerender menautkan `/id/#preview` tanpa elemen `id="preview"` di halaman tujuan (K4). Karena itu Sesi 2 menambahkan `handleMissingId: 'warn'` ke objek `prerender` yang sudah ada di `vite.config.ts`, di samping `entries` (usulan, [butir 7](#perlu-persetujuan)); sampai section-nya ada, tautan mendarat di puncak Home dan yang diuji adalah `href`-nya. Sesi 12 mengembalikannya ke bawaan (`'fail'`) bila semua id sudah ada. Tautan section setinggi 44 px, selebar label ditambah padding 4 px di kiri dan kanan, gaya `label`.
- **Tanpa atribut `style` di HTML prerender (T2):** di Svelte, direktif `style:color={x}`, `style:--w={x}`, dan `style="..."` semuanya menulis `style="..."` ke HTML server (K6), jadi tidak kupakai di komponen mana pun. Keadaan memakai class; nilai yang dihitung, bila ada, dipasang setelah mount dengan `{@attach}` atau `bind:this` dan `$effect`.
- **Status aktif:** `aria-current="page"` pada Create di halaman Create, digambar sebagai garis bawah 2 px `color-text` di dalam kotak (`box-shadow: inset`). Di mode warna paksa, `box-shadow` hilang, jadi diberi `text-decoration: underline` di `@media (forced-colors: active)`. Hover tautan section: garis bawah 2 px `color-coral`; ini hanya ada di kanvas (`.navlink:hover` di artboard Home), README tidak menyebutnya, jadi kucatat di laporan sebagai turunan kanvas. Semua `:hover` di dalam `@media (hover: hover)` (implementation.md, Hover, tekan, dan fokus).
- **Sticky** (NAV-04): `position: sticky; top: 0; z-index: 5` (nilai `z-index` dari kanvas; konstanta tata letak), latar solid `color-bg`, garis bawah 4 px `color-border-strong`. `z-index` dibutuhkan supaya bar dan daftar bahasa desktop (`absolute`) tidak tertimpa isi Home berikutnya, yang memakai `z-index` (implementation.md memberi isi di depan ornamen `z-index: 1`). Tanpa blur (README: navbar berlatar halaman; antarmuka tanpa gradien).
- **Tombol Create (Home)** adalah tombol pop: tepi 4 px, isi `color-coral`, teks `color-on-field`, bayangan `shadow-pop-s`; hover isi `color-honey` dengan `shadow-pop-l`; tekan tanpa bayangan dan `translate: 6px 6px` (hanya bila gerak tidak dikurangi); fokus cincin 3 px `color-focus` berjarak 8 px (components/Button/README.md; kanvas `.pop:focus-visible`). Label 0,875rem (tokens.json `label`; Button/README), bukan 12 px seperti `.lbl` di kanvas (pertentangan 18), dibungkus `<span>` dengan `text-box: trim-both cap alphabetic`. Di bawah 900 px padding 12 px (ringkas), di desktop 16 px.
- **Tombol ikon** (tema, menu): 44 × 44 px, tepi 2 px; hover latar `color-surface-sunken`, tekan geser 2 px (README, Gerak; Button/README), geser hanya bila gerak tidak dikurangi. Mode warna paksa: `[aria-pressed='true']` memakai `outline: 3px solid Highlight; outline-offset: -3px` (implementation.md, Mode warna paksa), jadi toggle tema di tema gelap tetap terbaca tanpa bergantung warna latar.

### Layar sempit (NAV-05)

- Panel menu adalah `popover="auto"` yang dibuka tombol dengan `popovertarget`, tanpa `role="menu"` dan tanpa penanganan panah (implementation.md, Menu navbar di layar sempit).
- Posisi panel `position: fixed; top: var(--navbar-height); left: 0; right: 0; width: auto; height: auto; margin: 0`. Ini menyimpang dari implementation.md (`absolute; top: 100%`): lihat pertentangan 3. Atribut `popover` juga membawa gaya bawaan browser yang kureset di kedua titik henti (diukur, P10): `border` 3 px, `padding` 4 px, `overflow: auto`, `color: CanvasText`, `background: Canvas`, `inset: 0`, `width` dan `height: fit-content`, `margin: auto`. Di bawah 900 px panel mendapat `border: 0; border-bottom: 4px solid var(--color-border-strong)`, `border-top: 1px solid var(--color-border-strong)` dan padding `4px var(--navbar-pad) 16px` (keduanya dari kanvas), `color: var(--color-text)`, `background: var(--color-bg)`, serta `max-height: calc(100svh - var(--navbar-height))` dengan `overflow-y: auto`, supaya muat di ponsel mendatar. Tanpa reset warna, teks panel hitam di atas hitam di tema gelap.
- Di bawah 900 px bar memuat logo, Create ringkas (di Home), toggle tema, dan tombol menu; panel memuat empat tautan dan dropdown bahasa. Create adalah **satu** elemen, bukan dua: di Home ia tombol pop di luar panel (di bar), dan panel tidak mengulangnya; di halaman Create ia butir pertama di dalam panel (`aria-current="page"`), jadi bar tidak memuat Create. Gayanya di panel: di bawah 900 px `display-s` (20 px, 700) setinggi 48 px dengan garis bawah teks 2 px bila aktif seperti butir panel lain; mulai 900 px tautan section bergaris bawah `aria-current`. Di desktop Home panel diberi `margin-inline-start: 8px` mulai 960 px, supaya jarak Create ke Preview 24 px (jarak bar 16 + 8) sama dengan jarak antartautan; di 900 sampai 959 px keduanya 16 px.
- Mulai 900 px override CSS membuat panel tampil sebaris: `position: static; display: flex; inset: auto; margin: 0; width: auto; height: auto; max-height: none; overflow: visible; border: 0; padding: 0; background: transparent; color: inherit`. Tombol menu `display: none`, sehingga keluar dari urutan Tab. Tanpa reset `overflow`, daftar bahasa `absolute` terpotong di dalam panel (diukur, P10). Tanpa JavaScript panel tetap membuka dan menutup lewat `popovertarget` (diukur).
- **Menutup panel:** Esc, ketukan di luar panel (bawaan popover), dan setelah tautan di dalam panel diikuti. Popover tidak menutup sendiri saat tautan di dalamnya diketuk (diukur), jadi kode menutupnya, lewat dua jalur karena `afterNavigate` tidak dipanggil untuk tautan yang hanya mengganti hash di halaman yang sama (dibaca di `client.js` dan terbukti di build tiruan, K10); itu justru kasus utama di Home, mis. Preview ke `/id/#preview` saat sudah di `/id/`: (a) `afterNavigate` memanggil `hidePopover()` bila `navigation.type === 'link'` dan bukan `navigation.shallow`; (b) satu listener `click` yang didelegasikan pada panel memanggil `hidePopover()` untuk tautan yang `pathname`-nya sama dengan `location.pathname` (hanya hash). Ganti bahasa lewat dropdown adalah `goto` (tipe `goto`), bukan tautan, jadi tidak menutup panel: fokus tetap di tombol dropdown di dalam panel. Penulisan hash oleh Create lewat `goto(..., { shallow: true, replace: true })` (kontrak di rencana Sesi 3) juga diabaikan karena `shallow`. Menutup sesudah navigasi, bukan sebelum, sesuai implementation.md. Bila panel terbuka lalu layar melebar melewati 900 px, listener `matchMedia('(min-width: 900px)')` memanggil `hidePopover()`; tanpa itu panel tetap di top layer dan menimpa logo (diukur).
- **Fokus:** Esc mengembalikan fokus ke tombol menu otomatis (diukur). Bila panel ditutup karena layar melebar, fokus yang ada di dalam panel jatuh ke `<body>` (diukur); itu keadaan langka dan kuterima, kucatat di laporan.
- **Dropdown di dalam panel:** di bawah 900 px daftar pilihannya mengalir di dalam panel (tidak `absolute`), seperti digambar di artboard, jadi tidak terpotong `overflow` panel. Esc saat daftar terbuka menutup daftar saja lewat `preventDefault()` di `keydown`, dan Esc kedua menutup panel (diukur; `stopPropagation()` saja tidak cukup).
- **`aria-expanded`:** tidak ditulis di HTML prerender. Setelah mount, nilai awal `false` dipasang dan listener `toggle` menyinkronkannya; hal yang sama untuk tombol bahasa. Chromium sudah menurunkan status "expanded" dari popover itu sendiri (diukur lewat pohon aksesibilitas), tetapi Firefox dan WebKit belum terbukti; dengan cara ini tidak ada nilai usang di HTML tanpa JavaScript.
- **Di bawah 360 px** nama Falette disembunyikan (`display: none`) dan hanya tanda 44 px yang tampil.
- **Padding sisi bar dan jarak:** lihat [pertentangan 5, 6, dan 19](#pertentangan). Ringkasnya: bawaan kanvas (32 px sampai 767 px, 24 px di 768 sampai 899 px, 32 px mulai 900 px) ditambah dua aturan agar tidak ada lebar yang meluap: 16 px di bawah 400 px, dan padding 24 px dengan jarak antartautan 16 px di 900 sampai 959 px; nilainya lewat `--navbar-pad` (D1) dan dipakai bar dan panel. Jarak antar kontrol di bar sempit 8 px. Di desktop mengikuti kanvas: logo `margin-right: auto` (jarak minimal 16 px ke Create); Create, keempat tautan, dan dropdown berjarak 24 px satu sama lain (16 px di 900 sampai 959 px); dropdown ke toggle 16 px. Jarak itu sama di Home dan Create.

### Dropdown bahasa (NAV-09, NAV-10)

- Tombol dengan `aria-haspopup="listbox"` dan `aria-expanded`, daftar `role="listbox"` berisi `role="option"` dengan `aria-selected` (implementation.md, Navbar Home). Bukan `<select>` bawaan (keputusan FaL, 5 Desember 2026).
- Tombol menampilkan nama bahasa aktif dalam bahasanya sendiri dan panah kecil; lebarnya mengikuti pilihan terpanjang lewat label tersembunyi bertumpuk, jadi lebar tombol tidak berubah saat bahasa berganti (terukur 174,41 px karena "Bahasa Indonesia"). Gaya `control` (14 px, 700, kalimat biasa), tepi 2 px, tinggi 44 px.
- Tampilan (Field/README, kanvas): panah 14 px bergaris 2 px yang berbalik saat daftar terbuka; daftar muncul 4 px di bawah tombol, minimal selebar tombol, tepi 2 px `color-border-strong`, tanpa bayangan dan tanpa sudut membulat; tiap pilihan setinggi 44 px bergaya `control`; pilihan aktif berisi `color-accent` dengan teks `color-on-accent`, pilihan lain `color-surface-sunken` saat hover; tombol hover `color-surface-sunken`, tekan geser 2 px; fokus cincin 3 px `color-focus` dengan `shadow-field`. Di panel ponsel tombol dan pilihan 16 px (kanvas), di bar desktop 14 px.
- Nama aksesibel tombol: "Bahasa: Bahasa Indonesia" atau "Language: English" (label-in-name terpenuhi), daftar berlabel "Bahasa" atau "Language".
- Keyboard: klik, Enter, Spasi, atau panah atas atau bawah membuka daftar dan memindahkan fokus ke pilihan aktif; panah, Home, dan End berpindah; Enter atau Spasi memilih dan mengembalikan fokus ke tombol; Esc, Tab, atau klik di luar menutup tanpa mengubah. Daftar di desktop `absolute` di bawah tombol, rata kanan, `min-width: 100%`.
- Memilih bahasa: menyimpan `falette:lang` ke `localStorage` dengan try/catch, lalu `goto(`${pathInLanguage(location.pathname, lang)}${location.search}${location.hash}`, { reset: false })` (bentuk yang lolos ESLint adalah string yang di-cast ke `ResolvedPathname`, K5). Contoh: `/id/create/?a=1#v=1&p=waves` ke `/en/create/?a=1#v=1&p=waves`. Hal yang diukur dan jadi alasannya:
  - Hash **tidak** dibawa SvelteKit; ia hanya ada bila ikut di string URL (K2). Query dan hash dibaca dari `location`, bukan dari `page.url`, karena `page.url` tidak mengikuti `history.replaceState` (K3) dan, menurut rencana Sesi 3, juga tidak berubah oleh `goto(..., { shallow: true })` yang dipakai Create untuk menulis hash.
  - `reset: false` menjaga gulir dan fokus: tanpa itu `goto` ke hash tanpa elemen (seperti `#v=1`) menggulir ke puncak dan mereset fokus (K4). `noScroll` dan `keepFocus` sudah dihapus di versi terpasang (K1).
  - `{ shallow: true }` tidak dipakai: ia hanya mengganti URL di bilah alamat, tanpa menjalankan ulang `load` layout, sehingga `data.t` dan `<html lang>` tetap bahasa lama (K1).
  - Halaman dan layout dipakai ulang, bukan dibuat ulang; `load` layout berjalan ulang karena `params.lang` berubah, jadi `data.t` baru masuk dan teks navbar berganti. Fokus tetap di tombol dropdown karena elemennya tidak diganti (K2). Atribut `lang` ikut berubah lewat `$effect` di layout yang sudah ada.
  - Nilai yang bergantung pada `data.lang` atau `data.t` (alamat tautan, nama bahasa aktif) ditulis dengan `$derived`, bukan `$state` yang diisi saat init, karena komponen tidak diinisialisasi ulang; svelte-check pun memperingatkan pola yang salah (K2).
- Fungsi murni `pathInLanguage(pathname, lang)` di `src/lib/i18n/index.ts` membangun jalur baru, supaya bisa diuji unit. Ia hanya menerima `pathname`; query dan hash ditambahkan pemanggil dari `location`. Hasilnya: `/id/` ke `/en/`; `/id/create/` ke `/en/create/`; `/en/` tetap `/en/`; `/create/` ke `/en/create/` (tanpa awalan: awalan ditambahkan; tidak muncul di pemakaian nyata karena Navbar hanya ada di rute `[lang=lang]`); `/` ke `/en/`.
- **Catatan untuk Sesi 3** (hasil pengukuran K2 dan K3; rencana Sesi 3 sudah ada di branch `claude/zen-clarke-i3wndr`, tetapi Sesi 3 berjalan di branch lain dan aku tidak bisa menghubunginya, jadi kusampaikan lewat laporan dan FaL bisa meneruskannya):
  1. Pindah bahasa terjadi di dalam browser tanpa memuat ulang halaman, dan komponen halaman Create **dipakai ulang** dengan hash yang sama. Kode yang membaca `data.lang` atau `data.t` hanya saat init tidak akan melihat bahasa baru; pakai `$derived`.
  2. Rencana Sesi 3 menulis hash dengan `goto(..., { shallow: true, replace: true })`, yang menjaga `history.state` sendiri. Bila ternyata dipakai `history.replaceState`, argumen pertamanya harus `history.state`, bukan `null`: dengan `null` SvelteKit kehilangan metadatanya, dan tombol Kembali mengubah URL tanpa mengganti halaman (terbukti: Kembali dari Home ke `/en/create/#v=4` tetap menampilkan Home).
  3. `page.url` dari `$app/state` tidak ikut berubah oleh `history.replaceState`; baca `location.hash` untuk hash yang baru ditulis.
  4. Kontrak dari rencana Sesi 3 yang kuterima: pemilih bahasa membaca `location.hash` dan `location.search` saat klik (memang begitu rancanganku), dan callback navigasi Navbar mengabaikan navigasi `shallow` (aku hanya menutup panel untuk `navigation.type === 'link'` yang bukan `shallow`). Sesi 3 menduga Sesi 2 juga menambah baris peta folder di `AGENTS.md`; tidak, Sesi 3 yang menambahnya sendiri.

### Toggle tema (NAV-03, THM-03, THM-05)

- Tombol 44 × 44 px, tepi 2 px, `aria-label` tetap "Mode gelap" (English "Dark mode") dengan `aria-pressed` bernilai `true` saat tema gelap (PRD THM-05). Seperti `aria-expanded`, `aria-pressed` dipasang setelah mount dan tidak ditulis di HTML prerender: `theme.js` baru menulis `data-theme` di browser, jadi nilai di HTML selalu usang bagi pengunjung bertema gelap. Ikon matahari saat terang dan bulan saat gelap (mengikuti kanvas), garis 2 px sesuai README, bukan 1,8 px seperti di kanvas.
- Kedua ikon ada di HTML dan CSS memilih satu lewat `:root[data-theme='dark']`, jadi ikon benar sejak render pertama tanpa menunggu JavaScript. Tombol selalu terlihat di bar, di semua lebar (NAV-03).
- Klik: membalik `data-theme`, menyimpan `falette:theme` di `localStorage` dengan try/catch pada **setiap** klik (THM-03). Skrip `theme.js` dari Sesi 1 sudah membaca ulang `falette:theme` tiap setelan sistem berubah, jadi pilihan ini langsung menghentikan ikut-sistem. Tidak ada perubahan di `theme.js`.
- State di `src/lib/components/theme.svelte.ts` (`$state`), diisi dari `data-theme` saat mount dan disinkronkan dengan `MutationObserver` pada atribut itu, supaya `aria-pressed` ikut benar saat setelan sistem berubah selama belum ada pilihan tersimpan. `document`, `window`, dan `localStorage` hanya dipakai di dalam fungsi atau `$effect`, tidak di lingkup modul: tidak ada aturan ESLint yang menjaganya, tetapi `vite build` gagal dengan `ReferenceError` saat prerender bila ada (K9). `navbar.svelte.ts` mengekspor objek `$state` yang tidak ditimpa (`navbar.createHidden = ...` mengubah properti, bukan mengganti ekspor), karena Svelte menolak ekspor state yang ditimpa.
- Tanpa JavaScript, toggle dan dropdown bahasa tidak berfungsi (tautan section dan panel tetap berfungsi). Alamat bahasa lain tetap bisa ditemukan lewat `hreflang`. Kutulis di laporan sebagai batasan, bukan kuperbaiki, karena Create sendiri butuh JavaScript.

### `lang-404.js` (U6)

Urutan baru: pilihan tersimpan, lalu awalan alamat (`/id/tidak-ada/` memilih `id`), lalu bahasa pertama di `navigator.languages` yang didukung, lalu English. Daftar bahasa yang didukung diulang di dalam skrip karena skrip inline tidak bisa mengimpor, dan tes yang sudah ada untuk `lang-redirect.js` (daftar bahasa sama dengan pencocok rute) diperluas ke skrip ini. Hash CSP-nya dihitung ulang otomatis oleh `vite.config.ts`.

Akibat di tes yang ada, sengaja: tes e2e 404 sekarang membuka `/id/tidak-ada/` tanpa pilihan tersimpan dan mengharapkan English; dengan U6 hasilnya Indonesia. Tes itu diubah menjadi empat kasus (tersimpan menang atas awalan; awalan menang atas bahasa browser; bahasa browser bila awalan tak dikenal; English bila semuanya kosong), dan blok `lang-404.js` di `tests/inline-scripts.test.ts` ditambah kasus yang sama. Pembantu `show()` di tes unit itu sekarang hanya menerima isi `localStorage`; ia diperluas supaya menerima `location.pathname` dan `navigator.languages`. Di tes e2e, jalur yang dipalsukan lewat `page.route` dan `locale` dibuat per kasus (`test.use({ locale })` per kelompok, seperti tes redirect).

### Favicon

`src/lib/assets/favicon.svg` (sekarang logo Svelte bawaan) diganti tanda logo: ubin hitam, F putih, titik `color-coral`. Karena berkas favicon tidak mengikuti tema halaman, ia memuat `@media (prefers-color-scheme: dark)` sendiri di dalam SVG (ubin putih, F hitam). T2 mengatur HTML prerender, bukan isi gambar ini. Vite menyisipkan berkas kecil sebagai URI `data:`, dan `img-src` di CSP sudah mengizinkan `self` dan `data:`; pemeriksa pelanggaran CSP yang ada menjaga ini, dan bila `<style>` di dalam SVG ternyata ditolak, tanda dibuat tanpa varian gelap (ubin hitam di tab terang saja) dan itu kucatat di laporan.

---

## Hasil pengukuran

Chromium 158 lewat Playwright 1.63 global, halaman uji tiruan di luar repo; API SvelteKit diukur pada build tiruan dengan versi yang terpasang (`@sveltejs/kit` 3.0.1, `svelte` 5.57.2). Skrip dan keluarannya ada di scratchpad sesi ini; repo tidak diubah (`git status` kosong).

**Lingkungan uji:** Playwright milik repo (1.64.0) mencari Chromium build 1248, sedangkan container hanya punya build 1243, jadi `npm run test:e2e` dengan setelan bawaan gagal di sini (`Executable doesn't exist`; kucoba). Dengan `executablePath: '/opt/pw-browsers/chromium'` ia berjalan di Chromium 158 (kucoba juga). Untuk uji lokal aku memakai konfigurasi sementara di luar repo yang membungkus `playwright.config.ts` dan menambahkan `executablePath` itu; `playwright.config.ts` di repo tidak diubah, dan CI memakai browsernya sendiri.

### Popover dan lebar (Chromium)

| No. | Pertanyaan | Hasil | Akibat pada rencana |
| --- | --- | --- | --- |
| P1 | Posisi popover di bawah navbar sticky pada `scrollY` 0 dan 600 (ponsel 390 × 844) | `absolute; top: 100%` jatuh di y = 844 (dihitung dari viewport, bukan dari navbar) dan ikut tergulir; `fixed; top: 72px` tetap menempel. Bawaan browser (`margin: auto`, `width: fit-content`) harus ditimpa, kalau tidak panel menciut jadi 74 px | Pertentangan 3 |
| P2 | Klik toggle tema, klik tombol menu, klik tautan panel saat panel terbuka | Klik toggle menutup panel dan handler toggle tetap jalan sekali; klik tombol menu menutup tanpa membuka lagi; klik tautan (juga `#jangkar`) **tidak** menutup panel, dan jangkar memindahkan fokus ke `<body>` | Panel ditutup oleh kode setelah navigasi |
| P3 | Esc dengan fokus di tautan panel atau di tombol | Menutup, fokus kembali ke tombol menu otomatis | Tidak perlu kode fokus |
| P4 | Esc saat daftar bahasa (bukan popover) terbuka di dalam panel | `preventDefault()` pada `keydown` saja cukup: Esc pertama menutup daftar, Esc kedua menutup panel. `stopPropagation()` saja menutup keduanya sekaligus | Uji e2e untuk dua tekanan Esc |
| P5 | Override desktop `min-width: 900px`; panel terbuka lalu layar melebar | Override bekerja (tautan sebaris, tombol menu keluar dari urutan Tab). Panel yang terbuka melewati 900 px tetap di top layer dan menimpa logo; `hidePopover()` dari listener `matchMedia` memulihkan susunan, dan aman dipanggil saat sudah tertutup | Listener `matchMedia` |
| P6 | Tanpa JavaScript | `popovertarget` membuka dan menutup panel (klik, Enter, Spasi), Esc dan klik di luar menutup | Panel bekerja tanpa JavaScript |
| P7 | axe (WCAG 2.2 AA) dan pohon aksesibilitas | Nol pelanggaran di semua keadaan. Chromium menurunkan `expanded` dari popover sendiri dan mengalahkan `aria-expanded="false"` yang usang; `ariaSnapshot` Playwright tidak menampilkannya, jadi uji `expanded` memakai CDP | `aria-expanded` dipasang setelah mount; uji lewat CDP |
| P8 | Elemen berfokus di panel disembunyikan media query saat layar melebar | Fokus jatuh ke `<body>`, popover tetap `:popover-open` | Kuterima, kucatat |
| P9 | Tab dari tombol menu saat panel sebelum tombol di DOM | Fokus masuk ke panel (`l1`, `l2`), lalu keluar ke elemen sesudah tombol; Shift+Tab dari `l1` kembali ke tombol | Panel boleh di depan tombol di DOM; Firefox dan WebKit belum terbukti |
| P10 | Gaya bawaan popover terbuka (html `color` putih) | `border: 3px solid`, `padding: 4px`, `overflow: auto`, `color: rgb(0, 0, 0)`, `background: rgb(255, 255, 255)`. Panel yang hanya diberi `position: static; display: flex` tingginya terpotong (`scrollHeight` 138, `clientHeight` 52) dan daftar bahasa `absolute` tidak terkena `elementFromPoint` | Reset penuh di kedua titik henti (Layar sempit) dan tes e2e `elementFromPoint` di 1280 px |
| W1 | Desktop (logo, Create, empat tautan, dropdown, toggle) muat satu baris di 900 px? | Dengan susunan kanvas (jumlah 842,25 px, dihitung dari lebar terukur) lebar isi 836 px di padding 32 px: **kurang 6,25 px**; muat mulai 907 px. Dengan padding 24 px lebar isi 852 px: lebih 9,75 px. Replika dengan jarak lebih longgar (858,25 px) malah menunjukkan kurang 22,25 px di 900 px dan baru muat di 923 px | Pertentangan 6 |
| W2 | Bar sempit dengan Create ringkas dan nama Falette, di 360 px | Jumlah 315,22 px. Padding 16 px: lebih 12,78 px. Padding 24 px: **kurang 3,22 px**. Padding 32 px: **kurang 19,22 px**, dan masih kurang 4,22 px di 375 px; baru muat mulai 380 px. Di bawah 360 px (hanya tanda) semuanya muat, bahkan 320 px dengan padding 32 px (lebih 6,16 px) | Pertentangan 5 |
| W3 | Bar sempit tanpa Create (halaman Create) | Lebih 82,63 px di 360 px dan 108 px di 320 px (padding 32 px) | Tidak bermasalah |
| W4 | Lebar elemen | Logo dengan nama 109,38 px (tanda saja 44 px); Create 101,84 px (ringkas 93,84 px); Preview 69,73; Patterns 78,55; Features 77,73; FAQ 34,61 (design system menyebut 35); dropdown 174,41 px; toggle 44 px | Dasar perhitungan di atas. Nama logo diukur dengan `letter-spacing` −0,02em (kanvas); tanpa itu (keputusanku, pertentangan 17) ≈ 2,8 px lebih lebar, dan sisa terkecil di lebar yang kupilih tetap ≥ 9,9 px. Label Create diukur 14 px (0,875rem) |
| W5 | Tinggi bar 72 px dan ruang untuk bayangan hover 10 px serta cincin fokus 3 px berjarak 8 px | Tinggi terukur 72 px. Cincin berakhir 1 px di atas garis 4 px, bayangan hover 2 px di atasnya. Di bar sempit (jarak 8 px) bayangan hover menjorok 2 px dan cincin 3 px ke tombol tetangga | Tidak ada perubahan; kucatat di laporan |

Belum terukur: Firefox dan WebKit (lebar teks, urutan Tab ke popover, `expanded` implisit), dan lebar dengan kode aplikasi sebenarnya (replika memakai angka design system). Batas lebar di atas diukur per 1 px dengan sisa 0,25 sampai 0,78 px di batasnya; nilai sisa yang kupilih di bawah (lebih dari 9 px) sengaja jauh di atas itu.

### SvelteKit 3.0.1 dan Svelte 5.57 (build tiruan)

| No. | Pertanyaan | Hasil | Akibat pada rencana |
| --- | --- | --- | --- |
| K1 | Opsi `goto` | `replace`, `shallow`, `reset`, `invalidate`, `state`, `persistState`, dan lainnya; `noScroll` dan `keepFocus` sudah dihapus (melempar galat di dev, diganti `reset: false`). `{ shallow: true }` hanya mengganti URL di bilah alamat: `page.url`, `page.params`, data, dan `<html lang>` tidak berubah | `goto(..., { reset: false })`, bukan `shallow` |
| K2 | `goto` dari `/id/create/#v=1` ke `/en/create/#v=1` | Halaman dan layout dipakai ulang (tanpa mount ulang), `load` layout berjalan ulang karena `params.lang` berubah; hash tidak dibawa kecuali ada di string URL | Hash ditulis di string URL; nilai dari `data.lang` memakai `$derived`; catatan untuk Sesi 3 |
| K3 | Apakah `page.url` mengikuti `history.replaceState` | Tidak (hanya mengikuti penugasan `location.hash`). `replaceState(null, …)` menghapus metadata SvelteKit dan merusak tombol Kembali | Baca `location.hash`; catatan untuk Sesi 3 |
| K4 | Gulir ke hash setelah navigasi | Ke elemen berid itu; bila tidak ada, ke puncak. `reset: false` membiarkan gulir. Build **gagal** bila halaman prerender menautkan `/x/#id` yang tidak ada di halaman tujuan (`handleMissingId` bawaan `fail`) | `handleMissingId: 'warn'` sementara (butir 7); `reset: false` |
| K5 | `resolve()` dan ESLint `svelte/no-navigation-without-resolve` | `href={resolve(`${lang}/#preview`)}` dan `href="{resolve(`${lang}/`)}#preview"` lolos; `goto(resolve(...) + location.search + location.hash)` ditolak ESLint, lolos bila di-cast ke `ResolvedPathname`; `resolve` dengan `${location.hash}` di dalam templat gagal di `svelte-check` | Bentuk tulisan yang kupakai di Navbar dan LanguageMenu |
| K6 | Bentuk `style` yang menulis `style="..."` ke HTML server | `style:color`, `style:--w`, dan `style="..."` menulis; `class:foo` tidak; `{@attach}` dan `bind:this` dengan `$effect` tidak | Larangan `style:` di komponen (T2) |
| K7 | Tipe dan peringatan untuk `popover` dan `popovertarget` | Ketiganya (`popover`, `popovertarget`, `popovertargetaction`) bertipe; nol peringatan kompiler dan nol galat `svelte-check` | Aman dipakai langsung di markup |
| K8 | Urutan `$effect` Navbar terhadap DOM halaman | DOM halaman sudah ada saat `$effect` Navbar pertama berjalan, saat hidrasi dan saat navigasi; layout tidak dibuat ulang antar bahasa; `onMount` tidak berulang | Listener `matchMedia` dan `afterNavigate` cukup dipasang sekali |
| K9 | Aturan lint untuk `*.svelte.ts` | Tidak ada. Objek `$state` yang diekspor lolos; ekspor yang ditimpa ditolak kompiler; `document` atau `localStorage` di lingkup modul menggagalkan `vite build` dengan `ReferenceError` | Browser global hanya di dalam fungsi; `navbar.createHidden` diubah sebagai properti |
| K10 | `afterNavigate` untuk tautan hash di halaman yang sama | Tidak dipanggil: `client.js` (baris 3190 sampai 3227) hanya memanggil `update_url` atau `scrollIntoView`, tanpa `_goto`; di build tiruan klik `/id/#preview` dari `/id/` tidak menulis apa pun, dan `goto('/en/#preview')` menulis `type=goto`. Tautan lintas halaman bertipe `link` | Penutupan panel lewat listener `click` pada panel ditambah `afterNavigate` bertipe `link` |

---

## Pertentangan

Bila sumbernya bertentangan, aturan di AGENTS.md: PRD berlaku, lalu design system untuk tampilan, dan pertentangannya disebut di sini, bukan dipilih diam-diam.

### Rencana Fase 1b dan wireframe lawan PRD dan design system

| No. | Yang bertentangan | Yang berlaku |
| --- | --- | --- |
| 1 | Rincian Sesi 2 di rencana ditulis sebelum desain akhir: ID hanya NAV-01 sampai NAV-06, NAV-09, THM-03, THM-05; uji desktop menyebut "Create, Preview, Features, FAQ" dan "tiga lainnya"; uji ponsel menyebut bar "Logo, toggle, dan tombol menu" | PRD: lima tautan (Patterns ditambahkan, NAV-02); bar ponsel memuat juga Create ringkas di Home (NAV-05); NAV-13 dan NAV-14 ditambahkan; panel di Create memuat Create. Ujinya kutulis ulang di bagian [Uji](#uji) |
| 2 | `navbar.png` menggambar bar membulat berbingkai, pemilih bahasa berupa kode "ID" dengan ikon globe, batas ponsel 768 px, Create di dalam panel, sembilan bahasa, dan tanda centang di pilihan aktif | Design system: sudut siku dan garis bawah 4 px, nama bahasa penuh tanpa globe, batas 900 px, Create di bar, dua bahasa. Gambar hanya menunjukkan urutan dasar (PRD Bagian 8) |

### Di dalam design system dan PRD

| No. | Yang bertentangan | Yang berlaku |
| --- | --- | --- |
| 3 | implementation.md (Navbar Home): panel `position: absolute; top: 100%`. Di bagian yang sama panel adalah `popover="auto"`. Popover tinggal di top layer dan `top: 100%` dihitung dari viewport (P1) | `position: fixed; top: var(--navbar-height)`. Tujuannya sama: panel menimpa halaman dan tidak mendorongnya |
| 4 | implementation.md (Navbar Home): tombol tema di luar kelompok tautan "supaya tetap terlihat saat kelompok itu disembunyikan di bawah **768** px", dan "di lebar **768 sampai 899** px padding dan jarak dirapatkan". README, PRD NAV-05, dan paragraf Create di implementation.md sendiri: **900** px | 900 px. Sisa kalimat 768 itu kuanggap peninggalan sebelum batas dipindah; aturan rapat itu kupindahkan ke 900 sampai 959 px (butir 6) |
| 5 | Kanvas Home: padding sisi bar 32 px sampai 767 px, bar sempit berisi logo, Create ringkas (tempatnya tetap ada saat tersembunyi), tema, dan menu, nama Falette tampil mulai 360 px. PRD HOME-03 dan NAV-05: harus muat di 360 × 640. Terukur: tidak muat di 360 sampai 379 px (W2) | Padding sisi 16 px di bawah 400 px, seperti artboard Create ponsel (16 px). Di 400 px ke atas tetap 32 px (muat, lebih 20,78 px). **Perlu keputusan FaL** (butir 2) |
| 6 | README: padding sisi `space-6` dan jarak antarlabel 32 px; kanvas: padding 24 px dan jarak tautan 12 px hanya di 768 sampai 899 px. Terukur: di 900 sampai 906 px susunan desktop dengan padding 32 px tidak muat (W1) | Di 900 sampai 959 px: padding 24 px dan jarak antartautan 16 px (jumlah 802,25 px, sisa 49,75 px di 900 px). Mulai 960 px nilai README. **Perlu keputusan FaL** (butir 3) |
| 7 | README: sasaran sentuh 44 px; implementation.md baris 70: bar bergaris bawah 4 px setinggi 72 px (12 + 44 + 12 + 4); artboard Create ponsel: bar 56 px (termasuk garis) dengan padding 0 16 px; implementation.md: "navbar Home dan Create tetap sama" | 72 px di mana-mana, satu `--navbar-height`. **Perlu keputusan FaL** (butir 4): bila 56 px dipilih, Sesi 4 ikut terpengaruh karena tinggi panggung Create memakai nilai ini |
| 8 | Artboard Create menggambar isi bar maksimal 1440 px dan `flex-wrap: wrap` (bar bisa pecah dua baris); artboard Home 1200 px tanpa wrap. README: lebar isi 1200 px | Tanpa wrap (tinggi tetap satu nilai). Lebar maksimal: usulanku ikuti kanvas, dipilih lewat `page.route.id`. Akibatnya logo bergeser sampai 120 px saat pindah Home ke Create di layar di atas 1440 px. **Perlu keputusan FaL** (butir 5) |
| 9 | NAV-07 (P1) menyebut Create menyala di halaman Create, sedangkan NAV-14 (P0) menuntut Create tampil sebagai tautan halaman aktif bergaris bawah di sana | Garis bawah Create di halaman Create masuk (dituntut NAV-14). Penanda section di Home (NAV-07 sisanya) dan NAV-08 tidak |
| 10 | implementation.md (Tema): "simpan pilihan hanya bila berbeda dari sistem; hapus bila sama". Di paragraf yang sama: "PRD menyimpan setiap pilihan toggle; ikuti itu". PRD THM-03: klik toggle menyimpan pilihan | PRD: setiap klik menyimpan. Saran `color-scheme: light dark` dan `light-dark()` dari bagian itu juga tidak diikuti: THM-01 menetapkan `[data-theme="dark"]` |
| 11 | NAV-05: panel menutup "saat ketukan jatuh di luar navbar". Popover `auto` menutup pada ketukan di luar **panel**, termasuk di bar; klik toggle tema menutupnya dan toggle tetap bekerja (P2) | PRD NAV-05 dipenuhi: tiga syarat tutup di PRD tetap berlaku, dan bawaan popover menutup lebih sering (juga saat ketukan jatuh di bar), yang tidak melanggar PRD |
| 12 | Kanvas Home: sun dan moon digambar dengan garis 1,8 px (artboard Create 2 px). README: garis 2 px, `vector-effect: non-scaling-stroke` | 2 px |
| 13 | Kanvas: dropdown memakai `<div>` layar penuh transparan untuk klik di luar, dan `aria-expanded` ditulis tangan di tombol menu (artboard Create ponsel juga `aria-controls`). implementation.md: panel dibuka tombol dengan `popovertarget` | Klik di luar lewat listener `pointerdown`, tanpa `<div>` penutup. `aria-expanded` dipasang setelah mount (lihat Perilaku) |
| 14 | tokens.json hanya mencantumkan gaya tipografi sebagai deskripsi, tanpa nama custom property | Kelas `.type-label`, `.type-control`, `.type-display-s` (lihat D1). Bila FaL lebih suka gaya ditulis di komponen, itu perubahan kecil |
| 15 | HOME-22 (P0, tautan "Lewati ke isi", teks di PRD) belum masuk sesi mana pun di rencana Fase 1b. Targetnya `<main id="main" tabindex="-1">`, tetapi `<main>` dimiliki halaman: `[lang=lang]/+page.svelte`, dan `create/+page.svelte` milik Sesi 3. Rencana Sesi 3 (`claude/zen-clarke-i3wndr`) memiliki berkas Create seluruhnya termasuk `<main id="main" tabindex="-1">`, dan menulis bahwa Sesi 2 hanya memasang tautan yang menunjuk `#main` sementara pemilik HOME-22 ditentukan FaL. Elemen tautannya sendiri ada di `+layout.svelte`, berkas milik Sesi 2 | **Perlu keputusan FaL** (butir 8). Usulanku: Sesi 2 menulis tautan (`<a href="#main">` sebelum `<Navbar>`, gaya implementation.md bagian "Lewati ke isi": di luar layar sampai difokus, lalu tinggi 44 px, tepi 4 px, latar `color-bg`; kunci `navbar.skip`, teks PRD) dan menambah `id="main" tabindex="-1"` pada `<main>` Home (satu atribut di berkas Home, bukan milik Sesi 3). `id="main"` di Create tetap milik Sesi 3, seperti di rencananya. Urutan Tab di tes dimulai dari tautan lewati. Bila FaL menolak: HOME-22 tetap tanpa pemilik dan tidak kukerjakan, dan Sesi 3 serta Sesi 2 saling menunggu tanpa ada yang mengerjakannya, jadi FaL perlu menetapkan pemiliknya |
| 16 | PRD NAV-02 menuntut tautan section ke Home, dan rencana menunda section-nya ke Sesi 11 sampai 12. SvelteKit menggagalkan build bila tautan prerender menuju id yang belum ada (K4) | `prerender.handleMissingId: 'warn'` di `vite.config.ts` selama Home masih kerangka, lalu dikembalikan oleh sesi yang menambah section terakhir. Alternatifnya (menaruh elemen kosong berid di kerangka Home) menambah isi yang tidak ada di PRD, jadi tidak kupilih. **Perlu keputusan FaL** (butir 7) |
| 17 | Nama logo: kanvas memberinya `letter-spacing: -0.02em`; README dan tokens.json (`display-s`) tidak | README dan tokens.json: tanpa `letter-spacing`. Lebar yang kuukur memakai −0,02em, jadi nama sebenarnya ≈ 2,8 px lebih lebar (W4); sisanya tetap cukup |
| 18 | Label tombol Create di navbar: kanvas memakai `.lbl` 12 px huruf besar; tokens.json (`label`: "Di tombol pop ukurannya 0.875rem") dan Button/README: 0,875rem | Design system: 0,875rem (14 px); pengukuran W2 dan W4 memakai 14 px |
| 19 | Jarak bar: kanvas Home 16 px (`gap`), artboard Create 24 px (`gap: 12px 24px`). implementation.md: navbar Home dan Create "tetap sama" | Satu nilai 16 px di kedua halaman (sama dengan yang kuukur); jarak antartautan 24 px di desktop |

---

## File

Tidak menyentuh milik Sesi 3: `src/routes/[lang=lang]/create/+page.svelte`, `src/lib/components/create/`, `src/lib/patterns/index.ts`, `src/lib/palettes/`, `src/lib/presets/detect.ts`.

| File | Isi |
| --- | --- |
| `src/app.css` | D1: ke-39 token; aturan dasar (`box-sizing`, `body` 1 rem, `a` untuk tautan di dalam teks, `:focus-visible`); `--navbar-height` dan `--navbar-pad`; tiga kelas tipografi; tanpa `scroll-padding-top` |
| `tests/tokens.test.ts` | D1: sama dengan `tokens.json`, pasangan kontras baru |
| `src/lib/components/Navbar.svelte` | `<nav>`, susunan bar dan panel, popover, listener `matchMedia`, penutupan panel (listener `click` pada panel dan `afterNavigate` bertipe `link`), sinkron `aria-expanded`, kait `navbar.createHidden` (hanya di rute Home) |
| `src/lib/components/navbar.svelte.ts` | Satu nilai `$state` bersama, `navbar.createHidden` (bawaan `false`), untuk Sesi 11 |
| `src/lib/components/LanguageMenu.svelte` | Dropdown bahasa: tombol, daftar, keyboard, simpan pilihan, pindah bahasa dengan query dan hash utuh |
| `src/lib/components/ThemeToggle.svelte`, `theme.svelte.ts` | Toggle dan state tema (THM-03, THM-05) |
| `src/lib/components/Logo.svelte`, `Icon.svelte` | Tanda dan nama; ikon inline bergaris (menu, panah dropdown, matahari, bulan), tanpa pustaka |
| `src/lib/assets/favicon.svg` | Tanda logo, dengan varian gelap sendiri |
| `src/routes/[lang=lang]/+layout.svelte` | Memasang `<Navbar>` di atas `{@render children()}` (dan tautan lewati sebelum `<Navbar>` bila butir 8 disetujui); `$effect` untuk `lang` tetap |
| `src/routes/[lang=lang]/+page.svelte` | Hanya bila butir 8 disetujui: `id="main" tabindex="-1"` pada `<main>` Home (satu atribut; berkas Home, bukan milik Sesi 3) |
| `vite.config.ts` | Di objek `prerender` yang sudah ada (di samping `entries`): `handleMissingId: 'warn'`, dengan komentar kapan dikembalikan (butir 7). Hash CSP skrip inline tetap dihitung otomatis |
| `src/lib/i18n/index.ts` | Fungsi `pathInLanguage()` |
| `src/lib/i18n/en.json`, `id.json` | Kelompok baru `navbar` (lihat Teks ID/EN) |
| `src/lib/inline/lang-404.js` | U6: tersimpan, awalan alamat, bahasa browser, English |
| `tests/navbar.e2e.ts` | Baru: uji navbar (lihat Uji) |
| `tests/site.e2e.ts`, `tests/inline-scripts.test.ts`, `tests/a11y.e2e.ts` | Latar gelap `rgb(0, 0, 0)` (D1) dan kasus 404 per jalur dan `locale` (U6); `show()` diperluas dengan `location` dan `navigator` (U6); axe dengan panel dan daftar bahasa terbuka (satu-satunya tempat axe untuk navbar) |
| `tests/i18n.test.ts` | Blok baru untuk `pathInLanguage`. Tes kunci yang ada sudah menjaga `navbar.*` dan membandingkan urutan kunci, jadi urutan `navbar` di `id.json` harus sama dengan `en.json` |
| `docs/laporan/fase-1b/02-navbar/laporan.md` | Setelah kode: hasil, tangkapan layar, hasil Firefox dan WebKit |

Tidak ada dependensi baru. `AGENTS.md` tidak berubah: peta foldernya sudah memuat `components/` dan `i18n/`; dua baris yang kurang untuk `palettes/` dan `components/create/` ditambah Sesi 3 sendiri.

---

## Teks ID/EN

Kelompok sendiri `navbar` di `en.json` dan `id.json`, supaya bentrok dengan Sesi 3 mudah diselesaikan. Nama menu dan section tetap English di kedua file (NFR Bahasa). Kolom Asal menyebut sumbernya; "usulan" berarti tidak ada di PRD atau kanvas dan FaL yang memutuskan (butir 9). Teks Indonesia tanpa "Anda".

| Kunci | Indonesia | English | Asal |
| --- | --- | --- | --- |
| `navbar.label` | Utama | Main | Kanvas (ID, `aria-label` navbar); EN usulan |
| `navbar.logo` | Falette | Falette | Kanvas (`aria-label` logo) |
| `navbar.create` | Create | Create | PRD NAV-02 |
| `navbar.preview` | Preview | Preview | PRD NAV-02 |
| `navbar.patterns` | Patterns | Patterns | PRD NAV-02 |
| `navbar.features` | Features | Features | PRD NAV-02 |
| `navbar.faq` | FAQ | FAQ | PRD NAV-02 |
| `navbar.menu` | Menu | Menu | Kanvas (`aria-label` tombol menu) |
| `navbar.theme` | Mode gelap | Dark mode | PRD THM-05 (ID); EN usulan |
| `navbar.language` | Bahasa: {language} | Language: {language} | Kanvas (ID, `aria-label` tombol bahasa); EN usulan |
| `navbar.languageList` | Bahasa | Language | Kanvas (ID, `aria-label` daftar); EN usulan |
| `navbar.skip` | Lewati ke isi | Skip to content | PRD HOME-22; hanya bila butir 8 disetujui |

Nama bahasa di dropdown memakai kunci `languages.en` dan `languages.id` yang sudah ada (NAV-09: dalam bahasanya sendiri, sama di semua file). Nama aksesibel logo "Falette" mengikuti kanvas; "Falette, Home" yang kutulis di versi pertama kutinggalkan karena dikarang. `navbar.skip` hanya ditambahkan bila butir 8 disetujui.

---

## Uji

Tiap tes UI dijalankan di lebar 360, 390, 800, 1280, dan 2560 px bila relevan, tanpa scroll horizontal (NFR Responsif), dalam tema terang dan gelap serta bahasa en dan id (bagian 3 rencana).

**Unit (Vitest)**

- `tokens.test.ts`: nilai terang dan gelap sama dengan `tokens.json`; tidak ada token lain; semua pasangan kontras di atas lolos.
- `pathInLanguage` (di `tests/i18n.test.ts`): tabel hasil di bagian Dropdown bahasa, termasuk `/create/` ke `/en/create/` dan `/` ke `/en/`.
- `lang-404.js` di `node:vm`: tersimpan menang atas awalan; awalan menang atas browser; awalan tak dikenal jatuh ke bahasa browser; semuanya kosong jatuh ke English; `localStorage` melempar error; judul ikut berganti; daftar bahasa sama dengan pencocok rute.

**Playwright (Chromium), `tests/navbar.e2e.ts`.** Berkas ini mengimpor `test` dan `expect` dari `./helpers/site`, supaya pemeriksa pelanggaran CSP ikut aktif (tes yang mengimpor langsung dari `@playwright/test`, seperti `home.e2e.ts`, tidak punya penjaga itu).

- Desktop 1280 px: urutan Tab (tautan lewati bila butir 8, logo, Create, empat tautan, dropdown, toggle); `href` logo `/{lang}/`; `href` Create dan empat tautan dengan awalan `/id/`, juga dari halaman Create (NAV-02); di tema gelap ubin logo berwarna `color-text` dan F `color-bg`; `nav` berlatar `color-bg` dengan `border-bottom` 4 px; tinggi bar 72 px; navbar tetap di atas setelah halaman digulir (tinggi halaman ditambah lewat CSSOM supaya tidak melanggar CSP); daftar bahasa terbuka dan `elementFromPoint` di pilihan terakhir mengembalikan pilihan itu, bukan elemen halaman (z-index dan reset popover).
- Jarak (kotak pembatas) di Home dan Create: Create ke Preview 24 px, antartautan 24 px, FAQ ke dropdown 24 px, dropdown ke toggle 16 px; di 900 sampai 959 px semuanya 16 px kecuali dropdown ke toggle.
- Create: di Home tombol Create ada di kiri Preview; di halaman Create ia tautan `aria-current="page"` tanpa bayangan pop, dan di bawah 900 px bar tidak memuat Create sedangkan panel memuatnya di butir pertama (hanya satu elemen Create di halaman, di semua lebar).
- Batas lebar: di 899 px tombol menu tampil dan tautan tersembunyi; di 900 px sebaliknya. Bar satu baris, toggle terlihat (NAV-03), dan tidak meluap di 320, 359, 360, 375, 390, 399, 400, 767, 768, 899, 900, 906, 907, 959, 960, 1024, 1440, 1441, dan 2560 px di Home, serta di 360 dan 900 px di Create; nama Falette tampil di 360 px dan tersembunyi di 359 px (nama aksesibel tetap "Falette"). Di 390 px Home: bar memuat logo, Create ringkas, toggle, dan tombol menu.
- Panel di 390 px: dibuka tombol menu; menimpa halaman (posisi isi halaman tidak berubah) dan menempel di bawah bar setelah digulir; gaya bawaan popover tereset (border, padding, overflow, `color` dan `background` sama dengan token di kedua tema); Home tidak mengulang Create. Menutup lewat: Esc (fokus kembali ke tombol), ketukan di luar, tautan ke halaman lain, tautan hash di Home (Preview di `/id/`; juga bila diklik dua kali, tanpa `hashchange`), dan pelebaran layar melewati 900 px. Ganti bahasa di panel **tidak** menutupnya dan fokus tetap di tombol dropdown. Esc saat daftar bahasa terbuka menutup daftar dulu, Esc kedua menutup panel.
- Tanpa JavaScript di 390 px: tombol menu tetap membuka panel dan tautannya terlihat.
- Dropdown bahasa (di 1280 dan 390 px): panah, Home, End, Enter, Spasi, Esc, dan Tab sesuai spesifikasi; nama bahasa dalam bahasanya sendiri; lebar tombol sama di kedua bahasa. Memilih English di `/id/create/` pindah ke `/en/create/` tanpa memuat ulang halaman (penanda di `<html>` bertahan) dengan query dan hash yang sama; tesnya membaca `location.search` dan `location.hash` sebelum klik dan mencocokkan URL sesudahnya dengan nilai itu (bukan hash literal, karena Sesi 3 menulis ulang hash). Hash yang ditulis lewat `goto(..., { shallow: true, replace: true })` (cara Create menulisnya) dan lewat `history.replaceState(history.state, …)` ikut terbawa. Menyimpan `falette:lang=en`; mengubah `<html lang>` dan judul halaman; fokus tetap di tombol dropdown dan posisi gulir tidak berubah; `localStorage` yang melempar error tidak menggagalkan perpindahan.
- Build: `npm run build` berhasil dengan `handleMissingId: 'warn'`; peringatan id yang belum ada kucatat di laporan sebagai daftar yang harus hilang di Sesi 11 sampai 12.
- Toggle: `aria-label` tetap, `aria-pressed` mengikuti `data-theme` dan tidak ada di HTML prerender; klik membalik tema dan menyimpan `falette:theme`, bertahan setelah muat ulang; dengan `localStorage.setItem` yang melempar error (`addInitScript`) klik tetap membalik `data-theme` dan `aria-pressed` (THM-03); selama belum ada pilihan tersimpan `aria-pressed` ikut berubah saat setelan sistem berubah, dan sesudah ada pilihan tidak; ikon yang tampil sesuai tema.
- Keadaan tersembunyi Create: di Home di 1280 dan 390 px, dengan atribut `data-create-hidden` dipasang tangan, tautan `visibility: hidden`, tautan lain tidak bergeser (kotak pembatas sama), dan Tab melewatinya; di halaman Create atribut itu tidak pernah memengaruhi tautan Create (terlihat). Pengikatan `navbar.createHidden` ke atribut teruji di Sesi 11.
- Fokus: semua kontrol punya cincin terlihat berwarna `color-focus`, 3 px. Mode warna paksa (`forcedColors: 'active'` diemulasi; yang diperiksa gaya terhitung): tautan aktif tetap bergaris bawah, dan toggle tema di tema gelap punya `outline` Highlight.
- `aria-expanded` tombol menu dan tombol bahasa diperiksa lewat atribut DOM (`toHaveAttribute`) di semua browser, termasuk nilai awal `false` setelah mount. Pemeriksaan tambahan lewat CDP (`Accessibility.getFullAXTree`, karena `ariaSnapshot` tidak menampilkan `expanded`) hanya di Chromium, dengan `test.skip` untuk browser lain yang kucatat di laporan.
- axe tidak ada di berkas ini: satu tempatnya `tests/a11y.e2e.ts` (WCAG 2.2 AA di `/en/`, `/id/`, `/en/create/`, `/id/create/`, di 1280 px dan 390 px, terang dan gelap, termasuk dengan panel terbuka dan daftar bahasa terbuka).
- Tidak ada pelanggaran CSP (fixture di `./helpers/site`), dan tidak ada atribut `style` di HTML prerender (T2; Svelte `style:` dan nilai yang dihitung dipasang lewat class atau JavaScript setelah mount).
- Anggaran JS awal (`budget.e2e.ts` yang ada): angkanya kucatat di laporan; target 100 KB di `/en/` dan 200 KB di `/en/create/`.

**Yang tidak bisa kuuji di container:** Firefox dan WebKit (job informasi CI; hasilnya, termasuk bila gagal, kutulis di laporan, terutama urutan Tab ke popover dan `expanded` implisit; pemeriksaan CDP hanya Chromium); Safari dan Chrome di ponsel asli (FaL, Sesi 13); gerak dikurangi saat tombol ditekan (kuperiksa lewat tangkapan layar atau uji gaya, bukan tekanan nyata).

---

## Yang bisa FaL cek

Di link Preview Vercel dari komentar PR, setelah kode jadi:

- Di ponsel, buka `/id/`: bar berisi logo, Create, tombol tema, dan tombol menu tanpa meluap; ketuk menu, pastikan panel menimpa halaman, lalu ketuk di luar, tekan Esc (bila ada keyboard), dan ikuti salah satu tautan.
- Di desktop: Tab melewati logo, Create, empat tautan, bahasa, dan tema; fokus selalu terlihat. Perkecil jendela perlahan dari 1000 ke 800 px dan lihat bar berganti ke tombol menu di 900 px tanpa meluap.
- Di `/id/create/#coba`, ganti bahasa ke English: alamat menjadi `/en/create/#coba` tanpa memuat ulang. Ini berlaku sebelum Sesi 3 digabung; sesudahnya Create menulis ulang hash menjadi kunci lengkap, jadi yang dicocokkan adalah hash sebelum dan sesudah ganti bahasa.
- Tekan toggle tema lalu muat ulang; ubah setelan gelap sistem tanpa memilih tema: halaman dan toggle ikut berubah.
- Buka alamat asal-asalan seperti `/id/tidak-ada/`: halaman 404 berbahasa Indonesia tanpa memilih bahasa lebih dulu.

---

## Perlu persetujuan

Jawaban cukup nomor dan "setuju" atau perubahannya. Butir yang belum dijawab tidak kukerjakan.

1. **NAV-13 dan NAV-14:** pembagian di [Pembagian NAV-13 dan NAV-14](#pembagian-nav-13-dan-nav-14-usulan). Catatan untuk Sesi 11: pengamat tombol hero mengisi `navbar.createHidden` dan menyetelnya kembali ke `false` saat dibersihkan.
2. **Padding sisi 16 px di bawah 400 px** (pertentangan 5). Tanpa ini navbar meluap di 360 sampai 379 px, termasuk 375 px (iPhone kecil) dan 360 px (ukuran uji PRD). Akibat visual: di 360 sampai 399 px tepi logo 16 px dari layar sementara hero Home 32 px.
3. **Padding 24 px dan jarak antartautan 16 px di 900 sampai 959 px** (pertentangan 6). Tanpa ini ada celah 900 sampai 906 px yang meluap, dan di bawah 920 px sisa lebarnya kurang dari 14 px.
4. **Tinggi bar 72 px di semua lebar dan halaman** (pertentangan 7), bukan 56 px di Create ponsel.
5. **Lebar isi bar** (pertentangan 8): ikuti kanvas (1200 px di Home, 1440 px di Create), atau satu nilai 1200 px supaya logo tidak bergeser antarhalaman.
6. **Tambahan di `app.css` di luar daftar D1 di rencana induk** (D1 hanya menyebut token warna, jarak, radius, dan bayangan): kelas `.type-label`, `.type-control`, `.type-display-s`; konstanta `--navbar-height` dan `--navbar-pad`; menghapus lima `--text-*` dan mengganti `--font-sans` dengan keluarga di `tokens.json`; reset `box-sizing`; `body` 1 rem; aturan `a` yang hanya untuk tautan di dalam teks. Aku tidak menambah `scroll-padding-top` (HOME-15 memakai `scroll-margin-top`, tugas Sesi 11).
7. **`handleMissingId: 'warn'`** (pertentangan 16): perubahan konfigurasi build di objek `prerender` di `vite.config.ts`, supaya tautan section di navbar tidak menggagalkan build sebelum section-nya ada. Sesi yang menambah section terakhir mengembalikannya ke `'fail'`.
8. **HOME-22, tautan "Lewati ke isi"** (pertentangan 15): Sesi 2 menulis tautan di `+layout.svelte` (kunci `navbar.skip`) dan `id="main" tabindex="-1"` pada `<main>` Home; `id="main"` di Create tetap milik Sesi 3. Tanpa jawaban ini P0 itu tidak ada yang mengerjakan.
9. **Teks di luar PRD dan kanvas:** teks English `navbar.label` ("Main"), `navbar.theme` ("Dark mode"), `navbar.language` ("Language: {language}"), `navbar.languageList` ("Language"), dan nama aksesibel logo "Falette" dari kanvas (bukan "Falette, Home"). AGENTS.md melarang mengarang copy, jadi teks ini kutandai usulan.

**Untuk diteruskan ke Sesi 3 (bukan keputusan, tetapi FaL yang bisa meneruskannya):** tiga catatan dan satu kontrak di bagian [Dropdown bahasa](#dropdown-bahasa-nav-09-nav-10). Aku tidak bisa menghubungi sesi itu langsung; rencananya di branch `claude/zen-clarke-i3wndr` sudah kubaca dan kontraknya kuterima.

Setelah FaL menyetujui, urutan kerjanya: (1) commit D1 dan tesnya, (2) komponen dan teks, (3) uji dan perbaikan, (4) `laporan.md` dengan tangkapan layar desktop 1280 × 800 dan ponsel 390 × 844, terang dan gelap, dengan panel tertutup dan terbuka, dan hasil CI.
