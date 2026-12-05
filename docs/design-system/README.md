Falette adalah generator wallpaper minimalis. Antarmukanya menggabungkan dua gaya: Swiss International memberi struktur (kisi, rata kiri, garis hitam, satu keluarga huruf) dan Memphis memberi permainan (warna bertabrakan, tepi tebal, bayangan keras, ornamen geometris). Swiss saat diam, Memphis saat dipilih dan saat beraksi.

## Suara dan teks

- Tulis dalam kalimat pendek dan langsung. Sapa pengguna dengan "kamu" atau "-mu"; jangan pakai "Anda".
- Pakai huruf kapital gaya kalimat di kalimat dan label biasa: "Salin link", bukan "Salin Link". Huruf besar semua hanya lewat gaya `label` (tombol pop, navbar, judul bagian panel, label kelompok); tulis teksnya tetap dalam gaya kalimat dan biarkan CSS yang membesarkannya.
- Nama menu dan section (Create, Preview, Features, FAQ), judul baris Features, serta tombol Create dan Preview tetap berbahasa Inggris di semua bahasa.
- Label tombol menyebut aksinya, dan umpan baliknya memakai kata yang sama: "Salin link" menjadi "Disalin", "Unduh" menjadi "Menyiapkan…".
- Jangan pakai emoji atau tanda seru.
- Contoh teks asli: "Wallpaper minimalis dari algoritma.", "Gratis, tanpa akun.", "Apakah Falette gratis dan tanpa akun?", "© 2026 Falette. Dibuat oleh FaL."

## Warna

### Netral

- Latar `color-bg` putih, teks dan garis `color-border-strong` hitam. Di tema gelap keduanya bertukar: latar hitam, teks dan garis putih.
- `color-surface-sunken` untuk panggung preview di Create, kotak nama file dan kode, dan latar baris saat hover.
- Teks sekunder `color-text-muted`. Garis tipis yang tidak membentuk struktur `color-border`.
- Tidak ada kartu berwarna abu-abu dan tidak ada tingkatan permukaan; struktur dibentuk oleh garis.

### Warna tabrak

- Enam warna: `color-coral`, `color-honey`, `color-blue`, `color-pink`, `color-mint`, `color-grape`. Nilainya sama di tema terang dan gelap.
- `color-coral` adalah warna aksi: tombol pop utama (Create, Unduh) dan pesan gagal.
- `color-honey` adalah warna hover tombol pop, pesan peringatan, dan latar pilihan terpilih di tema terang (`color-selected`).
- Empat warna menjadi bidang section di Home: `color-blue` (Preview), `color-pink` (Patterns), `color-honey` (How it works), dan `color-coral` (ajakan penutup). `color-mint` untuk pesan berhasil; `color-grape` untuk lapisan gelombang, ornamen, dan wallpaper contoh.
- `color-paper` adalah warna kertas wallpaper contoh dan latar hero Home; krem di tema terang, biru malam di tema gelap.
- Teks di atas coral, honey, blue, pink, dan mint selalu `color-on-field` (hitam). Teks di atas grape `color-on-grape` (putih). Jangan menaruh teks putih di atas coral.
- Warna tabrak dipakai sebagai bidang penuh atau bentuk, tidak sebagai warna teks.
- Gradien hanya milik wallpaper. Jangan memberi gradien pada antarmuka.

### Pilihan dan aksi

- Segmen dan chip terpilih berisi `color-accent` (hitam di tema terang, putih di tema gelap) dengan teks `color-on-accent`.
- Kartu pilihan terpilih (thumbnail pola, palet, preset) berlatar `color-selected` dengan tepi 4 px `color-border-strong`; yang tidak terpilih bertepi 1 px `color-border-control`.
- Tautan di dalam teks `color-link` dengan garis bawah.
- Focus ring 3 px `color-focus` dengan jarak 2 px; di atas bidang warna memakai `color-on-field`.

### Di mana warna muncul

- Home tersusun dari bidang berurutan: hero di atas `color-paper` dengan tujuh ornamen di sekitar mockup perangkat; Preview di atas `color-blue`; Patterns di atas `color-pink`; Features di atas latar halaman berupa tiga butir bergaris atas dengan gambar kecil dari produk; How it works di atas `color-honey` dengan tiga kartu bergambar; FAQ di atas latar halaman dengan garis tebal; ajakan penutup di atas `color-coral`; footer di atas bidang terbalik.
- Create: antarmukanya hitam-putih. Warna hanya muncul di tombol Unduh (`color-coral`), pilihan terpilih (`color-selected`), pesan status, dan wallpaper itu sendiri.
- Home memakai empat bidang warna, dua bagian di atas latar halaman (Features dan FAQ), dan satu bidang terbalik (footer). Bidang warna dan bagian netral berselang-seling sesudah Patterns; halaman lain tidak memakai bidang warna. Peralihan antarbidang berupa lapisan gelombang berwarna (lihat Tepi bidang), bukan garis. Bidang terbalik memakai `color-text` sebagai latar dan `color-bg` sebagai teks, jadi ikut berbalik saat tema berganti.

