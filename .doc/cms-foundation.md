# AR-10 — Fondasi database CMS

Status: schema, migration PostgreSQL dan validator draft tersedia. Login utama tetap menggunakan mekanisme yang dijelaskan di [admin-login.md](admin-login.md). Editor, media dan content preview/publish service kini tersedia pada AR-11, lihat [cms-editor.md](cms-editor.md). API konten publik AR-12 dan konsumsi release pada HOME AR-13 sudah tersedia; sebelum publish pertama HOME menampilkan landing starter dari konten publik repository.

## Model yang tersedia

- `Site`: singleton `arusa`, optimistic version dan pointer release publik nullable.
- `ContentDocument`: SITE/HOME/PRODUCT/LOOKBOOK/STORY, slug, legacyKey, draft pointer, version dan archive timestamp.
- `ContentRevision`: payload JSON v1, nomor revisi per dokumen, copyReviewed, author dan sealedAt.
- `RevisionReference`: referensi dari revisi ke revisi tertentu, field path dan urutan.
- `MediaAsset`: driver LOCAL/S3, IMAGE/VIDEO, status upload/ready/failed, key/checksum/metadata, trusted SVG seed dan archive timestamp.
- `RevisionMediaUsage`: referensi media per revisi/field/urutan. Crop/alt/decorative ada dalam payload usage.
- `ContentRelease` dan `ReleaseRevision`: snapshot publik, root SITE/HOME dan manifest relasional revisi yang dipin.
- `AuditEvent`: actor, action, target dan summary append-only, tanpa payload/secret.

Schema Prisma: `prisma/schema.prisma`. Migration additive `20261204070000_cms_foundation` dan `20261204071000_cms_seal_integrity` sudah diterapkan ke database lokal Arusa. Site sudah diinisialisasi dengan version 0/pointer null. Tidak ada fixture yang diimpor atau release yang dipublikasikan oleh tahap ini.

## Protokol transaksi yang wajib dipakai editor

1. Periksa sesi/membership lewat guard admin yang sudah ada.
2. Parse input melalui `modules/content` dan verifikasi jenis/ownership/keberadaan referensi dengan database.
3. Buat ContentRevision dengan sealedAt null dalam transaksi.
4. Isi RevisionReference dan RevisionMediaUsage dari payload tervalidasi. Target revision harus sudah sealed; media harus READY dan tidak diarsipkan.
5. Seal dengan update **hanya** sealedAt. Payload, copyReviewed dan author tidak dapat diedit setelah insert, termasuk sebelum seal. Perubahan isi/review membuat revisi baru.
6. Update draft pointer dokumen miliknya sendiri, memakai CAS expectedVersion dan increment version satu kali.
7. Buat AuditEvent dan commit. Deferred constraint menolak commit revisi yang masih terbuka.

Untuk release, buat snapshot terbuka, isi ReleaseRevision, seal lalu update Site memakai CAS expectedVersion/increment. Kedua root harus berjenis SITE/HOME, ada dalam manifest, dan seluruh closure referensi harus terdapat dalam manifest. Semua revisi harus sealed, copyReviewed=true dan dokumennya aktif. Semua media yang dipakai harus READY/aktif. Release terbuka tidak boleh menjadi pointer publik maupun bertahan melewati commit.

Rollback publikasi kelak mengganti pointer ke release yang sudah ada dan menaikkan Site.version; payload release tidak diedit. Service AR-11 wajib memvalidasi kembali media/revisi aktif pada rollback. Version pada Site adalah nomor mutation pointer, sedangkan versi ContentRelease adalah identitas snapshot; keduanya tidak harus sama setelah rollback.

## Constraint database

- SITE/HOME unik lintas slug; slug singleton wajib `site`/`home`.
- FK composite menjaga draft pointer tetap milik dokumen dan entry release menunjuk revisi dari document ID yang benar.
- JSON dasar wajib object dan schemaVersion 1; nilai missing/null ditolak secara eksplisit.
- Revision/release immutable; insert dengan sealedAt terisi ditolak agar validasi seal tidak dapat dilewati.
- Referensi dan penggunaan media tidak bisa ditambah/diubah/dihapus setelah revisi sealed; entry release juga dibekukan setelah seal. Guard mengunci parent saat menyusun child rows.
- Self-reference ditolak; sealing hanya dapat menunjuk target yang sudah sealed, sehingga revisi baru tidak membentuk cycle dengan revisi terbuka.
- Media READY wajib memiliki key final, checksum SHA-256 lowercase, MIME, bytes dan dimensi. Batas image 20 MiB/24 MP, MP4 50 MiB/60 detik. SVG hanya jika trustedSvg=true, yang kelak hanya ditetapkan seed internal.
- Metadata byte/identity media READY immutable; archive metadata tetap dapat diubah. FK membatasi penghapusan media/revisi yang dipakai.
- Audit tidak dapat diupdate/dihapus; summary tidak boleh kosong.

Constraint melindungi integritas struktural. PostgreSQL tidak membuktikan file storage benar-benar ada, payload cocok dengan schema Zod penuh, relasi hasil ekstraksi persis cocok dengan JSON, target kind sesuai field, atau snapshot merupakan DTO publik yang aman. Ini wajib dilakukan service berotorisasi pada AR-11/AR-12 sebelum database write/seal. Endpoint AR-11 kini memakai validator dan pemeriksaan graph tersebut; lihat cms-editor.md untuk status implementasi.

Trigger/check/partial index ditulis dalam SQL migration karena tidak semuanya dapat dinyatakan melalui Prisma schema. Pertahankan SQL ini pada migration berikutnya; jangan mengganti migration history dengan db push/reset. Perubahan schema perlu Prisma generate; restart dev server setelah regenerasi client jika instance client lama masih tersimpan oleh hot reload.

## Validator aplikasi

Public module `modules/content` mengekspos validator kind/createDocument/payload, crop, usage image, action, price dan HOME. Payload ketat untuk kelima kind dan sembilan blok HOME sudah tersedia. ID/type section unik, hero enabled pertama, CTA menuju section enabled, dan action brand-story memerlukan intro enabled.

Action kind brand-story mengacu pada dialog editorial intro yang sudah ada; bukan arbitrary script/HTML. Harga display dipertahankan; harga money memerlukan currency yang didukung runtime Intl. Penggantian sumber data tetap AR-13.

## Pemeriksaan terarah

```sh
bun run db:validate
bun run db:generate
bun run test:cms:foundation
```

Uji foundation dibatasi ke database lokal development Arusa. Uji memakai transaksi dan savepoint, memeriksa validator, immutable snapshots, FK, draft ownership, version increment, media READY, release closure/review, deferred seal dan audit append-only. Seluruh write uji di-rollback; tidak mengubah password/sesi admin atau meninggalkan dokumen/release contoh.

Hasil implementasi: 28 pemeriksaan lulus, TypeScript dan scoped ESLint lulus. Prisma Client membaca Site dengan pointer null dan tabel dokumen/release kosong. Halaman login tetap merespons HTTP 200. Tidak menjalankan full build, impor fixture atau publikasi.

## Berikutnya — AR-11

Editor admin menggunakan validator dan protokol transaksi ini, dengan guard di setiap query/mutation, pengelolaan media, import fixture idempotent, preview dan publish service. Serializer/API publik AR-12 sudah tersedia; adapter website AR-13 sudah memakai release CMS. Review AR-08 dan copy fixture tetap pending.
