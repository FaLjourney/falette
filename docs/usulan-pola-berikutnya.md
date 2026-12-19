# Usulan Pola Berikutnya Falette

Status: **sudah dibangun semua** (53 pola, total 150 saat itu; kini 200 pola). Dokumen ini arsip usulan, bukan daftar pekerjaan.

Disusun 18 Desember 2026, setelah 97 pola + 4 efek lapisan terbangun dan diperiksa.
Keputusan Naufal 18 Desember 2026: ke-53 pola dibangun, total 150 pola. Karakter visualnya menunggu vonis Naufal.

Total usulan **53 pola baru**: 97 yang sudah ada + 53 = **150 pola**. Tonggaknya
eksplisit mengikuti urutan daftar ini: 3 penggenap mencapai **100**, gelombang
Alam sampai Tipografi (30 pola) mencapai **130**, lalu Lain yang kuat + Penutup
(20 pola) mencapai **150**. Berhenti di tonggak mana pun tetap utuh — 130 bukan
setengah jadi.

Catatan jujur soal mutu: usulan dipilih dari celah katalog yang nyata. Lewat
150 total, risiko variasi tipis naik dan pemilih pola makin berat dijelajahi,
jadi gelombang sesudahnya hanya layak kalau vonis per gelombang membuktikan
karakternya masih betul-betul berbeda.

## Prinsip usulan

- **Tidak duplikat, bukan variasi tipis.** Setiap usulan dicek terhadap 97 pola yang ada
  (`falette-daftar-pola.md`). Yang berdekatan dengan pola lama diberi catatan pembeda;
  kalau pembedanya tidak bisa dijaga saat dibangun, pola itu sebaiknya dibuang, bukan dipaksakan.
- **Karakter dulu, jumlah kemudian.** Pola baru harus terbaca sebagai dirinya sendiri
  di thumbnail kecil dan tetap minimalis di ukuran wallpaper penuh.
- **Kategori memakai 9 kategori yang sudah ada** (Lanskap, Gradasi, Geometri,
  Ubin & tekstil, Organik, Matematika, Garis & aliran, Retro & digital, Langit & cuaca)
  supaya tidak perlu kategori baru di pemilih pola. Tema pengelompokan di dokumen ini
  (alam, arsitektur, dst.) hanya cara menyusun usulan.
- **Parameter memakai kunci label yang sudah ada** sebisa mungkin (Lapisan, Kerapatan,
  Ukuran, Ketebalan, Sudut, Sebaran, Kelembutan, Geser, Regangan, Lengkung, Fokus,
  Amplitudo, Frekuensi, Tinggi) agar label ID/EN tidak bertambah. Kunci baru ditandai †.
- **Kesulitan** = perkiraan usaha memprogram + menjaga mutunya:
  Rendah (geometri langsung), Sedang (perlu penalaan seed/komposisi),
  Tinggi (algoritma khusus atau risiko hasil ramai/kosong antar-seed).
- **Prioritas** ditandai ★ pada pola yang menurut penilaian ini paling kuat:
  karakter jelas, mengisi celah katalog, dan layak wallpaper.

Catatan teknis yang sudah diketahui: 97 modul pola saat ini terimpor statis,
jadi bundle membesar tiap pola ditambah. Lazy loading per pola sebaiknya
dikerjakan sebelum gelombang besar berikutnya, bukan sesudahnya.

---

## Penggenap menuju 100 pola (3 pola)

Tiga pola ini dipilih mengisi celah terbesar katalog sekarang:
motif Indonesia belum ada sama sekali, astronomi baru diwakili Starfield,
dan lanskap buatan manusia (selain Skyline) belum ada.

