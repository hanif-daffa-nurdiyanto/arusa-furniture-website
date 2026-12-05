const cmsSections = [
  { id: "overview", label: "Ringkasan", title: "Ruang untuk cerita yang baik.", description: "Kelola website, koleksi, dan cerita Arusa dari satu tempat.", icon: "overview" },
  { id: "home", label: "Halaman utama", title: "Halaman utama", description: "Susun section, gambar, dan koleksi yang menyambut pengunjung.", icon: "home", kind: "HOME" },
  { id: "products", label: "Product", title: "Koleksi product", description: "Setiap detail punya tempat. Kelola nama, harga, dan gambar product Anda.", icon: "products", kind: "PRODUCT" },
  { id: "stories", label: "Story", title: "Cerita dari Arusa", description: "Tulis cerita, bagikan inspirasi, dan kurasi gambar editorial Anda.", icon: "stories", kind: "STORY" },
  { id: "lookbooks", label: "Lookbook", title: "Ruang & inspirasi", description: "Rangkai product menjadi koleksi yang bercerita.", icon: "lookbooks", kind: "LOOKBOOK" },
  { id: "media", label: "Media", title: "Pustaka media", description: "Satu tempat untuk gambar dan video yang membentuk identitas Arusa.", icon: "media" },
  { id: "site", label: "Pengaturan website", title: "Pengaturan website", description: "Pilih bagian yang ingin diubah: nama brand, logo, menu, footer, atau SEO.", icon: "site", kind: "SITE" },
  { id: "publish", label: "Preview & publish", title: "Siap untuk dibagikan?", description: "Periksa draft tersimpan sebelum menerbitkan satu versi website.", icon: "publish" },
] as const;
type CmsSection = (typeof cmsSections)[number]["id"];
const sectionHref = (section: CmsSection) => section === "overview" ? "/admin" : `/admin/${section}`;
const isCmsSection = (value: string): value is CmsSection => cmsSections.some((section) => section.id === value);

export { cmsSections, sectionHref, isCmsSection };
export type { CmsSection };
