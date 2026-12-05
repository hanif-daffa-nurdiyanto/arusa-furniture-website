# Aset lokal Arusa — AR-03

Font ditunda sesuai instruksi pengguna. Aset bersumber dari file Figma Arusa, frame HOME `123:2752` dan 375 HOME `123:3022`.

## Hasil

- 32 dari 32 sumber gambar unik tersedia di `public/arusa/images`.
- Enam SVG navigasi dan logo tersedia di `public/arusa/vectors`.
- Manifest: `shared/assets/arusa-manifest.json`, mencatat image hash, path lokal, ukuran file asli, node sumber, viewport, geometri slot, crop transform dan filter.
- Sumber yang sama dipakai ulang lewat image hash; crop desktop dan mobile tetap dicatat terpisah.
- File asli dipertahankan. Optimasi penyajian dilakukan saat slicing; jangan menyamakan ukuran sumber dengan ukuran slot.

## Gambar

| Nama | Node sumber | Ukuran sumber | Path / status |
| --- | --- | --- | --- |
| intro-bottom-right | `123:2753` | 1964 × 1309 | /arusa/images/intro-bottom-right.png |
| newsletter-background | `123:2754` | 1964 × 1309 | /arusa/images/newsletter-background.png |
| lifestyle-background | `123:2756` | 1964 × 1309 | /arusa/images/lifestyle-background.png |
| native-light-chair-highlight | `123:2760` | 1964 × 1309 | /arusa/images/native-light-chair-highlight.png |
| intro-top-center | `123:2764` | 1964 × 1309 | /arusa/images/intro-top-center.png |
| intro-left-top | `123:2765` | 1964 × 1309 | /arusa/images/intro-left-top.png |
| intro-left-bottom | `123:2766` | 1964 × 1309 | /arusa/images/intro-left-bottom.png |
| intro-right-top | `123:2767` | 1964 × 1309 | /arusa/images/intro-right-top.png |
| intro-right-middle | `123:2768` | 1964 × 1309 | /arusa/images/intro-right-middle.png |
| featured-native-iron-chair | `123:2781` | 800 × 800 | /arusa/images/featured-native-iron-chair.png |
| featured-century-dashe | `123:2786` | 800 × 800 | /arusa/images/featured-century-dashe.png |
| featured-native-light-chair | `123:2791` | 800 × 800 | /arusa/images/featured-native-light-chair.png |
| featured-paola-wood-lamp | `123:2796` | 800 × 800 | /arusa/images/featured-paola-wood-lamp.png |
| lookbook-product-05 | `123:2806` | 960 × 960 | /arusa/images/lookbook-product-05.png |
| lookbook-product-06 | `123:2811` | 960 × 960 | /arusa/images/lookbook-product-06.png |
| lookbook-product-07 | `123:2816` | 864 × 864 | /arusa/images/lookbook-product-07.png |
| lookbook-product-08 | `123:2821` | 864 × 864 | /arusa/images/lookbook-product-08.png |
| iglenix-vase | `123:2841` | 960 × 960 | /arusa/images/iglenix-vase.png |
| atajux-lamp | `123:2847` | 960 × 960 | /arusa/images/atajux-lamp.png |
| lookbook-main | `123:2863` | 864 × 864 | /arusa/images/lookbook-main.png |
| lookbook-product-01 | `123:2880` | 960 × 960 | /arusa/images/lookbook-product-01.png |
| lookbook-product-02 | `123:2885` | 800 × 800 | /arusa/images/lookbook-product-02.png |
| lookbook-product-03 | `123:2890` | 800 × 800 | /arusa/images/lookbook-product-03.png |
| details-panorama | `123:2899` | 2250 × 1500 | /arusa/images/details-panorama.png |
| details-inset | `123:2910` | 1000 × 1500 | /arusa/images/details-inset.png |
| details-main | `123:2911` | 2250 × 1500 | /arusa/images/details-main.png |
| details-secondary-top | `123:2912` | 1000 × 1500 | /arusa/images/details-secondary-top.png |
| details-secondary-bottom | `123:2913` | 4096 × 2731 | /arusa/images/details-secondary-bottom.png |
| reader-story-feature | `123:2914` | 1964 × 1309 | /arusa/images/reader-story-feature.png |
| reader-story-02 | `123:2935` | 1964 × 1309 | /arusa/images/reader-story-02.png |
| reader-story-03 | `123:2941` | 1964 × 1309 | /arusa/images/reader-story-03.png |
| reader-story-mobile-feature | `201:3043` | 2254 × 1500 | /arusa/images/reader-story-mobile-feature.png |

