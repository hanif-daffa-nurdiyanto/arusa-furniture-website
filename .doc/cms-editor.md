# AR-11 — Editor CMS dan media

Workspace tersedia di `/admin` setelah login. Runtime Node harus ^22.12 atau >=24, mengikuti irisan dukungan dependency yang dipin. HOME publik sudah membaca release CMS melalui AR-13. Sebelum publikasi pertama, pengunjung melihat landing bawaan Arusa dari konten publik repository. API publik tersedia pada AR-12. Tidak ada konten yang otomatis dipublikasikan oleh import awal.

## Pemakaian editor

1. Buka `/admin` untuk ringkasan. Navigasi admin terpisah per tugas: `/admin/home` (Halaman utama), `/admin/products` (Product), `/admin/stories` (Story), `/admin/lookbooks`, `/admin/media`, `/admin/site` (Pengaturan website), dan `/admin/publish`. Pada layar kecil, menu dapat digeser horizontal.
2. Pada Product/Story/Lookbook, cari atau filter status pemeriksaan draft, lalu klik kartu untuk membuka editor. Tombol **Tambah** membuat konten sesuai jenis halaman; tidak perlu memilih jenis dari daftar campuran.
3. Edit field teks, harga, gambar, alt, crop, CTA atau relasi melalui form. Field gambar/video menyediakan upload langsung dan **Pilih dari pustaka** berupa galeri thumbnail dengan pencarian; bukan dropdown nama file. Upload otomatis memilih file baru, menambahkan ke pustaka sesi ini dan mempertahankan edit teks yang belum disimpan. Simpan draft untuk menyimpan pemakaiannya.
4. Pada Halaman utama, pilih tab Hero, Tentang Arusa, Product pilihan, Sorotan product, Inspirasi ruang, Lookbook, Detail desain, Story, atau Newsletter. Tab Urutan & tampilan mengatur urutan/visibilitas; Hero tetap menjadi pembuka. Tombol Simpan semua tab menyimpan seluruh perubahan sebagai satu draft.
5. Pilih revisi tersimpan untuk relasi produk/story/lookbook. Relasi memin revisi tersebut; perubahan child tidak mengubah parent secara diam-diam. Pilihan menandai revisi lama atau konten yang belum direview.
6. Perubahan isi membatalkan checkbox review lokal. Setelah memeriksa copy, gambar dan harga, tandai review lalu **Simpan draft**.
7. Save memakai expectedVersion dan row lock. Versi stale memberi 409; form yang belum berhasil disimpan tetap berada di editor.
8. Buat Product/Story/Lookbook baru dengan slug kebab-case, lengkapi field lalu simpan. Site/Home merupakan singleton yang sudah tersedia dari import.

Kartu menunjukkan **Perlu diperiksa / Sudah diperiksa** untuk draft, bukan status published. Editor menampilkan detail konten dan gambar secara terpisah, panel pemeriksaan, serta tombol simpan yang tetap terlihat saat scroll. Perpindahan melalui menu, kembali ke daftar, keluar akun, dan reload/tab close meminta konfirmasi bila masih ada perubahan belum tersimpan. Navigasi back/forward browser belum memiliki guard khusus; simpan draft sebelum memakainya.

Arah visual mengadaptasi palet lokal `ref/` Intrio: paper #f0ebe5, dark #34241c, accent #805231, kartu bergambar serta pemisahan koleksi seperti Project/Blog. Folder referensi yang tersedia berisi website publik, bukan dashboard; struktur admin merupakan adaptasi untuk kebutuhan CMS. Font Arusa tetap menggunakan fallback yang sudah disepakati.

Archive memerlukan konfirmasi. Dokumen yang masih dirujuk draft aktif atau situs published ditolak; Site/Home tidak dapat diarsipkan. Penghapusan fisik tidak disediakan pada MVP.

## Editor landing page

`/admin/home` memakai tab per bagian, bukan form JSON bertingkat. Satu panel aktif menampilkan teks/tombol di satu kolom dan media/pilihan konten di kolom lainnya pada desktop. Field ID, type, data dan schemaVersion tidak ditampilkan atau diubah. Perpindahan tab hanya mengganti panel; seluruh perubahan tetap berada pada draft editor yang sama.