| Prioritas | ID              | Nama          | Kategori       | Penjelasan                                                                                                                                                                                                                                                               | Parameter slider                        | Kesulitan                                                                                                                      |
| --------- | --------------- | ------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| ★         | `batik-kawung`  | Batik Kawung  | Ubin & tekstil | Empat elips berpotongan membentuk bunga kawung yang berulang rapat seperti batik klasik Jawa. Pembeda dari Overlapping Circles: elipsnya lonjong berorientasi, berpotongan di satu pusat per motif, dan tersusun grid teratur, bukan lingkaran sama besar yang tersebar. | Kerapatan, Ukuran, Ketebalan            | Sedang — geometri elips berpotongan mudah, yang perlu ditala adalah proporsi motif agar terbaca kawung, bukan kelopak generik. |
| ★         | `moon-phases`   | Moon Phases   | Langit & cuaca | Deretan fase bulan dari sabit tipis sampai purnama melintasi langit, ukuran dan jaraknya mengikuti seed. Pembeda dari Starfield: subjeknya satu barisan bulan besar yang tenang, bukan taburan bintang kecil.                                                            | Lapisan (jumlah bulan), Ukuran, Sebaran | Rendah — fase bulan adalah dua busur; pekerjaan utamanya komposisi dan cahaya lembut di varian gelap.                          |
| ★         | `rice-terraces` | Rice Terraces | Lanskap        | Teras sawah bertingkat menuruni lereng, tiap tingkat bidang warna datar dengan garis air tipis di tepinya. Pembeda dari Topography (garis kontur) dan Hills (bukit mulus): ini bidang bertangga dengan tepi tegas dan pantulan air.                                      | Lapisan, Lengkung, Kelembutan           | Sedang — tangga kontur dari noise perlu dijaga agar tidak berubah jadi pita gelombang biasa.                                   |

Setelah ketiganya: **100 pola + 4 efek lapisan**, dan angka "100" di katalog
akhirnya berarti 100 pola sungguhan.

---

## Gelombang menuju 130 pola (30 pola)

### Alam (6 pola) — total sesudahnya 106

| Prioritas | ID                | Nama            | Kategori | Penjelasan                                                                                                                                                                                                                | Parameter slider               | Kesulitan                                                                                         |
| --------- | ----------------- | --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------- |
| ★         | `bamboo-grove`    | Bamboo Grove    | Lanskap  | Batang-batang bambu vertikal beruas dengan daun tipis di sela-selanya, berlapis kabut di belakang. Pembeda dari Pine Forest: subjeknya tiang vertikal beruas, bukan siluet pohon segitiga.                                | Kerapatan, Tinggi, Kelembutan  | Sedang — ruas dan daun harus cukup untuk terbaca bambu tanpa jadi ramai.                          |
|           | `volcano`         | Volcano         | Lanskap  | Kerucut gunung berapi berlapis strata dengan kepulan asap lembut dan aliran lava tipis dari kawah.                                                                                                                        | Tinggi, Lapisan, Kelembutan    | Sedang — asap dan lava mudah jadi norak; perlu ditahan sangat minimalis.                          |
| ★         | `monstera-leaves` | Monstera Leaves | Organik  | Daun-daun besar berlubang dan berbelah tumpang tindih seperti tanaman tropis dilihat dari atas. Pembeda dari Blobs/L-System: bentuk daunnya spesifik dengan belahan dan lubang khas monstera.                             | Kerapatan, Ukuran, Geser       | Tinggi — menggambar daun berbelah yang meyakinkan dari kurva bezier perlu penalaan bentuk.        |
|           | `coral-reef`      | Coral Reef      | Organik  | Cabang-cabang karang dan kipas laut tumbuh dari dasar dengan gelembung kecil naik. Pembeda dari DLA: cabangnya tebal berujung bulat dan berlapis warna, bukan agregasi partikel tipis.                                    | Kerapatan, Ketebalan, Sebaran  | Tinggi — percabangan organik mudah terlihat seperti petir atau akar kalau proporsinya salah.      |
|           | `waterfall`       | Waterfall       | Lanskap  | Air terjun vertikal berlapis garis jatuh dari tebing ke kolam beriak di bawahnya. Pembeda dari Waves/Ripple: gerakannya vertikal jatuh, bukan gelombang horizontal.                                                       | Ketebalan, Kelembutan, Sebaran | Sedang — garis jatuh + kabut percikan perlu dijaga tidak jadi tirai garis lurus.                  |
|           | `desert-dunes`    | Desert Dunes    | Lanskap  | Punggung bukit pasir tajam dengan sisi terang dan sisi bayang yang tegas bertemu di satu garis lengkung. Pembeda dari Hills: tiap bukit punya dua bidang kontras yang bertemu di punggungan, bukan lapisan mulus sewarna. | Lapisan, Lengkung, Sudut       | Rendah — dua bidang per bukit; risiko utamanya kemiripan rasa dengan Hills bila kontrasnya lemah. |

