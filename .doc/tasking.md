# [AR-01] Setup Next.js

Status: selesai untuk setup dasar.

Menyiapkan proyek Arusa dengan Next.js App Router, TypeScript, Tailwind CSS dan Bun. Struktur fitur mengikuti pola modular dengan komponen bersama di `shared`.

## DOD

- [x] Proyek Next.js dan dependency dasar tersedia.
- [x] TypeScript, Tailwind CSS dan ESLint dikonfigurasi.
- [x] Struktur `app`, `modules` dan `shared` tersedia.
- [x] TypeScript dan lint pada implementasi awal lulus.

# [AR-02] Design System

Status: fondasi terimplementasi; font ditunda oleh pengguna, review visual masih terbuka.

Membangun fondasi dari Figma Arusa untuk dipakai konsisten pada slicing. Preview tersedia di `/design-system` dan `/design-system/arusa`.

## DOD

- [x] Token warna, typography, spacing teramati dan radius tersedia.
- [x] Komponen heading, paragraph, label, emphasis, button dan link tersedia.
- [x] Varian filled, outline, text, disabled dan focus keyboard tersedia.
- [x] Preview responsif dan dokumentasi pemakaian tersedia.
- [ ] Review visual design system dibandingkan dengan Figma; font asli ditunda sesuai instruksi pengguna.

# [AR-03] Font dan Aset Desain

Status: aset lengkap — 32 gambar, enam SVG dan video hero tersedia. Font ditunda oleh pengguna; review visual masih terbuka.

Menyiapkan aset lokal untuk slicing. Font tidak menjadi pekerjaan aktif pada tahap ini. Menggunakan referensi FREE TEMPLATE yang dapat diakses; kebutuhan di luar referensi dicatat untuk diputuskan.

## DOD

- [ ] Ditunda oleh pengguna: file font Reckless Neue regular/italic dan Neue Montreal regular yang berlisensi tersedia.
- [ ] Ditunda oleh pengguna: font dipasang melalui `next/font/local`; sementara memakai font pengganti.
- [x] 32 gambar dan enam SVG navigasi/logo tersedia lokal dengan nama yang jelas.
- [x] Tiga gambar tersisa dan sumber video hero ditambahkan manual oleh pengguna; format dan metadata diperiksa.
- [x] Sumber aset dan pemetaan layer desktop/mobile dicatat di manifest serta `.doc/assets.md`; tidak ada URL Figma sementara pada runtime.
- [ ] Design system diperiksa pada ukuran referensi mobile 375px dan desktop 1440px.

# [AR-04] Slicing Header dan Hero

Status: header dan hero terimplementasi; review visual/interaksi browser masih pending. Font tetap ditunda.

Membangun kerangka halaman HOME, header, navigasi dan hero berdasarkan referensi desktop/mobile. Route tetap tipis dan menyusun modul halaman.

## DOD

- [x] Starter page diganti dengan komposisi modul HOME.
- [ ] Review visual header, logo dan navigasi dibandingkan dengan desain; komponen sudah terpasang.
- [x] Hero memakai video lokal dari pengguna, heading, emphasis dan CTA berdasarkan data referensi; belum ada poster terpisah.
- [ ] Layout responsif tanpa horizontal overflow.
- [ ] Verifikasi interaksi menu native (buka/tutup, Escape, link) dan video play/pause di browser; implementasi sudah tersedia.

# [AR-05] Slicing Intro dan Featured Products

Status: implementasi tersedia; review visual desktop/mobile dan interaksi dialog masih pending.

Membangun section pengenalan brand dan daftar featured products. Data awal memakai fixture terstruktur yang dapat diganti ketika integrasi API.

## DOD

