# AR-13 — Website memakai release CMS

`/` sekarang membaca `Site.publishedReleaseId` melalui server reader AR-12 secara langsung. Tidak melakukan HTTP ke aplikasi sendiri, membaca draft, atau memakai fixture sebagai fallback. **Belum ada release nyata:** website saat ini menampilkan halaman coming soon. Import seed tetap draft dan belum otomatis ditandai reviewed/dipublikasikan.

## Alur konten

1. Edit dan simpan Product/Story/Lookbook; periksa copy, harga dan asetnya.
2. Pilih revisi terbaru pada dokumen induk (Halaman utama/Lookbook), lalu simpan dan periksa induk tersebut.
3. Periksa Pengaturan website termasuk tujuan menu dan footer. Section yang dituju harus aktif.
4. Buka Preview & publish, buat preview versi tersimpan, lalu publish bila sudah siap.
5. Muat ulang `/`: isi halaman, logo/menu/footer serta metadata berasal dari release terpilih. Restore memilih snapshot terdahulu; draft tidak ikut menimpa website.

Belum menjalankan langkah publish nyata hanya untuk mengisi website. Review copy/visual oleh developer tetap dibutuhkan; jangan menandai seluruh fixture reviewed secara otomatis. Alur admin → publish → HTTP halaman berisi release nyata tetap verifikasi AR-14.

## Implementasi

- `modules/home/server/home-content.ts` memakai connection dan React cache per request. Metadata dan halaman berbagi satu hasil reader sehingga tidak membaca dua release bila publish terjadi saat render. Tidak ada cache DTO lintas request atau cache tag yang perlu dihapus agar data benar.
- `app/page.tsx` tetap tipis, dengan Suspense/loading dan metadata yang dikomposisikan modul home. Perubahan publish/restore terlihat pada request server baru atau reload penuh; tab yang sudah terbuka tidak diperbarui realtime dan client router history dapat mempertahankan hasil sebelumnya.
- Komponen presentasi menerima DTO terstruktur; sumber fixture lama hanya dipakai script seed. `intro-layout.ts` menyimpan posisi collage sebagai geometri desain tanpa teks/URL gambar.
- Kesembilan tipe section dirender mengikuti urutan release. Section disabled sudah dikeluarkan compiler/serializer. Product/Story/Lookbook dipilih berdasarkan ID dalam snapshot yang sama, bukan query draft terpisah.
- Product adapter mempertahankan label harga display dan memformat money sesuai currency minor units (termasuk JPY tanpa pecahan). Product highlight membuka detail product yang dirujuk, bukan anchor fixture lama. Story dialog menampilkan seluruh array body, bukan mengulang excerpt.
- CTA mendukung section, HTTPS external dan dialog cerita brand pada header, footer dan section. ID kontrol internal memakai namespace dengan tanda titik dua, terpisah dari slug anchor CMS; kartu yang muncul di beberapa section memiliki ID per lokasi.

## Media, layout dan batasan

`ContentImage` mendukung src/alt/decorative, desktop/mobile dan normalized crop. Tanpa crop memakai Next Image fill; URL `/api/media` sengaja unoptimized supaya permintaan browser memakai akses media release current dan tidak tersimpan sebagai salinan optimizer yang sulit dicabut. Crop memakai viewport SVG atas raster asli agar persegi crop yang dipilih tidak terdistorsi saat masuk container; alt informatif/dekoratif tetap diterapkan.

Tidak ada image derivatives/resize server pada tahap ini; browser menerima file asli. Art direction memakai gambar terpisah menurut breakpoint, tetapi varian tersembunyi dapat ikut diunduh browser. Optimasi bandwidth, thumbnail/derivative dan cache media masuk review deployment AR-14. Media tetap dapat menjadi tidak tersedia bila release berganti antara pembacaan JSON dan pengambilan file; reload mengambil release terkini.

Grid, breakpoint dan geometri slicing dipertahankan. Heading mengikuti teks/segmen emphasis CMS dan wrapping container, tanpa hardcoded line breaks yang mengabaikan edit. Posisi crop fixture yang dahulu dipaksa CSS kini mengikuti crop CMS. Karena perubahan teks/crop dapat memengaruhi hasil visual, pemeriksaan desktop/mobile 375px/1440px dan font Arusa yang ditunda tetap terbuka pada AR-08. Tidak mengklaim pixel match atau mengubah font dalam task ini.

Hero memakai URL video/poster release, kontrol play/pause dan prefers-reduced-motion. Menu serta dialog memakai elemen native; interaksi keyboard/fokus dan kondisi autoplay perlu verifikasi browser. Newsletter v1 tetap **demo** sesuai schema: teks/gambar/label berasal dari CMS, email tidak dikirim/disimpan, status tidak mengklaim subscription berhasil. Backend subscriber bukan bagian dari kontrak v1.

## Keadaan loading dan gagal

- Suspense menampilkan loading collection.
- Pointer kosong menampilkan coming soon dan metadata noindex.
- Database/schema tidak tersedia menampilkan pesan sementara dan tombol retry reload; tidak memperlihatkan error internal atau fallback ke draft.
- Halaman keadaan kosong/error adalah UI normal dengan HTTP 200 dari streaming Next, disertai noindex. API konten tetap mengembalikan 503 sesuai kontrak AR-12. Status HTTP halaman 503 khusus belum ditambahkan.
- Lookbook tanpa product memiliki pesan kosong. Story list tambahan atau footer/menu kosong dapat ditampilkan tanpa mengambil fixture pengganti.

## Validasi

```sh
bun run test:home:content
```

Script read-only lokal mengompilasi draft hanya untuk memperoleh fixture uji lengkap, memproyeksikannya ke DTO publik dan meneruskannya ke renderer SSR terpisah tanpa env credential. Jalur website tidak pernah memanggil compiler draft ini. Pemeriksaan meliputi sembilan section, perubahan urutan/visibilitas, body Story/escaping, tidak ada URL fixture, ID DOM unik, urutan product, format minor units dan viewport crop/alt dekoratif.

TypeScript dan scoped ESLint lulus. HTTP `/` memverifikasi coming soon, judul metadata sesuai, noindex dan tidak ada fallback hero fixture. Reader release/draft isolation sudah diuji dalam transaksi rollback AR-12. Tidak membuat release nyata atau menjalankan full build. Browser inventory kosong sehingga review visual dan interaksi aktual masih dilakukan developer.