### Arsitektur (6 pola) — total sesudahnya 112

| Prioritas | ID                 | Nama             | Kategori       | Penjelasan                                                                                                                                                                                           | Parameter slider              | Kesulitan                                                                                    |
| --------- | ------------------ | ---------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------- |
| ★         | `rose-window`      | Rose Window      | Geometri       | Jendela mawar kaca patri: kelopak radial dan cincin kaca berwarna dipisah garis timah gelap. Pembeda dari Kaleidoscope/Mosaic: strukturnya arsitektural berpusat satu dengan garis pemisah tegas.    | Lapisan, Kerapatan, Ketebalan | Sedang — pembagian kelopak radial mudah, menjaga warna kaca tetap tenang yang sulit.         |
| ★         | `zellige`          | Zellige          | Ubin & tekstil | Ubin bintang delapan dan salib khas Maroko yang saling mengunci menutupi bidang. Pembeda dari Hexagon/Penrose: bentuk bintangnya spesifik dan berulang teratur.                                      | Kerapatan, Ukuran, Geser      | Sedang — geometri bintang-satu-ubin harus presisi agar sambungannya rapat.                   |
|           | `spiral-staircase` | Spiral Staircase | Geometri       | Tangga spiral dilihat dari atas: anak tangga berbentuk juring berputar mengelilingi sumbu tengah. Pembeda dari Tunnel/Golden Spiral: isinya juring tangga berundak dengan bayangan tiap anak tangga. | Lapisan, Ukuran, Sudut        | Rendah — juring berputar; bayangan bertingkat memberi rasa kedalamannya.                     |
|           | `torii-gates`      | Torii Gates      | Lanskap        | Gerbang torii merah berderet mengecil ke kejauhan di atas air atau jalan setapak.                                                                                                                    | Lapisan, Sebaran, Kelembutan  | Sedang — perspektif deretan gerbang dan pantulannya perlu komposisi yang tidak kaku.         |
|           | `bridge-truss`     | Bridge Truss     | Geometri       | Rangka jembatan baja segitiga-segitiga berulang membentang di atas sungai dengan tiang penyangga. Pembeda dari Circuit/String Art: rangkanya struktural berulang dengan dek dan kabel gantung.       | Kerapatan, Tinggi, Ketebalan  | Rendah — rangka segitiga teratur; variasi seed dari bentang dan jumlah tiang.                |
|           | `pagoda`           | Pagoda           | Lanskap        | Siluet pagoda bertingkat dengan atap melengkung ke atas di tiap lantai, berlapis kabut. Pembeda dari Skyline: satu bangunan ikonik bertingkat, bukan deretan gedung.                                 | Lapisan, Tinggi, Kelembutan   | Sedang — lengkung atap tiap tingkat harus konsisten agar terbaca pagoda, bukan menara biasa. |

### Tekstil dunia, termasuk batik dan tenun Indonesia (8 pola) — total sesudahnya 120

Kelompok ini yang paling khas untuk Falette: palet Batik sudah ada,
tetapi belum ada satu pun motif tekstil Indonesia di katalog.

