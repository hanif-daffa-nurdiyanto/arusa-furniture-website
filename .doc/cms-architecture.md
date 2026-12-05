# AR-09 — Arsitektur custom CMS Arusa

Status: baseline rancangan untuk AR-10 sampai AR-13. Pengguna mengarahkan pekerjaan langsung ke AR-09; AR-08, font asli, dan review copy tetap terbuka. Dokumen ini menjadi baseline rancangan. Implementasi AR-10 kini tersedia untuk login dan schema database; lihat [cms-foundation.md](cms-foundation.md). Fixture runtime belum diganti.

## Keputusan baseline

| Area | Pilihan | Alasan / batas |
| --- | --- | --- |
| Aplikasi | Custom admin di `/admin` pada Next.js App Router yang sama | Memakai TypeScript/Tailwind dan modul yang sudah ada; tidak menambah aplikasi terpisah. |
| Database | PostgreSQL | Relasi konten, revisi, referensi media dan transaksi publikasi. |
| ORM | Prisma | Model dan akses data bertipe; versi serta API kompatibel dikunci saat AR-10, tidak menyalin contoh versi lama. |
| Auth | Better Auth, email/password, sesi database | Menggunakan mekanisme credential/sesi library. Registrasi publik dimatikan; akses admin tetap diperiksa melalui membership server. |
| Validasi | Zod untuk payload admin dan DTO publik | Satu schema per jenis konten, validasi runtime sebelum simpan/publish dan adapter bertipe. |
| Media | Adapter S3-compatible untuk production; adapter filesystem untuk development | Provider/bucket/domain dipilih ketika environment deployment diketahui. Local adapter hanya untuk mesin development persisten, bukan fallback production/serverless. |
| Publishing | Revisi immutable dan release situs atomik | Satu versi konten publik yang konsisten, dengan preview draft terpisah. |
| Bahasa | Konten English, satu locale `en` | Mengikuti slicing saat ini; belum membangun sistem multi-bahasa. |
| Newsletter | CMS mengedit judul, deskripsi, gambar dan visibilitas form | Subscriber, consent, ekspor email, kampanye dan pengiriman email tidak termasuk MVP ini. Form tetap demo sampai scope backend disepakati. |

Pilihan ini merupakan keputusan baseline implementasi, bukan konfigurasi layanan yang sudah tersedia. Koneksi database lokal dan admin awal sudah dikonfigurasi pada AR-10. Provider hosting/storage production tetap diisi saat deployment. Tidak ada akun eksternal atau layanan berbayar yang dibuat oleh task ini.

## Inventaris konten

| Dokumen | Data yang dikelola |
| --- | --- |
| Site settings, singleton | Nama situs, locale, judul/deskripsi SEO, logo header/footer desktop/mobile, navigasi, grup link footer. |
| HOME, singleton | Urutan/visibilitas section, heading dan emphasis, deskripsi, CTA, aset dan relasi section. |
| Product | Slug, nama, deskripsi, harga display atau nominal+currency, gambar dan status kesiapan konten. Belum ada stok, variant, cart, checkout, pembayaran atau pesanan. |
| Lookbook | Slug, judul, deskripsi, gambar utama, materials/produced in/categories dan daftar produk berurutan. |
| Story | Slug, judul, excerpt, body paragraph, gambar desktop/mobile. Tidak mengarang identitas penulis/pembaca. |
| Media | File asli, metadata teknis, storage key, jenis/status dan daftar pemakaian. Alt/crop/decorative berada pada pemakaian, karena aset yang sama bisa dipakai berbeda. |

Blok HOME v1: hero, intro, featured-products, product-highlight, lifestyle, lookbook, details, stories, newsletter. Header/footer berasal dari site settings. Setiap blok punya ID stabil dan schema sendiri; bukan HTML atau page builder bebas. CMS tidak mengedit class Tailwind, markup, ukuran font, breakpoint atau layout collage. Enam slot collage dan layout responsif tetap dimiliki frontend.

Admin dapat mengatur urutan dan visibilitas blok. Validasi mempertahankan hero enabled pertama/tunggal dan ID section unik. Preview/publish menolak konfigurasi terpilih yang memiliki navigasi/CTA menuju section tersembunyi; sesuaikan draft link dan HOME sebelum publikasi. Tidak menampilkan anchor menuju section hilang.

## Model penyimpanan

