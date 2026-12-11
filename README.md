# Arusa

Versi **0.2.0**. Next.js App Router, React, Tailwind CSS, Prisma/PostgreSQL, Better Auth, TanStack Query, dan Tiptap.

## Menjalankan

Gunakan Bun sesuai `packageManager`. Pertahankan environment yang sudah ada; contoh konfigurasi tersedia di `.env.example`.

```sh
bun install
bun run db:generate
bun dev
```

Landing page berada di `/`; CMS baru di `/cms`. URL `/admin` dan subhalaman lamanya diarahkan ke CMS baru. Akun dan cookie autentikasi Arusa tetap digunakan.

## Memperbarui instalasi Arusa lama

Migrasi ini menambah tabel boilerplate, role/status pengguna, dan pointer publikasi per dokumen. Tabel, revisi, file media, dan snapshot landing lama dipertahankan. Tampilan landing tetap memakai komponen Arusa yang sama.

Jalankan langkah berikut pada environment yang akan diperbarui. Perintah migrasi dan impor menulis database; keduanya **belum dijalankan** oleh implementasi ini.

```sh
bun install
bun run db:generate
bun run db:migrate
bun run cms:import
bun run cms:import --apply
bun run admin:sync
```

`cms:import` tanpa `--apply` hanya memeriksa jumlah dokumen/aset. Dengan `--apply`, script mengimpor produk dan story ke collection Produk/Artikel menggunakan ID serta object key lama, tanpa menyalin file atau menimpa row tujuan yang sudah ada. Aman dijalankan ulang untuk melanjutkan impor yang terputus. Harga numerik hanya diimpor jika mata uangnya sama dengan pengaturan situs dan nominalnya berupa bilangan bulat; label harga asli selalu dipertahankan tanpa konversi. Konflik slug harus diselesaikan sebelum mengulang impor. Jalankan impor sebelum mulai mengedit collection baru agar perubahan lama dan baru tidak bercabang. Media SVG dan gambar lama tetap tersedia; video dipertahankan di library aset landing.

Migrasi mempertahankan akses admin yang aktif dari `AdminMembership`; akun lain tidak diaktifkan otomatis. Selanjutnya akses mengikuti `User.role` dan `User.isActive` di CMS. `admin:sync` tetap menyinkronkan akun utama dari environment dan menyimpan password sebagai hash.

Untuk database baru, jalankan migrasi, `admin:sync`, lalu `cms:seed` untuk menyiapkan aset dan dokumen landing bawaan. Setelah itu jalankan `cms:import --apply`. Publikasikan identitas situs, konten yang dipilih, Lookbook, lalu Home melalui editor masing-masing saat siap.

## CMS

- **Ringkasan**: statistik konten, aset landing, pesan belum dibaca, dan akses editor Home.
- **Home**: teks, video/poster, gambar desktop/mobile, urutan section, CTA, dan pilihan produk/story/lookbook.
- **Produk**: daftar, pencarian/filter, pagination, kategori, rich text, galeri berurutan, draft/publish, harga/diskon marketplace, serta cover dari gambar pertama galeri.
- **Artikel**: rich text termasuk gambar inline, cover, SEO, author, tanggal publikasi, draft/publish, serta gambar desktop/mobile khusus landing.
- **Lookbook**: satu gambar untuk seluruh ukuran layar, metadata, pilihan produk, dan draft/publish.
- **Media**: library gambar boilerplate dengan upload, pencarian, pagination, preview, alt text, serta penghapusan dengan proteksi pemakaian. Tab aset landing mempertahankan video MP4, SVG bawaan, AVIF dan aset media Arusa.
- **Tentang**, **Kontak/inbox**, **Pengguna/role**, serta **Pengaturan** umum, bahasa, mata uang, marketplace, dan daftar isi blog mengikuti boilerplate.
- **Identitas, menu & footer** mempertahankan logo responsif, navigasi, kelompok footer, dan SEO Arusa. Hanya Admin yang dapat mengubahnya.

Draft mengikuti aksi boilerplate: **Save as Draft**, **Publish**, serta pemulihan draft produk/artikel ke publikasi terakhir. Penyimpanan draft tidak mengganti snapshot landing yang sudah terbit. Saat konten dipublikasikan, referensi landing mengikuti publikasi terbaru secara otomatis. Tidak ada pemeriksaan copy manual, pemilihan revisi oleh pengguna, preview versi website, publish release, atau rollback release. Riwayat lama tetap disimpan untuk kompatibilitas data.

**Appearance dihapus** dari editor dan pengaturan API selalu menggunakan identitas Arusa. Warna dan font memakai token Arusa untuk CMS serta halaman publik tambahan. Provider dan style boilerplate dibatasi ke halaman baru, sehingga landing tidak dibungkus layout boilerplate. Tautan detail produk disisipkan pada gambar kartu yang sudah ada tanpa tombol atau komponen visual tambahan.

## Halaman publik

`/products`, `/products/[slug]`, `/blog`, `/blog/[slug]`, `/about`, `/contact`, `/cart`, dan `/checkout` tersedia dengan identitas Arusa. Marketplace mengikuti sakelar pengaturan; checkout bawaan tetap simulasi dan tidak memproses pembayaran/pesanan. Form newsletter landing tetap demo seperti implementasi sebelumnya.

