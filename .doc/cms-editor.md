# AR-11 — Editor CMS dan media

Workspace tersedia di `/admin` setelah login. Runtime Node harus ^22.12 atau >=24, mengikuti irisan dukungan dependency yang dipin. HOME publik sudah membaca release CMS melalui AR-13. Sebelum publikasi pertama, pengunjung melihat coming soon. API publik tersedia pada AR-12. Tidak ada konten yang otomatis dipublikasikan oleh import awal.

## Pemakaian editor

1. Buka `/admin` untuk ringkasan. Navigasi admin terpisah per tugas: `/admin/home` (Halaman utama), `/admin/products` (Product), `/admin/stories` (Story), `/admin/lookbooks`, `/admin/media`, `/admin/site` (Pengaturan website), dan `/admin/publish`. Pada layar kecil, menu dapat digeser horizontal.
2. Pada Product/Story/Lookbook, cari atau filter status pemeriksaan draft, lalu klik kartu untuk membuka editor. Tombol **Tambah** membuat konten sesuai jenis halaman; tidak perlu memilih jenis dari daftar campuran.
3. Edit field teks, harga, gambar, alt, crop, CTA atau relasi melalui form; editor tidak memerlukan raw JSON.
4. Pada HOME, buka section yang ingin diubah. Tombol naik/turun mengubah urutan, checkbox mengubah visibilitas. Jenis section tetap mengikuti sembilan blok desain.
5. Pilih revisi tersimpan untuk relasi produk/story/lookbook. Relasi memin revisi tersebut; perubahan child tidak mengubah parent secara diam-diam. Pilihan menandai revisi lama atau konten yang belum direview.
6. Perubahan isi membatalkan checkbox review lokal. Setelah memeriksa copy, gambar dan harga, tandai review lalu **Simpan draft**.
7. Save memakai expectedVersion dan row lock. Versi stale memberi 409; form yang belum berhasil disimpan tetap berada di editor.
8. Buat Product/Story/Lookbook baru dengan slug kebab-case, lengkapi field lalu simpan. Site/Home merupakan singleton yang sudah tersedia dari import.

Kartu menunjukkan **Perlu diperiksa / Sudah diperiksa** untuk draft, bukan status published. Editor menampilkan detail konten dan gambar secara terpisah, panel pemeriksaan, serta tombol simpan yang tetap terlihat saat scroll. Perpindahan melalui menu, kembali ke daftar, keluar akun, dan reload/tab close meminta konfirmasi bila masih ada perubahan belum tersimpan. Navigasi back/forward browser belum memiliki guard khusus; simpan draft sebelum memakainya.

Arah visual mengadaptasi palet lokal `ref/` Intrio: paper #f0ebe5, dark #34241c, accent #805231, kartu bergambar serta pemisahan koleksi seperti Project/Blog. Folder referensi yang tersedia berisi website publik, bukan dashboard; struktur admin merupakan adaptasi untuk kebutuhan CMS. Font Arusa tetap menggunakan fallback yang sudah disepakati.

Archive memerlukan konfirmasi. Dokumen yang masih dirujuk draft aktif atau situs published ditolak; Site/Home tidak dapat diarsipkan. Penghapusan fisik tidak disediakan pada MVP.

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

Development default:

```dotenv
CMS_STORAGE_DRIVER="LOCAL"
CMS_STORAGE_DIR=".data/cms"
```

Folder `.data` diabaikan Git. Production menolak LOCAL dan menggunakan S3-compatible adapter:

```dotenv
CMS_STORAGE_DRIVER="S3"
CMS_S3_REGION="..."
CMS_S3_BUCKET="..."
CMS_S3_ENDPOINT="..."
CMS_S3_FORCE_PATH_STYLE="false"
```

Credential mengikuti AWS SDK credential chain (environment AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY/AWS_SESSION_TOKEN atau runtime role); jangan memakai NEXT_PUBLIC. Endpoint dapat dikosongkan untuk AWS S3. Bucket harus private. Provider, IAM/bucket configuration dan pengujian S3 nyata tetap dilakukan pada environment deployment; sesi ini hanya menguji storage lokal. Record media LOCAL yang sudah READY bersifat immutable: pemindahan ke S3 memerlukan media identity baru dan pembaruan usage, bukan mengganti driver pada record lama. Import idempotent tidak melakukan migrasi storage otomatis.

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

TypeScript/scoped lint lulus. Tidak menjalankan full build atau merestart server pengguna. Browser otomatisasi tidak tersedia (inventory kosong), sehingga interaksi form, confirmation, fokus dan tampilan responsif tetap memerlukan review manual di /admin. S3 dan deployment production belum diuji langsung.
