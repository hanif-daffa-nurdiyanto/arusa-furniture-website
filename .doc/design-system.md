# Arusa design system

Preview utama: `/design-system`. Alamat lama `/design-system/arusa` tetap tersedia.

## Fondasi terverifikasi

Sumber: file Figma Arusa, halaman FREE TEMPLATE. Nilai di bawah merupakan subset yang tersedia pada halaman tersebut, bukan klaim akses library lengkap berbayar.

| Token / pola | Nilai | Node Figma |
| --- | --- | --- |
| Stormy | `#323334` | `123:2769` |
| Oyster | `#DFDEDB` | `123:2773` |
| Linen | `#F8F4E7` | `123:2763` |
| White | `#FCFDFD` | `123:2762` |
| Hero desktop | Reckless Neue, 96px, 90%, −5% tracking | `123:2761` |
| Section desktop | Reckless Neue, 72px, 100%, −5% tracking | `123:2769` |
| Heading mobile / small | Reckless Neue, 36/42px, −2% tracking | `123:3036`, `123:3025` |
| Paragraph | Neue Montreal regular, 15/19px | `123:2772` |
| Label / action | Neue Montreal regular, 12/14px, +10% tracking | `123:2802` |
| Filled / outline | Radius 8px, padding 8px vertical / 36px horizontal, gap 8px | `123:2763`, `123:2773` |
| Text action | 36px horizontal padding, no vertical padding | `123:2802` |

Font files belum disediakan. CSS menyebut nama font asli tetapi browser menggunakan Georgia/Arial sampai font terdaftar melalui `next/font/local`. Regular dan italic Reckless Neue perlu file masing-masing; jangan menganggap italic sintetis sebagai kecocokan akhir. Tidak mengunduh font komersial dari sumber yang tidak jelas.

## Komponen publik

Import komponen dari `@/shared/ui`:

```tsx
import {
  ArusaButton,
  ArusaLink,
  ArusaHeading,
  ArusaParagraph,
  ArusaLabel,
  ArusaEmphasis,
} from "@/shared/ui";

const Example = () => (
  <section>
    <ArusaLabel>About Arusa</ArusaLabel>
    <ArusaHeading as="h2" size="section">
      Creating <ArusaEmphasis>perfect</ArusaEmphasis> lines
    </ArusaHeading>
    <ArusaParagraph>Timeless furniture, with natural fabrics.</ArusaParagraph>
    <ArusaLink href="/about" variant="outline">Read about us</ArusaLink>
    <ArusaButton type="submit" variant="filled">Submit</ArusaButton>
  </section>
);
```

- `ArusaHeading`: `as` menentukan level heading HTML; `size` menentukan ukuran visual (`hero`, `section`, `small`). Ukuran hero/section memakai 36/42px pada mobile; mulai `md` (768px) memakai 96/72px. Breakpoint ini keputusan implementasi di antara referensi 375px dan 1440px, bukan token Figma.
- `ArusaEmphasis`: regular pada mobile, italic pada desktop, sesuai dua heading yang terverifikasi.
- `ArusaButton`: aksi dengan atribut native, `type="button"` sebagai default, varian `filled`, `outline`, `text`, dan dukungan `disabled`. Event handler digunakan dari Client Component.
- `ArusaLink`: navigasi melalui Next Link; memakai tiga varian visual yang sama. Tidak menyediakan disabled link yang masih bisa diklik.
- Focus keyboard, underline hover dan opacity disabled merupakan tambahan implementasi web. Label status pada playground hanya mendemonstrasikan handler lokal; tidak mengirim request toko.
- Semua komponen menerima `className` untuk komposisi layout. Hindari kelas ukuran/warna yang bertabrakan dengan kelas varian.

Border outline dikompensasi dengan padding 7px / 35px agar geometri luar tetap setara dengan filled (30px tinggi). Lebar mengikuti label dan metrik font.

## Penggunaan berikutnya

Gunakan token `arusa-*` dan komponen di atas saat slicing HOME. Warna latar Stormy pada specimen hero hanya permukaan untuk memeriksa teks White; foto HOME belum menjadi bagian preview fondasi. Belum ada dasar untuk menambahkan input, modal, badge, atau varian lain tanpa referensi.

Jalankan `bun dev`, lalu periksa `/design-system` pada lebar 375px dan 1440px. Setelah file font asli tersedia, pasang melalui `next/font/local` dan bandingkan pemenggalan baris, ukuran tombol, serta regular/italic dengan Figma. Preview belum diklaim cocok secara visual sebelum langkah tersebut.