## Storage

Konfigurasi S3 Arusa tetap digunakan (`S3_*`, beserta alias `CMS_S3_*` yang sudah didukung). `CMS_STORAGE_DRIVER` menerima `LOCAL`/`S3` atau huruf kecil. Default development tetap lokal di `CMS_STORAGE_DIR` atau `.data/cms`; library gambar juga menerima `CMS_STORAGE_LOCAL_PATH`. Gunakan direktori yang sama untuk kedua library. Restart server setelah mengubah driver/path.

Media impor tetap dibaca melalui driver asal `MediaAsset`, termasuk fallback S3 untuk file lokal yang telah dimigrasikan. Script `media:migrate:s3` dan `media:verify:s3` tetap tersedia. Aset yang sudah dijembatani ke landing tetap dilindungi agar file bersama tidak terhapus.

## Verifikasi developer

```sh
bunx tsc --noEmit
bun run lint
bun run test:cms:publication
bun run test:cms:editor
bun run test:cms:http
bun run build
```

Pemeriksaan editor/HTTP memerlukan database lokal yang sudah dimigrasikan, seed/impor, media fixture, dan konfigurasi autentikasi; pemeriksaan HTTP juga memerlukan dev server. Pemeriksaan editor memakai transaksi yang di-rollback. Build dan pemeriksaan integrasi database tidak dijalankan otomatis.

## Changelog

### 0.2.0 — 9 Desember 2026

Mengintegrasikan fitur CMS boilerplate dengan identitas Arusa, menyatukan autentikasi dan role, menambah migrasi serta import data lama, mempertahankan fitur editor/media Arusa, mengganti publish release dengan draft/publish per editor, dan menghapus Appearance. Landing tetap menggunakan susunan dan komponen Arusa yang sama.

Perbaikan tampilan CMS: background putih, warna outline/ghost terpisah dari tombol utama, serta tombol hapus merah dengan latar terang dan hover yang kontras.

Kontrol “Tampilkan di website” dihapus dari seluruh editor section CMS; status visibilitas yang sudah tersimpan tetap dipertahankan.

Field gambar dekoratif disederhanakan menjadi checkbox kecil dan label singkat. Style input teks tidak lagi diterapkan ke checkbox/radio.

Editor Lookbook memakai layout konten dan sidebar gambar dengan field datar, tanpa tree fieldset bertingkat. Satu gambar dipakai untuk desktop dan mobile saat disimpan. Kontrol crop dan fitur arsip CMS dihapus; data gambar lama tetap dipertahankan untuk kompatibilitas landing yang sudah terbit.

Halaman publik diperbarui dengan header/footer, tipografi editorial, kartu produk/story, form, cart, dan checkout bergaya Arusa. Menu Shop serta CTA Shop all/Read about us/Read story/View product menuju halaman terkait. Bag menampilkan jumlah item aktual dan membuka cart boilerplate; isinya sama pada landing, detail produk, cart, dan checkout. Search, filter kategori, pagination, galeri, review, diskon, daftar isi artikel, form kontak/inbox, serta validasi harga/ketersediaan checkout dipertahankan. Lookbook publik tersedia di `/lookbooks` dan `/lookbooks/[slug]` untuk koleksi yang ada pada publikasi landing.

Cart dan checkout mengikuti pengaturan Marketplace CMS. Aktifkan Marketplace serta isi harga numerik produk untuk mengaktifkan pembelian. Checkout tetap simulasi boilerplate; tidak membuat pesanan atau memproses pembayaran.

Perbaikan Publish/Save Draft: perubahan slug, status, pointer draft/publikasi, dan kenaikan versi dokumen dilakukan dalam satu update sesuai proteksi database Arusa. Aksi status produk pada daftar juga mempertahankan harga, label harga, serta diskon.

`test:cms:publication` memeriksa Save Draft, Publish produk/story, kenaikan versi, dan penolakan penyimpanan versi lama menggunakan transaksi yang selalu di-rollback. Konten serta status publikasi sebelum dan sesudah diperiksa agar tidak berubah.

Field Label harga Arusa dan editor gambar produk khusus landing dihapus. Harga landing mengikuti harga numerik/diskon produk; cover kartu produk serta sorotan produk di landing memakai gambar pertama galeri produk yang sudah Published. Draft tidak dipakai sebagai sumber data publik. Marketplace aktif secara default pada konfigurasi awal dan telah diperiksa aktif pada instalasi ini. Pengaturan situs lain tetap dipertahankan.

Homepage mengambil koleksi Published terbaru secara otomatis: 4 produk pilihan, 1 sorotan produk, 2 produk lifestyle, lookbook terbaru dengan maksimal 8 produk, dan 4 stories (1 utama + 3 pendamping). Pemilihan referensi koleksi manual tidak lagi ditampilkan pada editor Home. Urutan produk/lookbook memakai tanggal pembuatan terbaru dengan ID sebagai penentu urutan tambahan; stories memakai tanggal publikasi terbaru. Konten draft tidak dimasukkan. Gambar produk, story, dan lookbook menaut ke detail terkait tanpa mengubah susunan visual landing.
