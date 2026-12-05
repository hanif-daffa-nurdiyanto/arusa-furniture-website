# AR-12 — API konten publik v1

Endpoint baca tersedia tanpa login. Sumbernya hanya `Site.publishedReleaseId` yang menunjuk `ContentRelease` tersegel; bukan draft terbaru atau hasil kompilasi ulang draft. Saat implementasi selesai belum ada release nyata. Karena itu respons normal endpoint konten saat ini adalah **503 CONTENT_NOT_PUBLISHED**. Tidak otomatis menandai fixture sebagai reviewed atau melakukan publish.

| GET | Hasil sukses |
| --- | --- |
| `/api/content/v1/home` | `{ schemaVersion, release, site, home, products, lookbooks, stories }` |
| `/api/content/v1/products?limit=24&cursor=...` | `{ schemaVersion, release, items, pageInfo }` |
| `/api/content/v1/stories?limit=12&cursor=...` | `{ schemaVersion, release, items, pageInfo }` |
| `/api/content/v1/products/:slug` | `{ schemaVersion, release, item }` |
| `/api/content/v1/stories/:slug` | `{ schemaVersion, release, item }` |
| `/api/content/v1/lookbooks/:slug` | `{ schemaVersion, release, item }` |

`release` berisi `id`, nomor versi release, dan `publishedAt` (waktu seal release ISO UTC). Restore memilih release terdahulu sehingga metadata release tetap milik versi tersebut; tidak diganti dengan nomor version CAS Site atau waktu restore. Koleksi hanya mencakup entitas yang masuk snapshot release. Lookbook list dan filter tambahan belum disediakan.

## DTO dan keamanan data

`modules/content/public-contracts.ts` mendefinisikan schema runtime/tipe publik. Field dipilih melalui schema, tidak memakai spread snapshot mentah sebagai respons. Field admin/revisi/storage tambahan dibuang atau ditolak; snapshot yang tidak sesuai memberi error generik 503. Video internal `durationMs` diubah menjadi **durationSeconds**. Section harus enabled=true; referensi koleksi harus lengkap, ID/slug unik, dan media memiliki dimensi/URL yang valid.

Published reader hanya memilih pointer serta field release yang diperlukan. Reader tidak menelusuri dokumen draft, membership, credential atau audit. Snapshot immutable dibaca sebagai satu versi sehingga respons agregat dan halaman koleksi tidak mencampur release. Validasi graph/closure/media dan review utama tetap dilakukan saat publish. Konten yang baru disimpan atau diarsipkan pada draft tidak mengubah snapshot terbit.

Media tetap lewat `/api/media/:id`: hanya media dalam publicMediaIds release aktif yang publik; media draft memerlukan sesi admin. Bila release berubah antara request JSON dan request gambar, URL media dari release sebelumnya dapat menjadi tidak tersedia. Client perlu memuat ulang snapshot aktif; tidak memperluas akses media release lama untuk menghindari kondisi ini.

## Pagination

Limit integer 1–100; default Product 24, Story 12. Query yang tidak didukung, query duplikat, limit kosong/desimal/tidak valid, serta cursor tidak valid memberi 400. Urutan deterministik berdasarkan slug lalu ID, bukan urutan section HOME.

`pageInfo`:

```json
{ "limit": 24, "hasNextPage": false, "nextCursor": null }
```

Cursor base64url berisi versi format, release ID, jenis koleksi dan posisi slug/ID. Perlakukan sebagai token opaque; tidak harus ditandatangani karena seluruh posisi menunjuk data publik. Reader memvalidasi format, jenis koleksi, release, dan keberadaan anchor. Cursor dari koleksi lain ditolak 400. Cursor release berbeda memberi 409 **CONTENT_VERSION_CHANGED**: buang cursor dan mulai lagi dari halaman pertama. Cursor tidak boleh dipakai sebagai otorisasi atau untuk membaca draft.

Koleksi kosong yang valid memberi 200 dengan `items: []` dan `nextCursor: null`. Detail yang tidak ada dalam release aktif memberi 404. Tanpa release, endpoint detail valid memberi 503, bukan 404 yang menyiratkan katalog sudah tersedia.

## Error dan cache

```json
{ "error": { "code": "CONTENT_NOT_PUBLISHED", "message": "Content has not been published." } }
```

| Status | Code |
| --- | --- |
| 400 | INVALID_CONTENT_QUERY |
| 404 | CONTENT_NOT_FOUND |
| 409 | CONTENT_VERSION_CHANGED |
| 503 | CONTENT_NOT_PUBLISHED / CONTENT_UNAVAILABLE |

Semua respons API sendiri, termasuk error, memakai `Cache-Control: no-store` dan `X-Content-Type-Options: nosniff`. Error database/schema/konfigurasi tidak memuat stack, input query, payload atau secret. Tidak ada fallback otomatis ke fixture/draft.

Pointer dibaca setiap pemanggilan; belum ada cache/memoisasi DTO atau invalidasi tag. Server Component pada AR-13 dapat memakai `readPublishedContent()` langsung dari modul server, tanpa HTTP ke aplikasi sendiri. Pembacaan menyertakan release terpilih yang immutable meskipun pointer berubah sesudah dibaca. Website publik sudah memakai reader langsung pada AR-13; React cache menyamakan metadata dan isi halaman dalam satu request, tanpa cache release lintas request.

## Validasi terarah

```sh
bun run test:content:public
bun run test:cms:editor
```

Script pertama read-only pada database development lokal: proyeksi DTO seluruh fixture, filtering field internal, unit video, penolakan disabled/invalid reference, pagination lengkap tanpa duplikasi, cursor invalid/lama/lintas koleksi, koleksi kosong dan sanitasi error. Draft dikompilasi hanya di script pengujian untuk coverage seluruh blok; endpoint publik tidak menggunakan jalur ini.

Script editor memakai transaksi rollback: publish terverifikasi, baca release nyata dalam transaksi, buat draft yang berbeda dan buktikan respons publik tetap sama. Seluruh write pengujian di-rollback dan pointer/count diperiksa kembali. Script tidak memublikasikan fixture secara permanen atau merotasi credential.

HTTP lokal juga diperiksa untuk keenam endpoint, no-release 503, query invalid 400, namespace/koleksi tak dikenal 404, dan no-store. Respons sukses telah diuji pada reader transaksi dan response wrapper; HTTP 200 dengan publish permanen sengaja belum dilakukan. Full build dan review UI tetap dilakukan developer sesuai tahap berikutnya.
