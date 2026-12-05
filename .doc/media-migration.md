# Migrasi media lokal lama ke S3

Status 2026-12-05: **39 dari 39 media berhasil disalin dan diverifikasi** ke bucket terkonfigurasi. Report lengkap di `.data/cms/s3-migration-report.json`; seluruh file lokal tetap utuh. Media yang dilaporkan bermasalah juga lulus simulasi pembacaan tanpa disk lokal. Proses dijalankan dari DATABASE_URL workspace lokal, bukan perubahan langsung database/container production.

Migrasi menyalin byte media READY yang masih bertanda LOCAL ke bucket S3 terkonfigurasi dengan **storageKey yang sama**. Setiap sumber dan hasil unduhan diperiksa terhadap bytes/SHA-256 pada database. Tidak mengubah ID, driver/metadata READY, revisi, snapshot release, status review atau publikasi. Salinan lokal dipertahankan.

## Jalur baca setelah migrasi

`readMediaBytes` dan `mediaExists` tetap melayani file LOCAL bila disk tersebut ada. Jika file lokal tidak ditemukan (`ENOENT`) dan `CMS_STORAGE_DRIVER=S3`, keduanya mencoba object S3 dengan key yang sama. Error izin disk, byte size salah atau konfigurasi driver lain tidak dianggap file hilang dan tidak disamarkan oleh fallback.

Pola ini mempertahankan identity media immutable yang sudah dirujuk draft/release, sekaligus mendukung container deployment yang tidak memiliki `.data/cms` dari komputer developer. Nilai LOCAL pada record lama menunjukkan asal media dan tetap kompatibel; upload baru tetap membuat record berdriver S3.

Otorisasi `/api/media/:id` tetap dilakukan sebelum pembacaan: admin atau media yang termasuk release current. Tidak membuka bucket, menyediakan URL credential, mengganti object dengan konten berbeda, atau membuat seluruh media menjadi publik.

## Menjalankan dari komputer yang memiliki file lokal

```sh
bun run media:migrate:s3
```

Gunakan DATABASE_URL yang menginventaris media sumber dan konfigurasi S3 tujuan yang sama dengan deployment. Command memeriksa semua sumber lokal dahulu, lalu:

1. Mencari object pada key tujuan.
2. Memverifikasi dan memakai ulang object existing bila byte/checksum cocok.
3. Mengupload object yang belum ada, lalu mengunduhnya kembali untuk memverifikasi checksum.
4. Menolak object existing dengan konten berbeda; tidak menimpa atau menghapusnya.
5. Memperbarui `.data/cms/s3-migration-report.json` secara atomik (mode 0600, Git-ignored).

Command dapat dijalankan ulang setelah gangguan. Object yang sudah verified akan dipakai ulang berdasarkan pemeriksaan aktual S3, bukan hanya status report. Kegagalan meninggalkan hasil yang sudah diverifikasi untuk resume; tidak mengubah pointer database dan tidak menghapus file lokal. Tidak membuat dokumen/media identities baru.

## Memverifikasi dari environment deployment

```sh
bun run media:verify:s3
```

Mode verifikasi tidak memerlukan disk sumber, tidak mengupload dan tidak mengubah database. Ia membaca semua record LOCAL READY pada DATABASE_URL environment tersebut dan memeriksa object S3 terhadap bytes/checksum. Report disimpan sebagai `.data/cms/s3-verification-report.json`; environment perlu direktori `.data/cms` yang writable untuk report.

## Setelah copy selesai

Redeploy commit yang menyertakan reader kompatibel di atas ke Coolify. Pastikan environment runtime berisi `CMS_STORAGE_DRIVER=S3` serta region/bucket/endpoint/credential yang sama dengan tujuan migrasi. Perubahan kode workspace lokal tidak otomatis mengubah container yang sedang berjalan.

Database production tidak diubah oleh proses copy dari database lokal; key dan ID harus sama dengan record production. Mode verify pada production memastikan mapping tersebut. Jika record production berasal dari seed yang berbeda, inventaris media sumber production harus dimigrasikan dengan ID/key production yang sesuai, bukan mengubah URL atau menganggap nama file identik berarti identity sama.

Tidak perlu publish ulang jika release yang terbit sudah merujuk ID tersebut. Endpoint media draft tetap memerlukan login; error 401 tidak diatasi dengan membuka akses storage.


## Uji reader terarah

```sh
bun run test:media:migration
```

Pemeriksaan menggunakan media yang dilaporkan bermasalah, mengarahkan storage lokal ke direktori sementara kosong dalam proses pengujian saja, lalu membuktikan fallback S3 dan checksum/existence berhasil. Ukuran lokal salah tidak dianggap alasan fallback, dan mode LOCAL-only tetap menolak file hilang. Direktori/env proses uji dipulihkan; file sumber/database tidak diubah. Ini pemeriksaan read-only S3, tanpa upload/delete object.
