Tombol untuk satu aksi: tombol pop, tombol kecil, tombol ikon, dan tombol teks.

- **Pop utama**: isi `color-coral`, label `color-on-field` (hitam, bukan putih), tepi 4 px `color-border-strong`, bayangan `shadow-pop`. Satu per tampilan: Create di hero, navbar, dan ajakan penutup Home, Unduh di Create.
- **Pop sekunder**: sama, dengan isi `color-bg` dan label `color-text`. Untuk Preview di hero dan Acak.
- **Nonaktif**: isi `color-surface-sunken`, label `color-text-muted`, tepi `color-border-control`, tanpa bayangan, dan tidak bereaksi pada hover atau tekan. Dipakai tombol Unduh selama pesan "PNG terlalu besar" tampil; tombolnya tetap bisa difokus dan diberi `aria-disabled="true"`.
- **Fokus**: focus ring tombol pop berjarak 8 px, supaya tidak menimpa bayangannya.
- **Hover, tekan, fokus**: tiga keadaan yang tetap terbaca saat bertumpuk. Hover mengganti isi menjadi `color-honey` dan bayangan menjadi `shadow-pop-l`; tekan menghilangkan bayangan dan menggeser tombol 6 px ke kanan bawah; fokus memberi focus ring. Semua 150 ms. Dengan `prefers-reduced-motion`, tekan hanya menghilangkan bayangan tanpa bergeser.
- **Di atas bidang warna**: tepi dan bayangan memakai `color-on-field`, dan hover memakai `color-honey`. Karena itu bidang `color-honey` (How it works) tidak memuat tombol pop. Tombol di atas bidang `color-coral` berisi putih, supaya tidak sewarna dengan bidangnya.
- **Tombol kecil**: tinggi 44 px, tepi 2 px `color-border-strong`, tanpa bayangan, label gaya `control`. Hover memberi latar `color-surface-sunken`; tekan menggesernya 2 px. Untuk Salin link, Acak palet, Hapus slot, dan Urungkan di samping Acak. Saat nonaktif (`aria-disabled="true"`) label dan tepinya redup dan tombol tidak bereaksi.
- **Tombol ikon**: 44 × 44 px, tepi 2 px, wajib punya `aria-label`. Untuk tema, bahasa, menu, tukar orientasi.
- **Tombol teks**: label gaya `label` bergaris bawah 2 px, tanpa tepi. Untuk "Selesai" di lembar bawah.

Tinggi tombol pop 56 px di hero, 52 px di bar aksi Create, dan 44 px di navbar (dua yang terakhir dengan `shadow-pop-s`). Label tombol pop memakai gaya `label` berukuran 0.875rem, kecuali tombol Create di navbar yang memakai 0.75rem. Label dibungkus `<span>` yang dipangkas ke tinggi huruf besar supaya tepat di tengah tombol.

Yang kamu sediakan: label (kata kerja), ikon opsional di kiri, dan keadaan sibuk bila aksinya butuh waktu. Saat sibuk, label berganti (mis. "Menyiapkan…") dan tombol tidak bisa ditekan lagi.

Jangan memberi label putih di atas `color-coral` (kontrasnya hanya 2,8:1), jangan menaruh dua tombol pop utama berdampingan, dan jangan memberi bayangan pada tombol kecil.