- Judul diedit sebagai satu teks. Kata miring yang masih cocok dipertahankan; pengaturan segmen huruf miring tersedia sebagai opsi tambahan.
- Tombol memakai label dan pilihan tujuan berdasarkan nama bagian, HTTPS, atau cerita brand. Tujuan yang tersembunyi diberi petunjuk sebelum publish.
- Product/Story/Lookbook dipilih berdasarkan nama, dengan thumbnail untuk versi current. Jika yang dipilih revisi lama, thumbnail current tidak dipakai seolah-olah menggambarkan revisi lama; pengguna melihat peringatan dan memilih pembaruan secara eksplisit. Pilihan tetap memin revisi tersimpan.
- Gambar tetap memakai upload langsung/galeri. Varian ponsel dilipat dan dapat disamakan dengan desktop. Slot collage/detail menampilkan posisi dalam bahasa sederhana dan thumbnail ringkas.
- Tab Urutan & tampilan memiliki kontrol naik/turun dan tampil/sembunyikan. Hero tidak dapat disembunyikan/dilewati; referensi menu/tombol ke bagian tersembunyi tetap harus diperbaiki sebelum publish.

**Simpan semua tab** menyimpan satu draft HOME melalui version CAS yang sudah ada; tidak autosave atau publish. Pemeriksaan konten berlaku untuk seluruh landing. Newsletter tetap demo sesuai kontrak v1. Interaksi tab keyboard memakai Left/Right/Home/End dan satu panel terkait; review browser masih pending.

## Pengaturan website

`/admin/site` memakai editor khusus dengan lima bagian: **Umum**, **Logo**, **Menu atas**, **Footer**, dan **SEO**. Bagian Umum hanya berisi nama brand dan informasi bahasa Inggris yang belum dapat diubah. Logo atas/bawah dipisahkan; logo ponsel dilipat dan dapat disamakan dengan desktop secara eksplisit.

Menu atas dan tautan footer tampil sebagai ringkasan yang dapat dibuka untuk diedit. Pilih tujuan berdasarkan nama section aktif HOME, website eksternal HTTPS, atau cerita brand. Tujuan lama yang hilang/disembunyikan diberi peringatan dan tidak diubah otomatis. Footer dapat dikelompokkan dan diurutkan; menghapus kelompok berisi tautan meminta konfirmasi.

Bagian SEO memiliki judul, deskripsi, dan contoh tampilan metadata. Semua bagian mengedit satu draft SITE yang sama; berpindah bagian tidak membuang perubahan. **Simpan draft** menyimpan seluruh pengaturan, sedangkan penerbitan tetap melalui Preview & publish. Metadata halaman utama mengikuti release CMS yang sama dengan isi halaman.

## Import awal

```sh
bun run cms:seed
```

Sudah dijalankan: **39 media dan 21 dokumen**, seluruhnya draft dengan copyReviewed=false. Import kedua memverifikasi sumber media dan mempertahankan 21 dokumen yang sudah ada, tanpa membuat duplikat atau menimpa edit admin. Perubahan file sumber dengan key sama menjadi konflik; dokumen seed yang diarsipkan/tidak lengkap memerlukan penanganan eksplisit.

Dokumen: 14 product identities, empat stories, satu lookbook, satu site settings dan satu HOME. Product tidak digabung berdasarkan label/foto yang sama. Semua label/harga fixture dan copy editorial sementara tetap memerlukan review sebelum publish. Seed memakai default crop/layout fixture; transform Figma tetap menjadi referensi di manifest untuk review dan penyetelan usage.

Import memakai admin utama aktif, memvalidasi file sumber dan menyimpan salinan media ke storage CMS. File sumber desain di public/arusa tetap merupakan aset publik yang sudah ada. Media upload baru disimpan di storage private dan tidak memperoleh path di public.

## Media