### Mode gelap

- Setiap token punya nilai gelap; jangan menulis warna langsung di komponen.
- Bidang warna dan ornamen tidak berubah di tema gelap, dan teks di atasnya tetap `color-on-field`.
- Tepi tebal dan bayangan keras menjadi putih di tema gelap.
- Tema website terpisah dari mode wallpaper: mengganti tema tidak mengubah varian Terang atau Gelap di preview.

## Tipografi

- Satu keluarga huruf, Inter, dengan tiga tebal: 400 untuk teks, 700 untuk label dan judul kecil, 900 untuk judul besar. Jangan memakai 500 atau 600.
- `display-xl` untuk headline hero, `display-l` untuk judul section, `display-m` untuk pertanyaan FAQ, `display-s` untuk judul kartu Features dan nama Falette di navbar (tebal 900).
- `text-l` untuk kalimat pembuka, `text-m` untuk isi, `text-s` untuk keterangan, `text-xs` untuk keterangan terkecil, `control` untuk label pilihan di panel.
- `label` selalu huruf besar dengan jarak huruf 0.08em: tombol pop, tautan navbar, judul bagian panel, label kelompok, keterangan Terang dan Gelap.
- Semua teks rata kiri. Tidak ada judul atau paragraf yang ditengahkan.
- Nama file dan kode SVG memakai `code`.
- Angka yang berjajar (ukuran layar, seed, nilai slider) memakai `font-variant-numeric: tabular-nums`.
- Jam dan tanggal di preview lock screen memakai Inter tebal 700.

## Kisi, jarak, dan bentuk

- Lebar isi maksimal 1200 px dengan padding sisi `space-6`. Di section Home judul berdiri di atas isinya, dan isi memakai lebar penuh.
- Urutan Home: navbar dan hero, Preview, Patterns, Features, How it works, lalu FAQ dengan ajakan penutup dan footer. Hero, Preview, dan FAQ masing-masing minimal satu layar penuh dan boleh memanjang bila isinya lebih panjang. Patterns, Features, dan How it works setinggi isinya saja. Judul tiap section mulai 96 px dari tepi atas bidangnya; di Preview 64 px, supaya judul, pembanding, dan tombolnya muat dalam satu layar. Patterns dan How it works: isinya pendek.
- Di bawah 1024 px (ponsel dan tablet, tegak maupun mendatar) hero tersusun satu kolom dengan urutan: judul, kalimat pembuka, mockup, lalu tombol Create dan Preview berdampingan di tengah, di bawah mockup. Di ponsel susunan itu muat dalam satu layar. Mulai 1024 px hero dua kolom: kedua tombol di bawah kalimat pembuka, rata kiri, dan mockup di kanan.
- Features berupa tiga butir bergambar kecil di atas latar halaman: 3 kolom di desktop, 2 di tablet, 1 di ponsel.
- Create di desktop mengisi tepat satu layar tanpa scroll halaman: panggung preview mengambil sisa tinggi layar dan ubin mengecil sampai muat; panel di kanan setinggi panggung.
- Bingkai wallpaper (ubin preview, pembanding) punya sela 2 px berwarna latar di antara bingkai 4 px dan gambar, supaya tepi wallpaper selalu terlihat.
- Semua jarak dari `space-1` sampai `space-9`. Section diberi jarak atas-bawah `space-9`.
- Semua komponen bersudut siku (`radius-none`). `radius-round` hanya untuk ornamen lingkaran dan pegangan pembanding. Bingkai ponsel di hero membulat karena menggambarkan perangkat.
- Tiga tebal garis: 1 px untuk garis struktur dan pemisah, 2 px untuk tepi kontrol dan panel, 4 px untuk tepi tombol pop, bingkai preview, bidang warna, pesan, pilihan terpilih, dan garis pemisah FAQ.
- Bayangan selalu keras, tanpa blur, bergeser ke kanan bawah: `shadow-pop-s`, `shadow-pop`, `shadow-pop-l`. Hanya tombol pop dan bingkai preview yang berbayangan. Sisakan ruang selebar bayangan di kanan dan bawahnya.
- Setiap sasaran sentuh minimal 44 × 44 px.

