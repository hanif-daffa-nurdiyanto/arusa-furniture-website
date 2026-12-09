const homeSectionInfo: Record<string, { label: string; description: string }> = {
  hero: { label: "Hero", description: "Bagian pembuka: judul besar, video latar, dan tombol utama." },
  intro: { label: "Tentang Arusa", description: "Perkenalan brand dengan teks dan enam gambar collage." },
  "featured-products": { label: "Product pilihan", description: "Pilih product yang ingin ditampilkan dan tentukan urutannya." },
  "product-highlight": { label: "Sorotan product", description: "Satu product unggulan dengan cerita. Gambar mengikuti cover dari galeri product." },
  lifestyle: { label: "Inspirasi ruang", description: "Gambar suasana dengan dua product yang ditampilkan di atasnya pada desktop." },
  lookbook: { label: "Lookbook", description: "Pilih lookbook yang sudah disimpan. Gambar, deskripsi, dan product mengikuti lookbook tersebut." },
  details: { label: "Detail desain", description: "Judul, cerita singkat, dan susunan foto detail furniture." },
  stories: { label: "Story", description: "Pilih satu story utama dan story tambahan yang ingin ditampilkan." },
  newsletter: { label: "Newsletter", description: "Teks dan gambar ajakan berlangganan. Form masih demo dan tidak menyimpan email." },
};
const homeImageLabels: Record<string, string> = { "top-center": "Atas tengah", "left-top": "Kiri atas", "left-bottom": "Kiri bawah", "right-top": "Kanan atas", "right-middle": "Kanan tengah", "bottom-right": "Kanan bawah", main: "Foto utama", secondaryTop: "Foto pendamping atas", secondaryBottom: "Foto pendamping bawah", panorama: "Foto lebar", inset: "Foto sisipan (desktop)" };
export { homeSectionInfo, homeImageLabels };
