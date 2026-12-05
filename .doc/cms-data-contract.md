# AR-09 — Kontrak konten dan migrasi fixture

Kontrak v1 untuk AR-10–AR-13. Validator draft/schema database, CMS dan API publik sudah tersedia. Website publik sudah memakai reader release CMS melalui adapter AR-13; fixture dipertahankan hanya sebagai sumber seed. Rancangan penyimpanan/publikasi berada di [cms-architecture.md](cms-architecture.md).

## Aturan payload

- Payload dokumen memuat `schemaVersion: 1`; jenis dokumen menentukan schema Zod. Field tidak dikenal ditolak pada mutation admin.
- UUID digunakan untuk identity database. Slug lowercase kebab-case, panjang 1–120, unik per jenis dokumen. ID blok/anchor stabil dan unik dalam HOME.
- Heading/title 1–160 karakter; excerpt/paragraph maksimal 2.000 karakter per paragraph. Body awal berupa array paragraph, bukan arbitrary HTML/script.
- Teks ditampilkan melalui React escaping. Heading emphasis berupa segmen `{ text, italic }`, tidak menerima HTML dari CMS.
- Image/video merujuk media ID pada draft; serializer publik menghasilkan URL stabil dan dimensi dari media yang telah diverifikasi.
- URL CTA menggunakan target terstruktur: section ID yang ada atau HTTPS URL. Protokol javascript/data, path traversal dan redirect bebas ditolak. Resolver tidak mengambil isi URL eksternal.
- Alt wajib pada image informatif; decorative=true menghasilkan alt kosong. Crop normalized per viewport: `x,y >= 0`, `width,height > 0`, rectangle harus di dalam `[0,1]`. Figma transform diterjemahkan saat seed, bukan langsung dianggap koordinat crop identik.

## Tipe publik konseptual

```ts
type ImageDto = {
  src: string;
  width: number;
  height: number;
  alt: string;
  decorative: boolean;
  crop?: { x: number; y: number; width: number; height: number };
};
type ResponsiveImageDto = { desktop: ImageDto; mobile: ImageDto };
type HeadingDto = Array<{ text: string; italic: boolean }>;
type ActionDto = {
  label: string;
  target: { kind: "section"; sectionId: string } | { kind: "external"; url: string } | { kind: "brand-story" };
};
type PriceDto =
  | { kind: "display"; label: string }
  | { kind: "money"; amountMinor: number; currency: string };
type ProductDto = {
  id: string; slug: string; name: string; description: string;
  price: PriceDto; image: ImageDto;
};
type StoryDto = {
  id: string; slug: string; title: string; excerpt: string;
  body: string[]; image: ResponsiveImageDto;
};
type LookbookDto = {
  id: string; slug: string; title: string; description: string;
  image: ResponsiveImageDto;
  metadata: Array<{ label: string; value: string }>;
  productIds: string[];
};
type SectionEnvelope<K extends string, D> = {
  id: string; type: K; enabled: boolean; data: D;
};
```

Harga awal berjenis `display`: label `$4,990` dipertahankan tanpa mengarang USD atau currency lain. Untuk `money`, currency harus kode ISO 4217 yang dipilih admin dan amountMinor integer nonnegatif dalam rentang aman; adapter memformatnya sesuai locale. Tidak mengubah label display menjadi nominal secara otomatis. Tipe ini belum merupakan model transaksi toko.

`ResponsiveImageDto` mempertahankan art direction. Jika media desktop/mobile sama, URL dapat sama tetapi crop/alt/decorative tetap mengikuti usage. Field DTO dipilih eksplisit; storage credential/key internal, actor, membership, draft pointer, revision graph internal dan catatan editorial tidak diserialisasi.

## Blok HOME

`HomeDto.sections` adalah array ordered dari discriminated union berikut. Section disabled tidak dikirim ke publik; ID adalah anchor hasil validasi. Bagian draft tetap menyimpan enabled/order agar dapat diedit.