- [ ] Review visual intro dibandingkan dengan referensi; collage enam gambar dan konten sudah terpasang.
- [x] Komponen kartu produk dapat dipakai ulang melalui modul catalog.
- [x] Empat gambar, nama dan harga produk berasal dari fixture sesuai data referensi; CTA Shop all menuju koleksi saat ini.
- [ ] Review layout dua kolom mobile/empat kolom desktop di browser; implementasi sudah tersedia.
- [x] Konten fixture terpisah dari komponen presentasi.
- [ ] Verifikasi dialog Read about us (buka, tutup, Escape dan fokus) di browser.

# [AR-06] Slicing Product Highlight dan Lookbook

Status: implementasi tersedia; review visual desktop/mobile masih pending.

Membangun product highlight, komposisi gambar dan lookbook menggunakan komponen serta token bersama.

## DOD

- [ ] Review visual product highlight dan komposisi lifestyle; implementasi/aset lokal sudah terpasang.
- [x] Section lookbook dengan gambar utama, materials, produced in dan categories tersedia.
- [x] Delapan kartu lookbook serta dua kartu overlay memakai ulang ProductCard dari AR-05.
- [ ] Review proporsi gambar, susunan konten dan batas section pada 375px/1440px; implementasi responsif sudah tersedia.
- [x] Konten disiapkan sebagai fixture terstruktur di lookbook-content.ts untuk integrasi data.

# [AR-07] Slicing Detail, Stories, Newsletter dan Footer

Status: implementasi tersedia; copy stories/newsletter/footer masih fixture sementara dan review visual/interaksi browser pending.

Menyelesaikan bagian HOME yang tersisa: editorial detail, reader stories, newsletter dan footer sesuai referensi yang tersedia.

## DOD

- [x] Section detail dan komposisi lima aset lokal tersedia; review crop/render dilanjutkan di AR-08.
- [x] Reader stories memakai StoryCard reusable dengan gambar feature desktop/mobile yang berbeda sesuai manifest.
- [x] Newsletter memiliki label, input email required dan tombol submit demo; tidak mengirim/menyimpan email.
- [ ] Cocokkan copy dan susunan link footer dengan referensi lengkap; saat ini logo lokal dan link section yang valid sudah tersedia.
- [x] Newsletter diberi keterangan demo sebelum submit dan status tanpa klaim berlangganan berhasil.
- [ ] Review copy fixture stories/newsletter/footer serta validasi email/dialog/keyboard di browser.

# [AR-08] Review dan Penyelesaian Slicing

Status: belum dikerjakan. Bergantung pada AR-04 sampai AR-07.

Memeriksa hasil HOME secara utuh sebelum memulai custom CMS. Tahap slicing memakai fixture; kebutuhan halaman di luar HOME dicatat sebagai scope tambahan.

## DOD

- [ ] Perbandingan visual dengan Figma dilakukan pada 375px dan 1440px serta ukuran antara yang relevan.
- [ ] Typography, spacing, gambar dan alignment diperbaiki sesuai hasil review.
- [ ] Navigasi, CTA dan form memiliki perilaku yang jelas; tidak ada tautan mati tanpa keterangan.
- [ ] Struktur heading, alt gambar, label form dan focus keyboard diperiksa.
- [ ] Pemeriksaan kode terarah lulus; instruksi build/manual review dicatat untuk developer.
- [ ] Slicing disepakati selesai beserta batasan yang masih tersisa.

# [AR-09] Perancangan Data dan Custom CMS

Status: rancangan baseline selesai sesuai arahan langsung pengguna. AR-08 tetap pending; dependency belum diinstal dan backend belum dibuat.

Mendefinisikan kebutuhan CMS berdasarkan konten hasil slicing. Menentukan stack, database, autentikasi admin, penyimpanan media dan kontrak data sebelum implementasi.

## DOD