| Prioritas | ID             | Nama         | Kategori       | Penjelasan                                                                                                                                                                                                       | Parameter slider               | Kesulitan                                                                                    |
| --------- | -------------- | ------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| ★         | `mega-mendung` | Mega Mendung | Ubin & tekstil | Awan berlapis-lapis bergelombang khas batik Cirebon, tiap awan pita warna bertingkat dari gelap ke terang. Pembeda dari Clouds: awannya stilasi datar berlapis tegas, bukan bentuk blur.                         | Lapisan, Ukuran, Sebaran       | Sedang — bentuk awan mega mendung punya siluet khas yang harus ditangkap, bukan awan kartun. |
| ★         | `batik-parang` | Batik Parang | Ubin & tekstil | Motif parang: deretan diagonal bentuk S melengkung berulang miring seperti ombak tak putus. Pembeda dari Stripes/Wavy Stripes: unitnya bentuk S padat berorientasi diagonal, bukan garis.                        | Kerapatan, Sudut, Ukuran       | Sedang — bentuk S parang dan ritme diagonalnya perlu penalaan agar tidak jadi koma acak.     |
|           | `tenun-ikat`   | Tenun Ikat   | Ubin & tekstil | Motif tenun ikat dengan tepi warna berbulu halus karena benang dicelup sebelum ditenun. Pembeda dari Plaid/Stripes: tepinya sengaja tidak tegas dan motifnya geometris bertingkat khas ikat.                     | Kerapatan, Kelembutan, Sebaran | Sedang — efek tepi berbulu yang terkendali tanpa blur menyeluruh.                            |
|           | `songket`      | Songket      | Ubin & tekstil | Kain songket: belah ketupat kecil benang emas bertabur di atas bidang warna dalam dengan pita tepi. Pembeda dari Argyle: ketupatnya kecil bertabur sebagai sulaman, bukan ubin besar bersilang garis.            | Kerapatan, Ukuran, Ketebalan   | Rendah — taburan motif kecil di atas bidang; tantangannya menjaga kesan mewah tanpa ramai.   |
|           | `ulos`         | Ulos         | Ubin & tekstil | Kain ulos Batak: lajur-lajur vertikal tegas dengan pita motif geometris kecil di antaranya. Pembeda dari Plaid: lajur vertikal dominan dengan pita motif, bukan kotak-kotak simetris.                            | Lapisan, Kerapatan, Ketebalan  | Rendah — komposisi lajur; motif pita kecilnya yang memberi identitas.                        |
|           | `kente`        | Kente        | Ubin & tekstil | Kain kente Ghana: blok-blok lajur warna cerah bermotif geometris berbeda tiap lajur. Pembeda dari Mondrian: lajurnya vertikal berulang dengan motif tenun di dalam bloknya.                                      | Lapisan, Kerapatan, Sebaran    | Rendah — blok lajur bermotif; risiko ramai karena warna kente memang berani.                 |
|           | `sashiko`      | Sashiko      | Ubin & tekstil | Sulaman sashiko Jepang: garis jahitan putus-putus putih membentuk gelombang dan bintang di atas kain indigo. Pembeda dari Crosshatch: garisnya jahitan terputus teratur membentuk motif, bukan arsiran bayangan. | Kerapatan, Ketebalan, Lengkung | Sedang — pola jahitan seigaiha/asanoha dari segmen putus-putus perlu presisi.                |
|           | `kilim`        | Kilim        | Ubin & tekstil | Karpet kilim: medali belah ketupat bertingkat di tengah dengan border geometris bergerigi. Pembeda dari Argyle/Herringbone: komposisinya satu medali pusat + border, bukan ubin berulang penuh.                  | Lapisan, Ukuran, Ketebalan     | Sedang — medali bertingkat dan border harus seimbang di rasio ponsel maupun desktop.         |

### Astronomi (5 pola) — total sesudahnya 125

| Prioritas | ID                | Nama            | Kategori       | Penjelasan                                                                                                                                                                              | Parameter slider            | Kesulitan                                                                                                  |
| --------- | ----------------- | --------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ★         | `orbits`          | Orbits          | Langit & cuaca | Lintasan elips planet-planet mengelilingi satu matahari kecil, tiap lintasan satu planet berwarna. Pembeda dari Circles/Plexus: elipsnya sepusat miring dengan planet di titik berbeda. | Lapisan, Regangan, Sudut    | Rendah — elips sepusat; kemiringan dan posisi planet dari seed memberi variasi.                            |
|           | `eclipse`         | Eclipse         | Langit & cuaca | Gerhana matahari: cakram hitam dengan korona cahaya berdenyut dan cincin berlian di satu tepi.                                                                                          | Ukuran, Kelembutan, Sebaran | Sedang — korona yang halus tanpa jadi ledakan garis radial biasa.                                          |
|           | `comets`          | Comets          | Langit & cuaca | Beberapa komet melintas diagonal dengan ekor cahaya memudar di langit berbintang tipis. Pembeda dari Starfield/Lightning: subjeknya garis cahaya berekor panjang yang lembut.           | Kerapatan, Ketebalan, Sudut | Rendah — kepala terang + ekor gradasi; jaga bintang latar tetap tipis.                                     |
|           | `zodiac-wheel`    | Zodiac Wheel    | Matematika     | Roda zodiak: cincin dua belas sektor dengan tanda dan pembagian derajat seperti peta langit kuno. Pembeda dari HUD Radar: isinya sektor zodiak dan simbol, bukan sapuan radar.          | Lapisan, Ketebalan, Geser   | Sedang — simbol zodiak sebagai teks/glyph perlu font yang tersedia; alternatifnya tanda geometris abstrak. |
|           | `globe-graticule` | Globe Graticule | Geometri       | Bola dunia garis bujur-lintang melengkung dengan satu benua abstrak terarsir. Pembeda dari Wireframe Terrain/Graph Paper: gridnya melengkung mengikuti bola.                            | Kerapatan, Ketebalan, Geser | Sedang — proyeksi garis bola dan benua abstrak yang tidak terlihat seperti peta sungguhan yang salah.      |