| Entitas | Field utama / constraint |
| --- | --- |
| Auth tables | User, Session, Account dan tabel lain yang benar-benar dibutuhkan Better Auth; schema mengikuti versi library yang dipilih. |
| AdminMembership | `userId` unik/FK, `role=ADMIN`, `active`, timestamps. Sesi tanpa membership aktif tidak boleh membuka data CMS atau melakukan mutation. |
| Site | ID singleton, `publishedReleaseId` nullable/FK, `version` untuk optimistic concurrency. |
| ContentDocument | UUID, `kind` (`site`, `home`, `product`, `lookbook`, `story`), slug, `legacyKey` unik nullable untuk seed, draft revision pointer, `version`, archive timestamp. Unik `(kind, slug)`; singleton site/home dikunci oleh constraint/service. |
| ContentRevision | UUID, FK document, revision number unik per document, `schemaVersion`, JSON payload bertipe, `copyReviewed`, createdBy/time. Payload tidak diubah setelah dibuat. Save menghasilkan revisi baru. |
| RevisionReference | FK source revision → FK target revision, field path dan urutan. Referensi dipin ke revisi tertentu; validasi jenis dan kepemilikan document dilakukan server. |
| MediaAsset | UUID, `legacyKey` unik nullable, driver, immutable object key, MIME/bytes/checksum, width/height/duration sesuai jenis, status `UPLOADING`, `READY`, `FAILED`, archive timestamp. Source path lokal untuk aset seed dicatat terpisah. |
| RevisionMediaUsage | FK revision/media, field path dan urutan. Metadata alt/crop juga berada dalam payload bertipe; tabel relasi untuk integritas dan pemeriksaan penggunaan. |
| ContentRelease | UUID, versi unik, root site/home revision, manifest semua revisi yang dipakai, DTO publik v1 yang telah dikompilasi, createdBy/time. Immutable. |
| AuditEvent | Actor, action, document/release/media ID, timestamp, ringkasan perubahan. Tidak menyimpan password, secret, signed URL atau cookie. |

Document archive tidak menghapus revisi. Media/revisi yang dipakai release yang masih disimpan tidak dapat dihapus fisik. Relasi FK, pointer revisi milik document yang benar, dan optimistic version diperiksa dalam transaksi. Kebijakan penghapusan release lama/garbage collection ditentukan sebelum production; tidak ada purge otomatis pada MVP.

## Save, preview dan publish

1. **Save draft:** cek sesi/membership, parse schema, validasi referensi, cocokkan `expectedVersion`, buat immutable revision+relasi dan pindahkan draft pointer dalam transaksi. Konflik memberi `409`, bukan menimpa perubahan editor lain.
2. **Preview:** admin memilih kumpulan revisi draft yang eksplisit. Resolver yang sama membentuk DTO untuk preview. Route preview memerlukan sesi admin, `no-store`, `noindex`; tidak mengaktifkan preview lewat query publik atau URL berisi secret jangka panjang.
3. **Publish situs:** admin mengirim root revision IDs, revision manifest yang sedang direview, dan `expectedSiteVersion`. Server memvalidasi seluruh graph, bukan mengambil draft terbaru diam-diam.
4. Validasi publikasi: semua required field/relasi/media siap, slug/section ID unik, link valid, copyReviewed=true, harga/currency konsisten bila menggunakan harga numerik, tidak ada media upload/private URL atau draft tidak terpilih.
5. Kompilasi DTO seluruh situs dari snapshot tersebut; transaksi menyimpan ContentRelease, mengganti pointer Site, menaikkan versi dan mencatat AuditEvent. Gagal di satu langkah berarti tidak ada pergantian publikasi.
6. Konten publik membaca **hanya** pointer release aktif dan DTO immutable miliknya. Mengubah draft product/story tidak mengubah HOME publik sampai publish situs berikutnya. Label UI: “Simpan draft”, “Buat preview”, “Publish versi ini”. Tidak menjanjikan publish satu item yang langsung mengubah situs.
7. Rollback memilih release lama yang masih lengkap, memvalidasi media, kemudian mengganti pointer dengan pemeriksaan versi dan audit. Rollback tidak menghapus draft atau release baru.