- [x] Inventaris baseline pengaturan situs, navigasi, hero, HOME, produk, lookbook, stories dan media dipetakan dari slicing.
- [x] Newsletter MVP hanya pengeditan konten; subscriber, consent dan pengiriman email menjadi scope terpisah.
- [x] Baseline: Next.js custom admin, PostgreSQL + Prisma, Better Auth, Zod dan adapter S3-compatible/local development; alasan serta input environment tersisa dicatat.
- [x] Model dokumen/revisi/release/media, relasi, urutan/visibilitas blok serta validasi wajib didefinisikan.
- [x] Satu role ADMIN, draft/preview terpisah dan publish situs atomik ditentukan; bootstrap tidak membuka registrasi publik.
- [x] Kontrak publik v1, API, adapter dan seed idempotent dari fixture didokumentasikan.

Dokumen: [Arsitektur CMS](cms-architecture.md) dan [Kontrak data/migrasi](cms-data-contract.md). Provider deployment, credential dan admin awal diisi pada AR-10/deployment; review visual/copy tetap sebelum publikasi awal.

# [AR-10] Backend, Database dan Akses Admin

Status: fondasi database dan login admin selesai. Schema CMS, validator payload dan constraint integritas diterapkan; editor/API konten dilanjutkan di AR-11/AR-12.

Membangun fondasi backend custom CMS, schema database, autentikasi dan otorisasi admin.

## DOD

- [x] Schema/migration auth, sesi, rate limit dan membership diterapkan ke database lokal khusus Arusa.
- [x] Schema/migration dokumen, revisi, release, relasi media dan audit beserta constraint snapshot/pointer diterapkan dan diuji.
- [x] .env.example, env server-only dan bootstrap admin:sync tersedia; .env.local diabaikan Git dan credential tidak dicetak.
- [x] Login/logout /admin, cookie/sesi native dan guard membership server tersedia serta diuji melalui HTTP.
- [x] Guard getAdmin tersedia; sesi baru tanpa membership aktif ditolak.
- [x] Validasi env/input library, error login generik, signup tertutup, origin guard dan rate limit tersedia.

Panduan credential: [admin-login.md](admin-login.md). Model, protokol seal dan validasi CMS: [cms-foundation.md](cms-foundation.md).

# [AR-11] Custom CMS dan Pengelolaan Konten

Status: implementasi editor/API, import draft, object storage, galeri/upload langsung, content preview dan publish/restore tersedia. Uji service/HTTP dan S3 roundtrip lulus; review UI browser dan deployment production masih pending.

Membangun antarmuka admin untuk mengelola konten yang disepakati di AR-09, termasuk media dan status publikasi.

Penyempurnaan UI: gaya palet/kartu dari `ref/` Intrio; ringkasan, Halaman utama, Product, Story, Lookbook, Media, Pengaturan website, serta Preview & publish dipisahkan ke route masing-masing. Daftar Product/Story menyediakan pencarian/filter dan editor khusus. Pengaturan website memakai lima bagian terarah (Umum, Logo, Menu atas, Footer, SEO) serta pemilihan tujuan tautan berdasarkan nama section. Editor Halaman utama kini memakai tab per bagian, field teks/tombol yang diratakan, pilihan konten bernama/thumbnail dan tab Urutan & tampilan. Review visual browser masih pending.

## DOD

- [x] Form editor dan API tersedia untuk Site/Home/Product/Lookbook/Story, termasuk create, save draft, review dan archive.
- [x] Query/mutation memakai session/membership; mutation memeriksa Origin, schema ketat, CAS dan transaksi seal.
- [x] HOME menyediakan kontrol urutan/visibilitas sembilan section dan validasi navigasi pada preview/publish.
- [x] Upload/picker image dan MP4 tersedia; signature, decode/metadata, batas ukuran, alt/decorative dan crop divalidasi. Upload baru memakai S3 terkonfigurasi; roundtrip bucket nyata lulus. 39 media lama sudah disalin ke S3 dengan key/checksum yang sama; sumber lokal dipertahankan dan reader kompatibel memerlukan redeploy. Pemilih media memakai thumbnail, pencarian dan upload langsung.
- [x] Form menyediakan status save/upload, issue field, konflik versi dan proteksi perubahan yang belum disimpan.
- [x] Saved-content preview, publish atomik dan restore version tersedia; archive memakai konfirmasi dan guard in-use.
- [x] Import idempotent menghasilkan 39 media dan 21 dokumen unreviewed; reimport mempertahankan edit dan tidak memublikasikan.
- [ ] Review interaksi dan layout /admin di browser; browser otomatisasi belum tersedia.