### Tipografi (5 pola) — total sesudahnya **130**

ASCII dan Digital Rain sudah memakai karakter sebagai tekstur;
kelompok ini memakai huruf sebagai bentuk utama.

| Prioritas | ID                    | Nama                | Kategori        | Penjelasan                                                                                                                                                                                    | Parameter slider              | Kesulitan                                                                                |
| --------- | --------------------- | ------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------- |
| ★         | `big-glyph`           | Big Glyph           | Retro & digital | Satu huruf atau tanda baca raksasa terpotong tepi kanvas, hurufnya dari seed, sisanya ruang kosong tenang. Pembeda dari ASCII: satu glyph besar sebagai komposisi, bukan grid karakter kecil. | Ukuran, Geser, Sudut          | Rendah — teks SVG besar; pilihan huruf dan potongannya yang menentukan rasa.             |
|           | `alphabet-grid`       | Alphabet Grid       | Retro & digital | Grid spesimen huruf A–Z seperti lembar uji huruf, sebagian sel terisi warna. Pembeda dari Graph Paper/Mosaic: isinya huruf sungguhan tersusun rapi.                                           | Kerapatan, Ukuran, Sebaran    | Rendah — grid teks; perlu font yang konsisten di ekspor SVG (font generik atau outline). |
|           | `morse-code`          | Morse Code          | Retro & digital | Baris-baris titik dan garis sandi morse membentuk pita ritmis dari kata tersembunyi dari seed. Pembeda dari Waveform/Dots: ritmenya kode titik-garis horizontal berbaris.                     | Kerapatan, Ketebalan, Sebaran | Rendah — titik/garis berbaris; kata dari seed bisa jadi kejutan kecil.                   |
|           | `ampersand`           | Ampersand           | Geometri        | Tanda & berulang dalam berbagai ukuran dan rotasi seperti pola kertas kado tipografis. Pembeda dari Memphis: satu glyph yang sama berulang, bukan confetti bentuk campur.                     | Kerapatan, Ukuran, Sudut      | Rendah — pengulangan glyph; jaga agar tidak terasa seperti watermark.                    |
|           | `calligraphy-strokes` | Calligraphy Strokes | Garis & aliran  | Sapuan kuas kaligrafi tebal-tipis melengkung bebas, seperti latihan goresan tinta. Pembeda dari Flow Field/Ribbons: goresannya sedikit, besar, dan bertepi tinta.                             | Ketebalan, Lengkung, Sebaran  | Tinggi — goresan kuas yang meyakinkan butuh lebar variabel mengikuti kecepatan kurva.    |

Di titik ini katalog mencapai **130 pola** — batas bawah kisaran yang diperkirakan.
Dua puluh pola berikutnya membawa ke batas atas 150; semuanya tetap harus lolos
syarat yang sama: karakter berbeda, bukan variasi tipis.

---

## Gelombang menuju 150 pola (20 pola)

### Lain yang kuat (7 pola) — total sesudahnya 137