- Upload diteruskan melalui server setelah session, membership dan Origin diperiksa. Tidak ada upload intent/presigned URL browser pada implementasi MVP ini: bytes diverifikasi dahulu, baru ditulis ke key final acak yang tidak dapat ditimpa.
- Format: JPEG, PNG, WebP, AVIF, MP4. Header/file extension client tidak dipercaya. Signature dicek memakai [file-type](https://github.com/sindresorhus/file-type), raster metadata dan decoding menggunakan [sharp](https://sharp.pixelplumbing.com/api-input/).
- Image maksimal 20 MiB/24 MP, single image. MP4 maksimal 50 MiB/60 detik dengan video track/dimensi/durasi valid. [MP4Box](https://github.com/gpac/mp4box.js) dijalankan dalam child process dengan timeout, batas heap dan environment tanpa secret aplikasi.
- SVG upload tidak diaktifkan. Enam SVG asli repository hanya masuk lewat trusted seed; file asli dipertahankan.
- Alt/decorative dan crop diatur pada setiap penggunaan, bukan pada file global. Decorative mengosongkan alt; image informatif memerlukan alt. Video dapat memilih poster image opsional.
- Status UPLOADING/READY/FAILED dan audit dicatat. File gagal tidak menjadi media publik. File orphan dari kegagalan storage/DB dipertahankan untuk cleanup terencana; tidak ada purge otomatis.
- Archive media ditolak bila masih dipakai revisi yang disimpan. Karena revisi immutable dipertahankan, mengganti usage saat ini tidak otomatis menghapus usage historis.

### Storage

Konfigurasi aktif pada `.env.local` memakai `CMS_STORAGE_DRIVER="S3"` dan key `S3_*` milik pengguna. Upload baru disimpan ke object storage. `.env.local` tetap diabaikan Git dan mode 0600; tidak ada key yang ditampilkan ke client/log.

```dotenv
CMS_STORAGE_DRIVER="S3"
S3_REGION="..."
S3_BUCKET="..."
S3_ENDPOINT="https://..."
S3_ACCESS_KEY_ID="..."
S3_SECRET_ACCESS_KEY="..."
# Opsional: S3_SESSION_TOKEN, S3_FORCE_PATH_STYLE
```

`S3_*` diprioritaskan; nama lama CMS_S3_REGION/BUCKET/ENDPOINT/FORCE_PATH_STYLE tetap kompatibel. Jika pasangan S3 key tidak diberikan, SDK menggunakan AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY/AWS_SESSION_TOKEN atau runtime role. Pasangan S3 key setengah lengkap ditolak. Endpoint kosong memakai AWS; custom endpoint default force-path-style=true. HTTP hanya boleh untuk endpoint localhost non-production. Jangan memakai NEXT_PUBLIC untuk credential.

Untuk development tanpa bucket tetap dapat memilih `CMS_STORAGE_DRIVER="LOCAL"` dan `CMS_STORAGE_DIR=".data/cms"`. Production menolak LOCAL untuk upload baru. **Media LOCAL lama mempertahankan ID dan key aslinya**: disk lokal dipakai bila tersedia, atau salinan S3 dipakai bila file tidak ada dan mode S3 aktif. Penggantian env driver sendiri tidak memigrasikan aset lama. Gunakan `bun run media:migrate:s3`: copy terverifikasi dengan storageKey yang sama, lalu reader mencoba S3 bila file LOCAL tidak ada. Ini mempertahankan ID/revisi/release tanpa update driver READY; file lokal tetap menjadi cadangan. Panduan [media-migration.md](media-migration.md) mencatat verifikasi dan kewajiban redeploy.

Uji S3 nyata lulus Put/Head/Get, SHA-256 roundtrip, pengaman key yang sudah ada dan penghapusan probe sementara. Endpoint terkonfigurasi tidak menolak percobaan conditional overwrite melalui SDK; adapter menambahkan Head check sebelum Put dan tetap mengirim If-None-Match. UUID media terlebih dahulu dicadangkan oleh row database, sehingga writer aplikasi tidak berbagi key. Head check sendiri tidak dianggap conditional-write atomik untuk writer eksternal. Bucket/IAM/lifecycle deployment tetap tanggung jawab konfigurasi produksi; pengujian tidak mengubah policy bucket.

Panduan lebih lanjut: [object-storage.md](object-storage.md).

Worker video disertakan lewat outputFileTracingIncludes untuk route upload. Deployment standalone tetap perlu verifikasi packaging/storage/secret pada AR-14. Tidak membuat bucket/akun cloud dalam task ini.

`GET /api/media/:id` melayani media private hanya kepada admin. Media dari section aktif di release current dapat dilayani publik. Range bytes didukung; akses draft menggunakan no-store. Snapshot menyimpan publicMediaIds internal, terpisah dari manifest referensi, sehingga referensi section tersembunyi tidak otomatis membuat medianya publik. File yang pernah publik tetap dapat berada pada cache client; ini bukan mekanisme penghapusan file dari internet.

## Preview dan publish

Buka menu **Preview & publish**. Kontrol publikasi tidak bercampur dengan form Product/Story atau pustaka media. Klik **Buat preview**, periksa hasilnya, lalu **Publish versi ini**. Riwayat versi tersedia di bagian yang sama. Tidak ada publikasi otomatis saat menyimpan draft.


**Buat preview** menyusun konten dari root SITE/HOME yang dipilih dan seluruh revisi yang dipin. Preview adalah tampilan **konten, media, CTA dan urutan**, bukan klaim kecocokan layout final website. Review layout tetap AR-08; komponen website sudah menerima DTO melalui adapter AR-13.

Preview dapat menampilkan copy yang belum direview, namun publish menolak revisi seperti itu. Konfigurasi navigasi/CTA yang menunjuk section tersembunyi atau tidak ada juga ditolak. Dokumen yang sama tidak boleh muncul dengan dua versi berbeda dalam satu graph.

Publish memerlukan preview dan konfirmasi UI. Server memvalidasi kembali graph, kecocokan JSON dengan relasi tersimpan, jenis target, status file/arsip, review, dan expectedSiteVersion. Dalam satu transaksi: buat release, attach manifest, seal, ubah pointer dan audit. Manifest mempertahankan seluruh relasi revisi untuk integritas, sementara snapshot publik hanya memuat konten reachable dari section enabled.

Draft dari blok disabled tetap memiliki referensi tersimpan: revisi yang dipin di sana juga harus valid/reviewed untuk membentuk release, walaupun kontennya tidak ikut snapshot publik. Jika ingin melepaskan dependensi, edit pilihan referensinya terlebih dahulu.

Snapshot adalah resolved content v1 yang dipakai preview/publish. Media video memakai durationMs di snapshot internal; serializer API publik v1 pada AR-12 memetakan durationMs menjadi durationSeconds sesuai kontrak final. Draft pointer, storage key, actor dan graph internal tidak masuk snapshot konten. Public API konten tersedia; lihat [public-content-api.md](public-content-api.md).

Restore version memvalidasi release lama serta file/referensi aktif, mengganti pointer dengan pemeriksaan versi dan audit. Draft tidak ditimpa. Tidak ada release nyata yang dibuat selama implementasi ini: publish sukses hanya diuji dalam transaksi yang di-rollback, dan fixture nyata masih belum direview.

## Endpoint admin

Semua response CMS no-store. Query memerlukan session/membership; mutation juga memerlukan Origin sesuai BETTER_AUTH_URL. Actor tidak diambil dari body.

| Endpoint | Operasi |
| --- | --- |
| GET /api/admin/cms | Workspace, dokumen/draft, media, pointer dan riwayat release |
| POST /api/admin/cms/documents | Create document |
| PUT /api/admin/cms/documents/:id | Save draft + review flag dengan expectedVersion |
| DELETE /api/admin/cms/documents/:id | Archive, bukan hard delete |
| POST /api/admin/cms/media | Raw file upload terbatas ukuran; x-file-name hanya label |
| DELETE /api/admin/cms/media/:id | Archive unused media |
| POST /api/admin/cms/preview | Resolve draft selection |
| POST /api/admin/cms/publish | Publish reviewed selection atomik |
| POST /api/admin/cms/rollback | Restore retained release |

Workspace dibatasi 300 dokumen, 500 media READY dan 20 release terbaru pada MVP. Pagination library berskala besar menjadi perluasan berikutnya, bukan mengklaim seluruh koleksi selalu ditampilkan tanpa batas.

## Validasi

```sh
bun run test:cms:foundation
bun run test:cms:editor
bun run test:cms:http
```

Ketiga script dibatasi ke development lokal. Uji service menggunakan transaksi rollback; HTTP menguji guard, media private/range, input upload invalid, save invalid/stale, archive in-use, preview fixture nyata dan penolakan publish unreviewed. Tidak mengedit konten pengguna atau memublikasikan fixture saat uji HTTP. Sesi HTTP milik script di-logout setelah selesai.

TypeScript/scoped lint lulus. Tidak menjalankan full build atau merestart server pengguna. Browser otomatisasi tidak tersedia (inventory kosong), sehingga interaksi form, confirmation, fokus dan tampilan responsif tetap memerlukan review manual di /admin. S3 bucket terkonfigurasi sudah diuji roundtrip; deployment production dan interaksi picker browser masih perlu review.