| Type | Field data wajib |
| --- | --- |
| `hero` | heading segments, video `{ src,width,height,durationSeconds,poster?:ResponsiveImageDto }`, CTA |
| `intro` | heading, description, CTA/editorial action, enam slot image bernama tetap |
| `featured-products` | title, productIds ordered, CTA |
| `product-highlight` | title, description, image responsive, target productId yang ada dalam release |
| `lifestyle` | image responsive, dua productIds untuk overlay desktop |
| `lookbook` | lookbookId, CTA; metadata dan daftar produk berasal dari LookbookDto |
| `details` | heading, eyebrow, description, main/secondaryTop/secondaryBottom/panorama/inset responsive usages; inset dapat tidak ditampilkan di mobile sesuai layout |
| `stories` | title, featuredStoryId, storyIds ordered |
| `newsletter` | heading, description, background responsive, label/placeholder/button; `mode: "demo"` pada v1 |

Satu field per tipe yang tidak ada pada desain tidak dibuat wajib tanpa kebutuhan. Asset inset yang tidak tampil di mobile disimpan sebagai desktop-only usage, bukan gambar mobile palsu. Caption/layout/color theme memakai enum variant yang dikenal frontend, tidak menerima CSS bebas.

`SiteContentDtoV1`:

```ts
type SiteContentDtoV1 = {
  schemaVersion: 1;
  release: { id: string; version: number; publishedAt: string };
  site: {
    name: string; locale: "en";
    seo: { title: string; description: string };
    logos: { header: ResponsiveImageDto; footer: ResponsiveImageDto };
    navigation: ActionDto[];
    footerGroups: Array<{ title: string; links: ActionDto[] }>;
  };
  home: { sections: HomeSectionDto[] };
  products: ProductDto[];
  lookbooks: LookbookDto[];
  stories: StoryDto[];
};
```

`HomeSectionDto` pada contoh merupakan union blok tabel di atas, yang dituliskan lengkap menjadi schema/types pada AR-10/AR-12. `release.id` dibuat saat publikasi, bukan field yang diedit admin. Manifest release berisi root site/home beserta transitive references yang dipilih; API koleksi hanya mengekspos entitas dalam snapshot tersebut.

## API publik v1 (terimplementasi)

| Endpoint | Respons |
| --- | --- |
| `GET /api/content/v1/home` | Envelope `{ schemaVersion, release, site, home, products, lookbooks, stories }` untuk render HOME dari satu snapshot |
| `GET /api/content/v1/products?limit=24&cursor=...` | Item publik dalam release aktif, cursor opaque yang terikat release ID dan urutan deterministik |
| `GET /api/content/v1/products/:slug` | Product publik dalam snapshot aktif atau 404 |
| `GET /api/content/v1/stories?limit=12&cursor=...` | Story publik dalam snapshot aktif |
| `GET /api/content/v1/stories/:slug` | Story publik dalam snapshot aktif atau 404 |
| `GET /api/content/v1/lookbooks/:slug` | Lookbook publik dengan referensi produk dari snapshot yang sama atau 404 |

Limit maksimum 100, limit/cursor invalid memberi 400. Cursor release lama setelah release berganti memberi 409 `CONTENT_VERSION_CHANGED` agar client mengambil halaman pertama lagi; tidak mencampur dua versi dalam satu daftar.

Error envelope: `{ error: { code, message } }`, tanpa stack trace atau payload draft. Belum ada release: 503 `CONTENT_NOT_PUBLISHED`. Database gagal: 503 `CONTENT_UNAVAILABLE`, bukan fallback diam-diam ke fixture/draft. Slug publik tidak ditemukan: 404 `CONTENT_NOT_FOUND`. Endpoint preview/admin berada di namespace admin dan tidak berbagi cache publik.

Untuk tahap awal API publik `Cache-Control: no-store`. Server Component storefront memanggil release reader server yang sama secara langsung, tidak melakukan HTTP ke API aplikasi sendiri. Pointer release dibaca uncached; kompilasi/DTO immutable dapat dimemoisasi berdasarkan release ID. Dengan demikian publishing tidak bergantung pada invalidasi tag untuk kebenaran. Preview selalu uncached. Cache CDN/tag tambahan merupakan optimasi setelah pengukuran, bukan prasyarat AR-13.

Jika invalidasi tag kelak ditambahkan: panduan Next.js **yang terpasang** menetapkan `updateTag` hanya dari Server Action; Route Handler memakai `revalidateTag` dengan argumen profil/expiry yang sesuai. Jangan memakai pola single-argument deprecated atau API versi lama. Rujukan lokal: `node_modules/next/dist/docs/app/api-reference/functions/updateTag.md` dan `revalidateTag.md`.