## Tepi bidang

- Di Home, bidang yang berurutan tidak dipisah garis. Tepi bawah sebuah bidang adalah lapisan gelombang berisi warna rata, tanpa garis tepi dan tanpa bayangan; lapisan terdekat berwarna bidang berikutnya, sehingga bidang itu tampak naik dari bawah. Hanya hero ke Preview yang memakai tumpukan penuh empat lapis. Semua batas lain memakai dua lapis dangkal: satu warna pengiring di belakang, lalu warna bidang berikutnya.
- Urutan warna dari jauh ke dekat. Hero ke Preview: `color-grape`, `color-coral`, `color-pink`, `color-blue`. Preview ke Patterns: `color-grape`, `color-pink`. Patterns ke Features: `color-blue`, `color-bg`. Features ke How it works: `color-coral`, `color-honey`. How it works ke FAQ: `color-grape`, `color-bg`. FAQ ke ajakan penutup: `color-pink`, `color-coral`. Ajakan penutup ke footer: `color-grape`, `color-text`. Lapisan pertama tidak memakai warna bidang tempatnya berada.
- Semua peralihan di Home memakai gelombang; tidak ada tepi lurus di antara dua bagian.
- Lapisan hanya hiasan: `aria-hidden`, tidak bisa diklik, dan tidak menutupi teks atau tombol. Bidang di atasnya menyisakan ruang kosong di bawah isinya: 252 px di hero dan 120 px di bidang lain; di bawah 861 px menjadi 200 dan 112 px; di ponsel (sampai 640 px) 184 dan 96 px.
- Bentuknya gelombang beraturan seperti pola Waves: busur sama panjang yang bergantian naik dan turun. Tiap lapisan punya panjang busur sendiri (160 sampai 240 px pada lebar 1440 px) dan mulai dari titik berbeda, supaya puncaknya tidak sejajar. Jangan memakai bukit tak beraturan, zigzag, gerigi, gradien, atau garis tepi untuk tepi bidang, dan jangan memakainya di halaman Create.

## Gerak

- Semua transisi 150 ms ease-out.
- Setiap kontrol punya tiga keadaan yang berbeda dan tetap terbaca saat bertumpuk: hover, tekan, dan fokus.
- Tombol pop: hover mengganti warna dan memperbesar bayangan; tekan menghilangkan bayangan dan menggeser tombol 6 px ke kanan bawah.
- Tombol kecil dan tombol ikon: hover memberi latar `color-surface-sunken`; tekan menggeser 2 px.
- Pilihan (segmen, chip, kartu): hover menggarisbawahi label; tekan menggeser 2 px.
- Gaya hover hanya berlaku di perangkat yang punya kursor, supaya tombol tidak tertinggal dalam keadaan hover setelah diketuk di layar sentuh.
- Hero: panggung 3D miring mengikuti kursor dan tiap ornamen ikut berputar; mockup berganti perangkat dan pola tiap 2 detik. Di Preview, pola berganti tiap 3 detik dan berhenti selama kursor atau fokus ada di pembanding. Di ajakan penutup, tumpukan tiga wallpaper berganti urutan tiap 3 detik, seirama dengan Preview, dan berhenti selama kursor ada di atasnya. Ketiganya berhenti sendiri: mockup setelah 6 pergantian (12 detik), Preview setelah 4 (12 detik), tumpukan setelah 3 (9 detik). Hitungan hanya berjalan selama gambarnya terlihat di layar, jadi Preview dan tumpukan baru mulai berganti saat pengunjung sampai di sana. Sentuhan pada gambarnya menghentikan pergantian itu seterusnya.
- Lima ornamen hero bergerak pelan dua putaran lalu diam di posisi desainnya: lingkaran kecil naik-turun, dua segitiga berayun 4°, zigzag dan gelombang bergeser ke samping. Satu putaran 7,6 sampai 13,6 detik dengan `ease-in-out`, jadi semuanya diam dalam kira-kira 27 detik.
- Saat Home digulir, lapisan tepi bidang bergeser naik atau turun dengan jarak berbeda-beda (10 sampai 110 px; 55% dari itu di bawah 861 px). Gambar hero, ornamennya, dan tumpukan wallpaper ikut bergeser dengan jarak masing-masing, dan isi Preview, isi Patterns, serta kalimat ajakan penutup naik 64 px saat bidangnya masuk layar. Gerak ini terikat pada posisi gulir, bukan pada waktu: berhenti menggulir berarti berhenti bergerak.
- Isi Features, How it works, dan FAQ tidak bergerak saat digulir; hanya lapisan gelombang di dasar bidangnya yang bergeser. Teks untuk dibaca selalu diam.
- Gerak hias di situs hanya itu: tiga pergantian berwaktu, lima ornamen, dan gerak gulir di Home. Tidak ada gerak yang berulang tanpa akhir. Halaman Create tidak punya gerak hias.
- Bila `prefers-reduced-motion` aktif, semua perpindahan mati: tombol tidak bergeser saat ditekan dan susunan 3D tampil diam dalam posisi miringnya, ornamen diam, dan lapisan tepi bidang tampil diam di posisi desainnya. Perubahan warna dan bayangan tetap berjalan.
- Jangan menggabungkan keterangan dengan titik tengah; pakai koma, mis. "2560 × 1440 px, seed 48213".

