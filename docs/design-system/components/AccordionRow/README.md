Baris akordeon panel Create: judul bagian, pilihan aktif, dan isi yang terbuka satu per satu.

Panel bertepi 2 px `color-border-strong`, bersudut siku, berlatar `color-surface`. Kepala baris adalah `<button>` selebar panel, tinggi minimal 56 px: panah di kiri tepat sebelum judul (menunjuk ke kanan saat tertutup, ke bawah saat terbuka), judul dengan gaya `label` berukuran 0.8125rem, lalu ringkasan pilihan aktif di kanan dengan `text-s` berwarna `color-text-muted`. Baris dipisah garis 1 px `color-border-strong`. Saat hover kepala baris berlatar `color-surface-sunken`.

Di desktop panel setinggi panggung preview. Baris-barisnya bergulir di dalam panel bila tidak muat, sementara bar aksi tetap di dasar panel, sehingga Acak dan Unduh tidak pernah berpindah tempat.

Urutan barisnya tetap: Perangkat, Pola, Warna, Mode, Ekspor. Membuka satu baris menutup baris lain, dan Pola terbuka saat halaman pertama dibuka.

Bar aksi menempel di bawah panel, dipisah garis 2 px `color-border-strong`: Acak (pop sekunder) dan Unduh (pop utama), keduanya setinggi 52 px dengan `shadow-pop-s`. Sisakan 4 px di kanan dan bawah bar untuk bayangan.

Yang kamu sediakan: judul, teks ringkasan (nama preset atau "lebar × tinggi", nama pola, nama palet atau "Kustom", tampilan, format dan varian), dan isi baris.

Kepala baris memakai `aria-expanded`. Ringkasan selalu terlihat, juga saat baris tertutup. Jangan menaruh tombol Acak atau Unduh di dalam baris, dan jangan memberi panel bayangan keras; bayangan hanya untuk tombol pop dan bingkai preview.