| Prioritas | ID                 | Nama             | Kategori        | Penjelasan                                                                                                                                                                                               | Parameter slider              | Kesulitan                                                                                                 |
| --------- | ------------------ | ---------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| ★         | `tangram`          | Tangram          | Geometri        | Keping-keping tangram tersusun membentuk siluet hewan atau benda dari segitiga dan jajar genjang. Pembeda dari Low Poly/Origami: kepingnya sedikit, besar, dan membentuk figur terbaca.                  | Ukuran, Sebaran, Sudut        | Tinggi — menyusun figur terbaca dari keping tangram secara prosedural itu soal komposisi, bukan geometri. |
| ★         | `gears`            | Gears            | Geometri        | Roda gigi saling mengait berputar, gigi-giginya pas bertemu di titik singgung. Pembeda dari Circles/HUD Radar: giginya mengait secara mekanis antar-roda.                                                | Kerapatan, Ukuran, Ketebalan  | Sedang — rasio gigi dan fase putaran harus pas agar kaitannya tidak tumpang tindih.                       |
|           | `piano-keys`       | Piano Keys       | Retro & digital | Tutup piano dari atas: tuts putih panjang dan tuts hitam pendek berkelompok dua-tiga. Pembeda dari Stripes/Waveform: pengelompokan tuts hitamnya khas piano.                                             | Kerapatan, Tinggi, Geser      | Rendah — persegi panjang teratur; variasi seed dari rentang oktaf dan posisi.                             |
|           | `hot-air-balloons` | Hot Air Balloons | Langit & cuaca  | Balon udara warna-warni melayang berlapis dengan keranjang kecil, makin jauh makin kecil dan pudar. Pembeda dari Clouds/Starfield: subjeknya balon bergaris vertikal yang terbaca jelas.                 | Kerapatan, Ukuran, Kelembutan | Sedang — garis panel balon dan keranjang harus tetap terbaca di ukuran kecil.                             |
|           | `paper-planes`     | Paper Planes     | Langit & cuaca  | Pesawat kertas meluncur dengan jejak lintasan putus-putus melengkung di langit kosong.                                                                                                                   | Kerapatan, Lengkung, Sebaran  | Rendah — siluet pesawat kertas sederhana; jejaknya yang memberi gerakan.                                  |
|           | `knight-tour`      | Knight Tour      | Matematika      | Lintasan kuda catur mengunjungi petak-petak papan, garisnya membentuk pola lompatan L yang rapat. Pembeda dari Maze/Circuit: gerakannya lompatan kuda di atas papan catur samar.                         | Kerapatan, Ketebalan, Sebaran | Sedang — tur kuda yang valid perlu pencarian; versi parsial dari seed lebih realistis.                    |
|           | `fingerprint`      | Fingerprint      | Organik         | Sidik jari raksasa: garis-garis melengkung sepusat tak beraturan dengan inti dan delta khas. Pembeda dari Topography/Wood Grain: polanya satu sidik jari dengan struktur inti-delta, bukan kontur medan. | Kerapatan, Ketebalan, Fokus   | Tinggi — garis sidik jari yang meyakinkan butuh medan arah khusus, mudah terlihat seperti kontur biasa.   |

### Penutup menuju 150 (13 pola) — total sesudahnya **150**

Kelompok terakhir ini sengaja campur tema: identitas Indonesia yang belum terwakili
(rumah adat, candi, wayang), makhluk hidup sebagai subjek (koi, merak, ubur-ubur,
kawanan burung), dan struktur yang belum ada di katalog (heliks, peta transit,
anyaman knot, fraktal lingkaran singgung).