## Ikon dan logo

- Ikon digambar sebagai SVG inline bergaris: tebal garis 2 px, ujung persegi dan sambungan runcing, warna mengikuti teks (`currentColor`). Tidak ada pustaka ikon dan tidak ada emoji.
- Tebal 2 px itu tebal di layar, bukan di `viewBox`: ikon yang ditampilkan lebih besar atau lebih kecil dari ukuran gambarnya diberi `vector-effect: non-scaling-stroke`. Satu pengecualian: panah pertanyaan FAQ 3 px, supaya seimbang dengan huruf tebal 900 di sebelahnya.
- Logo terdiri dari tanda dan nama. Tanda: bujur sangkar 24 px bertepi 3 px warna teks, berisi tiga busur seperempat lingkaran dari sudut kanan bawah (`color-blue`, `color-coral`, `color-honey`), yaitu pola Arcs yang diperkecil. Nama: "Falette" dengan `display-s` tebal 900, berjarak 10 px dari tanda.
- Tanda dipakai di navbar dan boleh dipakai sebagai favicon. Jangan memutar, memiringkan, atau mengganti warnanya, dan jangan memakainya tanpa tepi.

## Navbar

- Navbar berlatar halaman dengan garis bawah 4 px `color-border-strong`.
- Kiri: logo. Kanan, berurutan: Create (tombol pop utama), Preview, Patterns, Features, FAQ, pemilih bahasa, lalu tombol tema.
- Tombol Create di navbar tampil setiap kali tombol Create di hero tidak terlihat: setelah tombol itu lewat ke atas, atau bila di layar pendek tombol itu masih di bawah lipatan. Dengan begitu layar pertama selalu punya tepat satu aksi utama. Tempatnya di kiri tautan tetap disediakan, jadi tautan lain tidak bergeser saat ia muncul dan ujung kanan navbar tidak berlubang saat ia tersembunyi.
- Tombol tema selalu terlihat di bar, di semua lebar layar.
- Di bawah 900 px, keempat tautan dan pemilih bahasa pindah ke menu yang dibuka dengan tombol ikon. Panel menu menimpa halaman di bawah navbar, tidak mendorongnya, dan menutup saat salah satu tautannya diketuk, saat ketukan jatuh di luar navbar, atau saat Escape ditekan. Tombol pop Create tampil di bar dalam ukuran ringkas (padding 12 px) dengan aturan yang sama seperti di desktop; bar berisi logo, Create, tombol tema, dan tombol menu, dan menu tidak mengulang Create. Di bawah 360 px nama Falette disembunyikan dan hanya tanda logonya yang tampil.
- Pemilih bahasa adalah dropdown berisi nama bahasa dalam bahasanya sendiri: English, Bahasa Indonesia. Bukan tombol yang langsung mengganti bahasa.
- Tautan section yang sedang terlihat diberi garis bawah 2 px `color-text`; di menu, garis bawah teks. Saat halaman masih di hero, tidak ada yang bergaris bawah.
- Tautan section minimal 44 × 44 px.
- Navbar memuat Preview, Patterns, Features, dan FAQ. How it works tidak punya tautan; selama ia terlihat, Features tetap bergaris bawah, jadi selalu ada satu tautan yang menandai posisi.

## Footer

- Footer adalah bidang terbalik tanpa garis atas; gelombang terdekat di dasar ajakan penutup memakai warna yang sama, jadi keduanya menyatu. Kiri: baris hak cipta. Kanan: satu tautan, Lisensi MIT, ke berkas `LICENSE` di repositori; `text-s` dengan garis bawah yang menebal saat hover, setinggi 44 px. Baris hak cipta memakai ukuran yang sama, `text-s`.
- Di layar sempit tautan turun ke bawah baris hak cipta, rata kiri.
