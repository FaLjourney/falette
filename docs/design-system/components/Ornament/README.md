Ornamen geometris: lingkaran, segitiga, zigzag, dan gelombang berwarna yang melayang di sekitar mockup perangkat di hero Home.

- **Bentuk isi** (lingkaran, segitiga): berisi satu warna (`color-honey`, `color-coral`, `color-grape`, `color-mint`) dengan garis tepi 4 px `color-border-strong`.
- **Bentuk garis** (zigzag, gelombang): garis setebal 14 px tanpa tepi, berwarna `color-blue` atau `color-pink`.
- Ukuran dan posisi ditulis relatif terhadap lebar area gambar (satuan `cqw`), jadi seluruh susunan mengecil bersama kolomnya: 480 px di desktop, 420 px di tablet, 240 px di ponsel. Bentuk boleh keluar dari tepi area gambarnya dan saling menimpa; jangan menaruhnya di atas teks atau tombol.

Di hero, tujuh ornamen dan mockup perangkat berada pada kedalaman berbeda di dalam satu panggung berperspektif. Panggung miring mengikuti kursor, dan tiap ornamen ikut berputar beberapa derajat dengan arah yang berbeda-beda, 150 ms. Tanpa kursor, panggung diam di posisi miringnya.

Lima ornamen juga bergerak pelan terus-menerus: lingkaran kecil naik-turun, dua segitiga berayun 4°, zigzag dan gelombang bergeser ke samping. Lingkaran besar dan mockup diam, supaya ada yang tetap. Saat halaman digulir, tiap ornamen bergeser dengan jarak berbeda sehingga susunannya merenggang.

Mockup berisi wallpaper dari engine dengan jam, dan mengikuti tema website: wallpaper terang di tema terang, gelap di tema gelap. Setiap 2 detik bentuk perangkat (ponsel, tablet, desktop) dan polanya berganti di dalam kotak berukuran tetap. Pergantian berhenti selama kursor, sentuhan, atau fokus ada di mockup, saat tab tidak aktif, dan saat `prefers-reduced-motion` aktif.

Bingkai mockup bertepi 4 px dengan bayangan keras; sudutnya membulat karena menggambarkan perangkat, bukan komponen antarmuka.

Yang kamu sediakan: tidak ada. Susunan hero sudah tetap; ornamen bukan komponen yang ditaburkan di tempat lain.

Ornamen hanya ada di hero Home. Section lain tidak memakai ornamen: sebagian besar sudah berupa bidang warna, dan di FAQ ornamen mengalihkan mata dari pertanyaan. Halaman Create juga tidak, supaya wallpaper menjadi satu-satunya gambar di layar. Seluruh susunan diberi satu `role="img"` dengan satu deskripsi, dan tiap bentuk `aria-hidden`.