Saat dua admin publish bersamaan, satu CAS berhasil dan lainnya mendapat `409`. Preview/compile yang lama tidak boleh menang atas versi situs yang lebih baru. Operasi database yang terkait publikasi dijalankan sebagai satu transaksi; dukungan transaksi dijelaskan di [dokumentasi Prisma](https://www.prisma.io/docs/orm/fundamentals/transactions).

## Akses admin

- MVP satu role ADMIN; semua admin boleh mengedit, preview, publish dan archive. Tidak ada public signup atau UI pemberian role pada MVP.
- Admin pertama disediakan melalui CLI lokal/server-only yang eksplisit; jangan membuka registration endpoint sementara untuk bootstrap. AR-10 harus memverifikasi cara provisioning yang didukung versi Better Auth terpilih dan memakai hashing library, bukan algoritma credential buatan sendiri.
- Normal runtime menolak public signup dan memeriksa membership aktif pada setiap query/mutation/admin API. Hanya menyembunyikan menu atau memakai middleware bukan kontrol akses yang cukup.
- Auth memakai sesi/cookie, origin/CSRF safeguards dan rate limit library; mutation juga memeriksa origin yang dikonfigurasi. Semua credential/storage/database secret hanya server-side.
- Tidak menyediakan password reset melalui email sebelum provider/proses pemulihan diputuskan. Provisioning/pemulihan manual terdokumentasi pada AR-10 dan mencabut sesi lama bila credential dirotasi.

Better Auth mendukung email/password melalui konfigurasi library; lihat [email/password](https://better-auth.com/docs/authentication/email-password) dan [opsi disableSignUp](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/reference/options.mdx). Login/guard native kini tersedia pada AR-10; editor dan operasi konten berotorisasi dilanjutkan di AR-11.

## Upload media

Implementasi AR-11 saat ini memakai upload melalui server, validasi bytes lalu immutable final write; belum memakai presigned browser upload. Langkah intent/staging di bawah merupakan rancangan untuk direct-upload selanjutnya. Lihat cms-editor.md untuk implementasi dan environment yang aktif.

- Admin meminta upload intent; server memberi key staging acak dan otorisasi pendek untuk key tersebut. Jangan menerima object key/path yang ditentukan bebas oleh client.
- Batas awal: image 20 MiB dan 24 megapixel; MP4 50 MiB/60 detik. Batas mengakomodasi seed terbesar saat ini, PNG sekitar 15.9 MB. Nilai diverifikasi kembali pada AR-10, bukan mengikuti ekstensi file saja.
- Tipe upload MVP: JPEG/PNG/WebP/AVIF dan MP4. SVG logo yang sudah ada hanya diimpor sebagai trusted seed; upload SVG arbitrary tidak dibuka pada MVP.
- Finalisasi memeriksa bytes, MIME signature, ukuran/dimensi/durasi dan checksum di server. File gagal tetap unpublished. Media yang lolos disalin ke key final immutable, berbeda dari staging; status READY hanya sesudah verifikasi final.
- Signed upload tidak boleh dapat menimpa key final yang sedang dipakai situs. Presigned URL dapat dipakai ulang sampai kedaluwarsa dan key sama dapat menimpa object menurut [dokumentasi S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html); jangan menganggapnya token sekali pakai. Recheck staging selama copy/finalisasi memakai identitas/checksum/version sumber yang diharapkan dan verifikasi hasil akhir.
- Staging/draft private. Media published disajikan lewat media service/CDN untuk aset release terpublikasi; DTO tidak berisi presigned URL kedaluwarsa atau key staging. Menonaktifkan konten bukan jaminan file yang sudah pernah publik hilang dari cache.
- Gambar memakai width/height untuk layout; video punya duration dan optional poster. Tidak memaksa membuat poster yang belum tersedia. Crop/alt/decorative bisa berbeda per penggunaan desktop/mobile.

## Modul dan urutan implementasi

- `shared/server`: environment, database client, auth, storage adapter dan error primitives; semua import server-only.
- `modules/cms`: admin routes, forms, document/revision services, validation dan API publik internal module.
- `modules/media`: upload intent/finalize, metadata dan usage guards.
- `modules/content`: publish resolver, release reader, serializer publik dan preview; dipakai storefront dan public API.
- `modules/home`/`modules/catalog`: presentasi menerima kontrak publik melalui adapter pada AR-13; tidak mengakses Prisma langsung.

AR-10: dependency pin, env validation, schema/migration, bootstrap admin dan guard. AR-11: editor, media, revision/preview/publish. AR-12: serializer dan API release. AR-13: adapter fixture → CMS. Semua tetap mengikuti konvensi arrow function, ekspor di bawah dan route tipis.

## Hal yang belum diputuskan di level deployment

Provider PostgreSQL/S3/hosting, domain, identitas admin awal, secret, jadwal backup dan retensi audit/release. Ini input environment, bukan alasan untuk mengarang akun/credential. Model dan kontrak di atas dapat diimplementasikan sebelum rilis; publikasi awal tetap memerlukan review copy/visual AR-08.
