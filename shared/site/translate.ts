import messages from "./messages-en.json";

const translate = (value: string | undefined, language: "id" | "en") => {
  if (!value || language === "id") return value;
  const core = value.trim().replace(/\s+/g, " ");
  const translated = (messages as Record<string, string>)[core];
  if (translated) return value.replace(value.trim(), translated);
  const patterns: [RegExp, string][] = [
    [/^(\d+) produk ditemukan$/, "$1 products found"], [/^(\d+) artikel$/, "$1 articles"], [/^(\d+) konten tersedia/, "$1 items available"],
    [/^(\d+) pesan · (\d+) belum dibaca/, "$1 messages · $2 unread"], [/Memperbarui(?:\.\.\.|…)/g, "Updating…"], [/^Memuat konten\.\.\.$/, "Loading content..."],
    [/^Ke halaman (\d+)$/, "Go to page $1"], [/^Halaman (\d+), saat ini$/, "Page $1, current"], [/^Lihat gambar (\d+)$/, "View image $1"],
    [/^Hapus filter /, "Remove filter "], [/^Buka filter, kategori /, "Open filters, category "], [/^Peran /, "Role for "], [/^Galeri \((\d+)\)$/, "Gallery ($1)"],
    [/^Edit /, "Edit "], [/^Lihat /, "View "], [/^Hapus /, "Delete "], [/^Publikasikan /, "Publish "], [/^Jadikan draft /, "Unpublish "],
    [/^Diedit /, "Edited "], [/^Selamat datang di /, "Welcome to "], [/^Mengirim gambar: /, "Sending image: "], [/^Memproses gambar…$/, "Processing image…"],
    [/^Galeri /, "Gallery for "], [/^Majukan /, "Move forward: "], [/^Mundurkan /, "Move back: "], [/^Perubahan belum disimpan/, "You have unsaved changes"],
  ];
  let result = value;
  for (const [pattern, replacement] of patterns) result = result.replace(pattern, replacement);
  const required = result.match(/^(.*?) wajib diisi, maksimal ([\d.]+) karakter\.$/);
  if (required) return `${(messages as Record<string, string>)[required[1]] || required[1]} is required, up to ${required[2]} characters.`;
  const limit = result.match(/^(.*?) maksimal ([\d.]+) karakter\.$/);
  if (limit) return `${(messages as Record<string, string>)[limit[1]] || limit[1]}: up to ${limit[2]} characters.`;
  return result;
};

export { translate };