## Rancangan awal mutation admin

Bagian berikut merekam rancangan AR-09. Implementasi final (termasuk proxy upload dan selection root tanpa manifest client) dijelaskan di [cms-editor.md](cms-editor.md).

- Save document: `{ kind, documentId, expectedVersion, payload }` → draft revision ID dan versi document terbaru.
- Preview: `{ siteRevisionId, homeRevisionId, revisionManifest }` → DTO preview hanya untuk sesi admin, tidak ada public cache.
- Publish: `{ expectedSiteVersion, siteRevisionId, homeRevisionId, revisionManifest }` → release ID/version. Server tidak menerima URL media final atau public DTO dari client sebagai kebenaran.
- Archive: memerlukan expectedVersion; referensi dalam draft/published release ditampilkan, tidak cascade-delete media/revisi.
- Upload intent/finalize: dibatasi media service, tidak melewati guard admin.

Mutation tidak menerima `role`, actor ID, published timestamp, release number atau storage path dari form biasa. Nilai itu ditetapkan server. Konflik versi 409; schema invalid 422; tidak ada sesi 401; sesi tanpa membership 403. Rate limit 429 jika batas terlampaui.

## Migrasi fixture

| Sumber sekarang | Tujuan |
| --- | --- |
| Hero/header/copy/CTA yang masih hardcoded di home-page/header | Site + HOME hero/navigation draft |
| `home-content.ts` | HOME intro + featured references; document product per identity fixture |
| `lookbook-content.ts` | HOME highlight/lifestyle, Lookbook document dan product references |
| `editorial-content.ts` | HOME detail/newsletter, Story documents dan footer groups |
| Hardcoded detail assets dan layout usages | HOME details fields; geometry layout tetap di kode, crop per usage di data |
| `arusa-manifest.json` dan file lokal | MediaAsset + usage; provenance Figma/manual hanya admin metadata |

Langkah seed/migrasi:

1. Buat mapping key stabil per dokumen, misalnya `seed:product:featured/native-iron-chair`, dan per file media. Tambahkan `legacyKey` unik nullable pada ContentDocument/MediaAsset untuk idempotensi import.
2. Verifikasi file lokal dan checksum byte aktual, jangan memakai imageHash Figma sebagai checksum file hasil ekspor. Impor SVG hanya sebagai trusted seed dan pertahankan source dimensions.
3. Jangan deduplikasi product berdasarkan nama/gambar. Fixture featured, overlay dan lookbook dapat berbagi label atau foto tetapi memiliki harga berbeda. Simpan identity terpisah sampai editor memastikan data katalog yang benar.
4. Import media → product/story/lookbook revisions → HOME/site revisions → relasi. Seed menulis draft saja dan menghasilkan laporan old key/path → ID; tidak mengubah pointer release publik.
5. Semua copy sementara pada editorial dan ketidakcocokan label/foto/harga diberi `copyReviewed=false`. Editor meninjau; tidak auto-publish data contoh sebagai data katalog nyata.
6. Seed kedua melewati record yang sama; revisi yang sudah diedit admin tidak ditimpa. Perubahan sumber yang berbeda menjadi konflik/report untuk diputuskan, bukan overwrite otomatis.
7. Di AR-13, adapter memetakan ProductDto ke ProductCardData (`priceLabel`, src, alt), StoryDto ke StoryCard dan blok HOME ke komponen. Urutan/visibilitas berasal dari snapshot; layout tetap milik komponen.
8. Fixture tetap sebagai mode development eksplisit selama transisi. Production CMS mode tidak fallback ke fixture saat error atau belum publish. Uji satu release yang lengkap sebelum mengganti source runtime.

## Kriteria siap menuju AR-10

Rancangan baseline, inventaris, model, publish/preview, newsletter boundary dan kontrak/migrasi sudah terdokumentasi. Langkah berikutnya memasang versi dependency yang kompatibel, menulis schema/validator dan provisioning flow sesuai library versi tersebut. Kredensial, provider storage/database, bootstrap admin dan review konten/visual adalah pekerjaan nyata berikutnya; tidak diasumsikan selesai oleh dokumen ini.
