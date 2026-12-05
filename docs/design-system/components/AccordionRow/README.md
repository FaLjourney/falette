Baris akordeon panel Create: judul bagian, pilihan aktif, dan isi yang terbuka satu per satu.

Panel bertepi 2 px `color-border-strong`, bersudut siku, berlatar `color-surface`. Kepala baris adalah `<button>` selebar panel, tinggi minimal 56 px: panah di kiri tepat sebelum judul (menunjuk ke kanan saat tertutup, ke bawah saat terbuka), judul dengan gaya `label` berukuran 0.8125rem, lalu ringkasan pilihan aktif di kanan dengan `text-s` berwarna `color-text-muted`. Baris dipisah garis 1 px `color-border-strong`. Saat hover kepala baris berlatar `color-surface-sunken`.

Di desktop panel setinggi panggung preview. Baris-barisnya bergulir di dalam panel bila tidak muat, sementara bar aksi tetap di dasar panel, sehingga Acak dan Unduh tidak pernah berpindah tempat.

Di layar desktop yang pendek panel dirapatkan supaya kelima judul baris tetap terlihat saat Pola terbuka. Di bawah tinggi 880 px: judul baris 48 px, isi baris berpadding 0 16 12 dengan jarak 12 px, gambar ubin pola 2:1, slider satu baris, dan bar aksi berpadding 12 20 16 16. Di bawah 700 px judul baris menjadi 44 px.

Kelima judul baris menempel di area gulir panel: judul baris yang terbuka dan judul di atasnya menumpuk di tepi atas, judul sesudahnya di tepi bawah, sehingga ringkasan tiap bagian selalu terlihat walau isi baris lebih panjang dari panel (PRD 8.1). Judul berlatar `color-surface` dengan garis atas 1 px, dan membuka sebuah baris mengembalikan gulir ke atas.

Urutan barisnya tetap: Perangkat, Pola, Warna, Mode, Ekspor. Membuka satu baris menutup baris lain, dan Pola terbuka saat halaman pertama dibuka.

Bar aksi menempel di bawah panel, dipisah garis 2 px `color-border-strong`: Urungkan (tombol kecil 44 × 52 px berikon panah balik, tanpa bayangan), Acak (pop sekunder), dan Unduh (pop utama); kedua tombol pop setinggi 52 px dengan `shadow-pop-s`. Urungkan berjarak 8 px dari Acak, Acak berjarak 16 px dari Unduh. Urungkan punya `aria-label` "Urungkan perubahan terakhir" dan `title` "Urungkan (Ctrl/Cmd+Z)". Label Acak dan Unduh tidak pernah patah baris (`white-space: nowrap`). Di tata letak ponsel dan tablet bar tidak memuat petunjuk tombol R. Bila bar lebih sempit dari 330 px (layar sekitar 360 px ke bawah), Acak menjadi tombol persegi 52 px berisi ikon saja, dengan tulisan "Acak" tetap ada untuk pembaca layar dan sebagai `title`, dan Unduh memakai sisa lebar dengan ikon dan label lengkap, karena labelnya memuat format dan keadaan "Menyiapkan…". Acak dan Urungkan menyebut pintasannya lewat `aria-keyshortcuts`. Label Unduh mengikuti format: Unduh PNG, Unduh SVG, atau Salin kode (berikon salin) saat formatnya Kode SVG; selama berkas dibuat labelnya "Menyiapkan…" tanpa ikon. Sisakan 4 px di kanan dan bawah bar untuk bayangan.

Yang kamu sediakan: judul, teks ringkasan (nama preset atau "lebar × tinggi", nama pola, nama palet atau "Kustom", tampilan, format dan varian), dan isi baris.

Kepala baris memakai `aria-expanded`. Ringkasan selalu terlihat, juga saat baris tertutup. Jangan menaruh tombol Acak atau Unduh di dalam baris, dan jangan memberi panel bayangan keras; bayangan hanya untuk tombol pop, ubin Patterns di Home, bingkai pembanding, dan bingkai preview wallpaper.
