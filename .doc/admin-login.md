# Admin login — AR-10

Login: `/admin/login`. Dashboard awal: `/admin`. Akses menggunakan Better Auth 1.7.29, PostgreSQL dan Prisma 7.10.1. Adapter Better Auth belum mendukung API Prisma 8 saat implementasi; dependency dipin, bukan memakai latest tanpa pemeriksaan.

## Kredensial utama dari environment

`.env.local` sudah dibuat dan diabaikan Git. Koneksi memakai database lokal yang diberikan pengguna. ADMIN_PASSWORD dan BETTER_AUTH_SECRET dibuat acak dan tidak dicetak ke output; buka file lokal untuk melihat/menggantinya.

| Variable | Kegunaan |
| --- | --- |
| `DATABASE_URL` | PostgreSQL database khusus Arusa. Jangan memakai database aplikasi lain. |
| `BETTER_AUTH_URL` | Origin aplikasi, misalnya `http://localhost:3000`; production memakai HTTPS. |
| `BETTER_AUTH_SECRET` | Secret acak minimal 32 karakter; stabil antar restart. |
| `ADMIN_EMAIL` | Email admin utama; awal `admin@arusa.local`. |
| `ADMIN_NAME` | Nama tampilan admin. |
| `ADMIN_PASSWORD` | Password admin utama, 16–128 karakter. |

Environment ini server-only, tanpa prefix NEXT_PUBLIC. `.env.example` hanya template dan boleh di-commit; `.env.local` serta generated client tidak boleh di-commit.

Terapkan perubahan email/nama/password secara eksplisit:

```sh
bun run admin:sync
```

- Create awal membuat User, credential Account dan AdminMembership dengan bootstrapKey `primary` dalam satu transaksi.
- Perintah berikutnya mempertahankan user ID yang sama. Email milik akun lain ditolak, tidak diambil alih.
- Password sama tidak di-hash ulang atau mencabut sesi. Perubahan password/email mencabut seluruh sesi admin utama; login kembali memakai nilai baru.
- Membership yang sengaja dinonaktifkan tidak diaktifkan lagi diam-diam.
- Tidak ada registrasi publik atau bootstrap otomatis pada startup/request. Ubah env lalu jalankan sync; restart dev server bila mengubah konfigurasi koneksi/origin/secret yang dipakai runtime.
- `.env.local` menyimpan credential bootstrap; database hanya menyimpan hash password library. Jika ADMIN_PASSWORD dihapus setelah provisioning, login existing tetap berjalan tetapi sync berikutnya memerlukan nilai itu kembali.

## Instalasi pada checkout baru

```sh
bun install
# Buat .env.local dari .env.example lalu isi environment.
bun run db:generate
bun run db:validate
bun run db:migrate
bun run admin:sync
bun dev
```

Database tujuan harus sudah tersedia pada environment baru. Pada sesi implementasi ini target lokal telah diperiksa kosong, database disiapkan bila belum ada, migration `20261204060000_admin_auth` diterapkan dan admin utama disinkronkan. Perintah di atas tidak membuat database production otomatis.

Build script sekarang menjalankan Prisma generate sebelum Next build agar generated client tersedia. Versi Prisma dipin; jangan mengikuti pemberitahuan upgrade major tanpa memeriksa kompatibilitas adapter.

## Akses dan endpoint

- `/admin/login`: form email/password native, error generik dan status loading. Credential tidak diprefill ke HTML.
- `/admin`: halaman server memeriksa sesi serta membership aktif sebelum mengembalikan data. Dashboard kini memuat editor CMS AR-11.
- `POST /api/auth/sign-in/email` dan `POST /api/auth/sign-out`: handler native Better Auth.
- Endpoint auth HTTP lain ditutup, termasuk signup/password reset/update credential; perubahan admin utama saat ini melalui CLI sync.
- `GET /api/admin/me`: identitas sendiri hanya setelah sesi/membership valid, tanpa cache. Handler CMS berikutnya wajib memakai guard `getAdmin`, bukan hanya mengandalkan layout/middleware.
- Cookie memakai prefix `arusa-admin`, HttpOnly, sesi database delapan jam dan tanpa cookie session cache. Origin diverifikasi library; native rate limit signin lima percobaan per 60 detik disimpan ke database. Konfigurasi trusted proxy/IP deployment harus mengikuti infrastruktur yang dipakai agar header IP tidak berasal bebas dari client.
- Tidak ada provider email atau alur forgot password pada tahap ini. Pemulihan utama: ubah env dan jalankan sync; secret/session rotation mengikuti prosedur environment yang terdokumentasi.

## Validasi dan batasan

Lulus: schema validate/generate, migration lokal, bootstrap idempotent, login/logout, cookie HttpOnly, penolakan akun tanpa membership, signup 404, origin asing 403, rate limit 429 dan password rotation yang mencabut sesi. Password asli dari env dipulihkan setelah uji rotasi dan akun uji sementara dibersihkan.

Uji HTTP halaman login dan dashboard terautentikasi lulus; HTML dashboard tidak memuat password atau auth secret. Scoped lint dan TypeScript lulus. Browser otomatisasi tidak tersedia pada sesi sebelumnya sehingga interaksi visual/keyboard form belum diuji langsung. Tidak menjalankan full build atau merestart server pengguna.

Perintah uji terarah:

```sh
bun run test:admin:auth
```

Script membutuhkan server lokal berjalan serta env/database yang sudah disiapkan. Script sementara merotasi password admin utama lalu memulihkan nilai env, sehingga sesi admin yang ada akan dicabut. Script menolak NODE_ENV production, origin/database non-local dan database selain target development khusus Arusa. Jalankan hanya pada database development, bukan production.

Schema auth, rate limit dan membership tersedia. Pekerjaan berikutnya sudah menambah schema konten/revisi/release/media serta audit; lihat [cms-foundation.md](cms-foundation.md). Editor, media dan publish service kini tersedia; lihat [cms-editor.md](cms-editor.md). API konten publik dan source website tetap AR-12/AR-13.

Referensi: [adapter Prisma Better Auth](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/adapters/prisma.mdx), [integrasi Next.js](https://github.com/better-auth/better-auth/blob/main/docs/content/docs/integrations/next.mdx). Detail API Next dipandu dokumentasi versi terpasang di node_modules/next/dist/docs.
