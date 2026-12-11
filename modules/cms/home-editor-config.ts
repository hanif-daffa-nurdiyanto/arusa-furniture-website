const homeSectionInfo: Record<string, { label: string; description: string }> = {
  hero: { label: "Hero", description: "Bagian pembuka: judul besar, video latar, dan tombol utama." },
  intro: { label: "Tentang Arusa", description: "Perkenalan brand dengan teks dan enam gambar collage." },
  "featured-products": { label: "Product pilihan", description: "Otomatis menampilkan 4 produk Published terbaru." },
  "product-highlight": { label: "Sorotan product", description: "Otomatis menampilkan produk Published terbaru beserta cover galerinya." },
  lifestyle: { label: "Inspirasi ruang", description: "Gambar suasana dengan 2 produk Published terbaru pada desktop." },
  lookbook: { label: "Lookbook", description: "Otomatis menampilkan lookbook Published terbaru dan maksimal 8 produk terbaru." },
  details: { label: "Detail desain", description: "Judul, cerita singkat, dan susunan foto detail furniture." },
  stories: { label: "Story", description: "Otomatis menampilkan 4 stories Published terbaru: 1 utama dan 3 pendamping." },
  newsletter: { label: "Newsletter", description: "Teks dan gambar ajakan berlangganan. Form masih demo dan tidak menyimpan email." },
};
const homeImageLabels: Record<string, string> = { "top-center": "Atas tengah", "left-top": "Kiri atas", "left-bottom": "Kiri bawah", "right-top": "Kanan atas", "right-middle": "Kanan tengah", "bottom-right": "Kanan bawah", main: "Foto utama", secondaryTop: "Foto pendamping atas", secondaryBottom: "Foto pendamping bawah", panorama: "Foto lebar", inset: "Foto sisipan (desktop)" };
export { homeSectionInfo, homeImageLabels };
