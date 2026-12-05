# Object storage dan pemilih media

Upload CMS baru menggunakan S3-compatible object storage dari key `S3_*` yang disediakan pada `.env.local`; `CMS_STORAGE_DRIVER` diubah ke S3. Secret hanya dipakai server. Media tetap ditampilkan melalui `/api/media/:id` dengan otorisasi admin/release current, bukan URL bucket atau credential browser.

## Konfigurasi

- Wajib: S3_REGION, S3_BUCKET; endpoint khusus memakai S3_ENDPOINT.
- Credential eksplisit: S3_ACCESS_KEY_ID dan S3_SECRET_ACCESS_KEY, opsional S3_SESSION_TOKEN. Keduanya harus diberikan bersama. Tanpa pasangan tersebut, AWS SDK credential chain/role tetap tersedia.
- Opsional: S3_FORCE_PATH_STYLE=true/false. Default true bila custom endpoint ada, false bila AWS tanpa endpoint. Nama CMS_S3_* sebelumnya tetap kompatibel, dengan S3_* sebagai prioritas.
- Endpoint HTTPS tanpa credential/query/fragment; development localhost boleh HTTP. Driver/konfigurasi salah menghasilkan error generik, tidak memuat nilai env.
- Server sudah melaporkan driver S3 melalui workspace admin; Media menampilkan tujuan upload. Tidak perlu konfigurasi CORS bucket untuk form saat ini karena file di-proxy melalui server.

Konfigurasi SDK mengikuti [S3Client v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/). Custom endpoint memakai checksum WHEN_REQUIRED untuk kompatibilitas, sedangkan AWS tanpa custom endpoint mempertahankan default SDK; lihat [panduan checksum](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/s3-checksums.html). Ukuran dan SHA-256 media tetap diperiksa oleh backend CMS.

## Alur editor

Setiap field gambar/video (Product, Story, HOME, logo, poster, Lookbook) kini menampilkan preview dan dua pilihan:

1. **Upload gambar/video:** memilih file dari perangkat, memverifikasi lewat backend, menyimpan ke object storage, lalu otomatis memilih media tersebut untuk field aktif.
2. **Pilih dari pustaka:** membuka dialog galeri thumbnail dengan pencarian nama, dimensi dan penanda pilihan. Klik thumbnail untuk memilih; tombol Upload baru juga tersedia di dalam dialog.

File input di dalam dialog dipisahkan dari input inline agar tetap dapat diaktifkan saat native modal membuat area luar inert. Galeri memfilter jenis media; field gambar tidak menerima MP4 dan field video tidak menerima image. `x-media-kind` diperiksa server setelah inspeksi file dan sebelum membuat media row/object. SVG upload tetap tidak diaktifkan; SVG trusted dari seed tetap bisa dipilih.

Upload memperbarui media sesi tanpa reload seluruh workspace, sehingga teks, versi edit dan state review tidak ditimpa. Memilih media menandai draft berubah dan membatalkan review. Crop lama direset hanya bila ID media berganti; alt/decorative tetap milik usage dan perlu diperiksa. Pilihan media tidak otomatis menyimpan atau memublikasikan konten: tekan Simpan draft setelah selesai.

Operasi upload mengunci operasi workspace lain sementara request berjalan, menampilkan progress/error, dan mempertahankan gambar sebelumnya jika upload gagal. Batas image 20 MiB/24 MP dan video MP4 50 MiB/60 detik tetap berlaku.

## Media lama

Upload baru menggunakan object storage. Migrasi untuk media LOCAL lama kini tersedia melalui `media:migrate:s3` dan reader kompatibel S3. Media lama yang sudah READY dengan driver LOCAL tetap berada pada `.data/cms`, dan tetap dapat dipilih di galeri. ID/revisi/release tidak diubah atau dipublikasikan ulang. Tidak ada file lokal yang dihapus atau migrasi data massal otomatis.

Untuk deployment tanpa disk lokal, jalankan migrasi dari komputer yang memiliki file: sumber disalin ke S3 dengan key yang sama dan diverifikasi SHA-256. Reader mencoba S3 hanya saat file LOCAL hilang dan driver upload S3 aktif. Identity/revisi/release tetap sama dan tidak perlu mengubah driver READY. Panduan lengkap dan langkah redeploy: [media-migration.md](media-migration.md).

## Validasi dan batasan

```sh
bun run storage:check
```

Command ini membuat satu object PNG probe dengan UUID acak, memeriksa Head/Get/SHA-256 dan penolakan key yang sudah ada, lalu menghapus **hanya probe yang dibuat run ini**. Tidak mengubah media/document CMS. Bukan pengujian tanpa write: menjalankannya membutuhkan izin Put/Get/Head/Delete pada bucket terkonfigurasi.

Pengujian nyata sudah lulus, probe dibersihkan. Pada endpoint saat ini conditional Put melalui SDK tidak menolak key existing; adapter melakukan Head check sebelum Put dan tetap mengirim If-None-Match. Writer CMS mencadangkan UUID pada database sebelum upload, sehingga aplikasi tidak menulis key sama dua kali. Untuk penulisan dari luar aplikasi, Head check bukan jaminan atomic compare-and-set; jangan berbagi namespace media dengan writer lain yang menimpa object.

Uji HTTP admin/private/range/Origin dan mismatch jenis file lulus; mismatch tidak membuat media row. TypeScript/scoped lint lulus. Validasi bucket ini tidak mengubah IAM/policy atau menguji lifecycle/backup/deployment. Interaksi picker, fokus dialog dan tampilan thumbnail masih memerlukan review browser developer. Tidak menjalankan full build atau merestart server pengguna.