## Vektor

| Nama | Node ekspor | Root SVG | Path |
| --- | --- | --- | --- |
| menu-desktop | `201:2959` | 27 × 11 | /arusa/vectors/menu-desktop.svg |
| logo-header-desktop | `201:2959` | 117.252 × 19 | /arusa/vectors/logo-header-desktop.svg |
| menu-mobile | `201:2938` | 27 × 11 | /arusa/vectors/menu-mobile.svg |
| logo-header-mobile | `201:2938` | 117.252 × 19 | /arusa/vectors/logo-header-mobile.svg |
| logo-footer-desktop | `201:3298` | 1359 × 220.218 | /arusa/vectors/logo-footer-desktop.svg |
| logo-footer-mobile | `201:3158` | 342.999 × 55.5809 | /arusa/vectors/logo-footer-mobile.svg |

Atribut width/height SVG asli dipertahankan. SVG navigasi diekspor dari frame navigasi yang berisi menu dan logo; nama file dibedakan berdasarkan geometri root. Jangan menggabungkan logo desktop/footer/mobile dengan ukuran yang berbeda tanpa memeriksa slot.

## Aset manual dan video

Pengguna menambahkan tiga gambar sumber tanpa crop: intro-bottom-right (1964 × 1309), lookbook-main (864 × 864) dan reader-story-02 (1964 × 1309). Ketiganya diperiksa secara visual dan format/dimensinya diverifikasi; manifest mempertahankan crop transform per slot desktop/mobile.

Video lokal `/arusa/videos/hero.mp4` tersedia: MP4, 1920 × 1080, durasi 15.015 detik. Sumber dipasok pengguna untuk hero desktop/mobile. Tidak ada poster terpisah.

## Batasan dan langkah berikutnya

- Semua 32 gambar, enam SVG dan satu video tersedia lokal. Font asli masih ditunda; Georgia/Arial tetap fallback.
- Request Figma lanjutan dihentikan setelah batas kuota MCP Starter; tidak ada request ulang pada saat menerima aset manual.
- Header/hero memakai logo/menu SVG lokal sesuai viewport dan hero.mp4. Dimensi logo 117.252 × 19 serta menu 27 × 11 dipertahankan pada ukuran render yang ditetapkan.
- Hero memakai object-cover dan brightness 75% mobile / 70% desktop sebagai pendekatan exposure Figma; crop dan tingkat gelap perlu dibandingkan di browser. Tinggi endpoint 701px mobile / 737px desktop mengikuti geometri video yang tercatat; heading mulai y=280/y=231.
- Video dekoratif muted/loop/playsInline, playback mengikuti reduced motion dan memiliki tombol play/pause. Tidak mengklaim adanya poster atau pengujian autoplay lintas browser.
- Gambar intro/lookbook/stories belum memiliki callsite pada tahap AR-04; penggunaannya berlanjut di task slicing terkait.
- HTTP HOME merespons 200 dan mengandung callsite hero/header/video. Browser otomatisasi tidak tersedia, sehingga render, menu keyboard, playback dan geometri 375px/1440px belum diuji langsung.
- File ekspor halaman utuh dan URL unduhan sementara tidak digunakan sebagai aset runtime.