| Prioritas | ID                  | Nama              | Kategori        | Penjelasan                                                                                                                                                                                                                                                  | Parameter slider               | Kesulitan                                                                                                                              |
| --------- | ------------------- | ----------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| ★         | `rumah-gadang`      | Rumah Gadang      | Lanskap         | Siluet rumah gadang Minangkabau dengan atap gonjong melengkung runcing berderet, berlapis kabut. Pembeda dari Pagoda/Torii Gates: atapnya melengkung naik seperti tanduk kerbau, khas dan langsung terbaca.                                                 | Lapisan, Tinggi, Kelembutan    | Sedang — lengkung gonjong tiap tingkat harus konsisten agar tidak terbaca atap biasa.                                                  |
| ★         | `stupa-terraces`    | Stupa Terraces    | Lanskap         | Teras candi berundak dengan stupa lonceng berlubang belah ketupat berderet di tiap tingkat, seperti Borobudur dari samping. Pembeda dari Rice Terraces: undaknya batu berstupa, bukan bidang sawah berair.                                                  | Lapisan, Kerapatan, Kelembutan | Sedang — stupa kecil berderet mudah jadi ramai; siluet undaknya yang harus memimpin.                                                   |
| ★         | `wayang-kulit`      | Wayang Kulit      | Lanskap         | Siluet wayang kulit berukir dengan gunungan di tengah, diproyeksikan seperti bayangan di kelir berlatar gradasi hangat. Pembeda dari semua lanskap lain: subjeknya figur wayang berprofil dengan ukiran tembus cahaya.                                      | Ukuran, Sebaran, Kelembutan    | Tinggi — figur wayang yang meyakinkan dari path prosedural itu soal menggambar, bukan geometri; risiko terlihat seperti boneka kertas. |
| ★         | `koi-pond`          | Koi Pond          | Organik         | Ikan koi melingkar berenang dilihat dari atas, bercak warna di badannya, riak lingkaran tipis di permukaan kolam. Pembeda dari Ripple/Camouflage: subjeknya ikan berenang melingkar dengan bercak khas koi.                                                 | Kerapatan, Ukuran, Lengkung    | Sedang — badan koi melengkung + sirip harus terbaca ikan, bukan koma berwarna.                                                         |
|           | `peacock-feathers`  | Peacock Feathers  | Organik         | Bulu merak mengembang kipas, tiap bulu bermata cincin konsentris di ujung tangkai ramping. Pembeda dari Phyllotaxis/Circles: matanya di ujung tangkai yang mengipas dari satu pangkal.                                                                      | Kerapatan, Ukuran, Sebaran     | Sedang — mata bulu mudah jadi target panahan; tangkai dan bulu halus di antaranya yang menyelamatkan.                                  |
| ★         | `murmuration`       | Murmuration       | Langit & cuaca  | Kawanan burung jalak ribuan titik membentuk awan berpusar yang berubah bentuk di langit senja. Pembeda dari Starfield/Flow Field: titiknya membentuk satu massa berpusar dengan tepi hidup, bukan taburan merata.                                           | Kerapatan, Sebaran, Lengkung   | Sedang — massa titik harus terbaca kawanan, bukan noda; kepadatan tepi yang menentukan.                                                |
|           | `jellyfish`         | Jellyfish         | Organik         | Ubur-ubur tembus cahaya melayang dengan payung berdenyut dan tentakel menjuntai bergelombang. Pembeda dari Metaballs/Blobs: payungnya berstruktur dengan tentakel panjang, bukan gumpalan menyatu.                                                          | Kerapatan, Ukuran, Kelembutan  | Sedang — transparansi berlapis dan tentakel yang tidak kusut.                                                                          |
|           | `dna-helix`         | DNA Helix         | Matematika      | Heliks ganda DNA: dua pita berpilin dihubungi anak tangga pasangan basa berwarna. Pembeda dari Spirograph/Ribbons: pilinannya teratur dengan tangga penghubung, terbaca langsung sebagai DNA.                                                               | Kerapatan, Ketebalan, Sudut    | Rendah — dua sinus berlawanan fase + tangga; variasi seed dari fase dan kemiringan.                                                    |
| ★         | `subway-map`        | Subway Map        | Garis & aliran  | Peta transit kota: jalur-jalur warna bersudut 45° dengan stasiun titik dan stasiun transfer bercincin. Pembeda dari Street Map/Circuit: jalurnya sedikit, berwarna tegas, dan bertitik stasiun seperti peta metro.                                          | Lapisan, Kerapatan, Ketebalan  | Sedang — jalur harus terlihat dirancang, bukan garis acak; stasiun transfer jadi penanda utamanya.                                     |
|           | `greek-key`         | Greek Key         | Ubin & tekstil  | Pola meander Yunani: satu garis bersudut siku berputar-putar membentuk pita kunci yang berulang tanpa putus. Pembeda dari Maze/Chevron: pita kuncinya teratur berulang sebagai border/motif, bukan labirin.                                                 | Kerapatan, Ketebalan, Sebaran  | Rendah — geometri siku teratur; variasi dari jumlah lajur dan arah.                                                                    |
|           | `paisley`           | Paisley           | Ubin & tekstil  | Motif paisley: bentuk tetes air melengkung berujung bengkok bertabur miring dengan isi detail kecil. Pembeda dari Batik Parang/Terrazzo: unitnya tetes bengkok khas paisley, bukan S parang atau serpihan acak.                                             | Kerapatan, Ukuran, Sudut       | Sedang — siluet tetes bengkok dan isi detailnya harus tetap terbaca di ukuran kecil.                                                   |
|           | `braille`           | Braille           | Retro & digital | Sel-sel braille enam titik timbul berbaris membentuk teks tersembunyi dari seed, titik aktif menonjol dengan bayangan halus. Pembeda dari Dots/Morse Code: titiknya berkelompok sel 2×3 sebagai huruf braille sungguhan.                                    | Kerapatan, Ukuran, Sebaran     | Rendah — grid sel titik; kata dari seed jadi kejutan kecil seperti Morse Code.                                                         |
|           | `apollonian-gasket` | Apollonian Gasket | Matematika      | Fraktal lingkaran saling singgung: lingkaran besar berisi lingkaran-lingkaran kecil yang mengisi celah tanpa tumpang tindih, berulang makin kecil. Pembeda dari Circle Packing: lingkarannya saling menyinggung persis secara rekursif, bukan kemasan acak. | Lapisan, Ketebalan, Sebaran    | Sedang — rekursi singgung Descartes perlu batas kedalaman agar SVG tidak meledak.                                                      |