Panduan operasional dan batasan: [cms-editor.md](cms-editor.md). Website publik sudah membaca release CMS pada AR-13; sebelum publish pertama menampilkan landing bawaan dari aset/konten publik repository.

# [AR-12] API Konten Publik

Status: selesai untuk API v1. DTO, reader release aktif, pagination dan pemeriksaan terarah lulus. Belum ada release nyata yang dipublikasikan.

Menyediakan API baca yang akan dikonsumsi website. Bentuk endpoint dan payload mengikuti kontrak AR-09.

## DOD

- [x] API menyediakan konten HOME dan koleksi terkait yang dibutuhkan frontend.
- [x] Hanya konten terpublikasi yang dapat diakses publik.
- [x] Data admin, draft dan field internal tidak bocor pada respons publik.
- [x] Pagination tersedia untuk Product/Story; query/filter yang tidak didukung ditolak.
- [x] Respons data kosong/error dan strategi cache/revalidation didefinisikan.

Panduan API, respons, cursor dan batasan: [public-content-api.md](public-content-api.md).

# [AR-13] Consume Data CMS pada Website

Status: integrasi runtime, adapter, metadata dan uji SSR selesai. Review responsif/interaksi browser AR-08 serta alur publish nyata AR-14 masih pending. Belum ada release nyata; halaman publik menampilkan landing bawaan sesuai koreksi pengguna.

Mengganti fixture slicing dengan data CMS melalui lapisan akses data, sambil mempertahankan tampilan yang sudah direview.

## DOD

- [x] Komponen presentasi menerima data bertipe; release CMS diprioritaskan, dengan landing starter publik saat belum ada release.
- [x] Konten HOME, produk, lookbook dan stories yang termasuk scope berasal dari CMS.
- [x] Loading, data kosong dan error ditangani sesuai kebutuhan setiap bagian.
- [x] Perubahan yang dipublikasikan admin muncul sesuai kebijakan cache/revalidation.
- [x] Data draft dan konten yang dinonaktifkan tidak muncul pada halaman publik.
- [ ] Tampilan responsif tetap sesuai hasil review slicing setelah memakai data riil.
- [x] Newsletter tetap demo sesuai kontrak v1: tidak mengirim/menyimpan email dan tidak mengklaim subscription berhasil. Backend subscriber belum termasuk scope yang disepakati.

Panduan integrasi dan validasi: [website-cms.md](website-cms.md).

# [AR-14] Integrasi Akhir dan Persiapan Deployment

Status: belum dikerjakan. Bergantung pada AR-13.

Memeriksa alur CMS sampai website publik, lalu menyiapkan aplikasi untuk lingkungan staging/production. Toko transaksi, checkout, pembayaran dan halaman tambahan belum termasuk scope ini.

## DOD

- [ ] Alur admin login → edit → publish → tampil pada website diperiksa.
- [ ] Validasi akses admin, upload media dan endpoint publik diperiksa secara terarah.
- [ ] Metadata SEO, gambar responsif dan aksesibilitas halaman publik diperiksa.
- [ ] Environment, migration, media storage, backup dan prosedur deployment didokumentasikan.
- [ ] Build dan pemeriksaan integrasi dijalankan developer sebelum rilis; hasil serta batasan dicatat.
- [ ] Target hosting/domain dan rencana rilis diputuskan; deployment dilakukan sesuai instruksi pengguna.