Di titik ini katalog mencapai **150 pola + 4 efek lapisan**. Sesudahnya risiko
variasi tipis mulai nyata, jadi gelombang berikutnya hanya layak setelah vonis
mutu di tonggak ini.

---

## Ringkasan dan urutan yang disarankan

Tonggak mengikuti urutan daftar di dokumen ini:

| Tahap                            | Isi                                      | Total pola sesudahnya |
| -------------------------------- | ---------------------------------------- | --------------------- |
| Sekarang                         | 97 pola + 4 efek lapisan                 | 97                    |
| Penggenap (3)                    | Batik Kawung, Moon Phases, Rice Terraces | **100**               |
| Alam + Arsitektur + Tekstil (20) | Bamboo Grove … Kilim                     | 120                   |
| Astronomi + Tipografi (10)       | Orbits … Calligraphy Strokes             | **130**               |
| Lain yang kuat (7)               | Tangram … Fingerprint                    | 137                   |
| Penutup (13)                     | Rumah Gadang … Apollonian Gasket         | **150**               |

Total usulan 53 pola; berhenti di 100, 130, atau 150 sama-sama utuh.

Rekomendasi urutan kerja:

1. **Genapkan 100 dulu** dengan 3 pola penggenap — ketiganya ★ dan mengisi celah nyata.
2. **Lazy loading per pola** sebelum gelombang besar, supaya bundle tidak membesar terus.
3. **Gelombang tekstil Indonesia + arsitektur** berikutnya — ini pembeda Falette
   dari generator wallpaper generik, dan nyambung dengan palet Batik yang sudah ada.
4. Pola berkesulitan Tinggi (Monstera, Coral Reef, Tangram, Fingerprint,
   Calligraphy Strokes, Wayang Kulit) dikerjakan satu-satu dengan vonis visual
   di antaranya, bukan diborong — pola-pola itulah yang paling berisiko terlihat asal.
5. Nilai ulang di tonggak **130** sebelum lanjut ke 150: kalau gelombang menuju
   130 karakternya terbukti berbeda-beda, 20 pola terakhir layak dibangun;
   kalau mulai terasa variasi tipis, berhenti di 130 bukan kegagalan.

Yang sengaja **tidak** diusulkan karena terlalu dekat dengan yang ada:
bukit pasir mulus (Hills), rasi bintang titik-garis (Plexus), aurora gradasi
(Mesh Gradient/Plasma), barcode (Stripes), piringan hitam (Circles),
seigaiha (Scales), shibori cincin (Circles/Tie-Dye), sarang laba-laba
(String Art/HUD Radar).
