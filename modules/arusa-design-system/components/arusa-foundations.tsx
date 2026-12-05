import { ArusaEmphasis, ArusaHeading, ArusaLink, ArusaParagraph } from "@/shared/ui";
import { colors, spacing, typography } from "../data/foundations";
import { ActionPlayground } from "./action-playground";

const ArusaFoundations = () => (
  <main className="min-h-screen bg-arusa-white font-arusa-body text-arusa-body text-arusa-stormy">
    <header className="border-b border-arusa-oyster px-4 py-9 sm:px-9">
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-6">
        <div className="space-y-4">
          <p className="text-arusa-label uppercase">Arusa / Foundations 01</p>
          <ArusaHeading as="h1" size="small">Design system</ArusaHeading>
          <p className="max-w-xl">Fondasi untuk slicing Arusa, diambil dari referensi desktop dan mobile.</p>
        </div>
        <a className="text-arusa-label underline underline-offset-4" href="https://www.figma.com/design/DdFyUOqx3b1egzOnpdprsS/ARUSA?node-id=123-2391">Lihat Figma</a>
      </div>
      <nav aria-label="Arusa foundations" className="mx-auto mt-9 flex max-w-6xl flex-wrap gap-6 text-arusa-label uppercase">
        {["Colors", "Typography", "Spacing", "Buttons", "Specimen"].map((label) => (
          <a key={label} href={`#arusa-${label.toLowerCase()}`} className="underline-offset-4 hover:underline">{label}</a>
        ))}
      </nav>
    </header>

    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-9">
      <aside className="border border-arusa-oyster p-6">
        <p>Font asli: Reckless Neue (regular dan italic) serta Neue Montreal regular.</p>
        <p className="mt-2">File font belum tersedia. Preview menggunakan Georgia dan Arial; bentuk huruf dan pemenggalan baris belum final.</p>
      </aside>

      <section id="arusa-colors" aria-labelledby="arusa-colors-title" className="scroll-mt-6 space-y-6">
        <h2 id="arusa-colors-title" className="text-arusa-label uppercase">01 / Colors</h2>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {colors.map((color) => (
            <div key={color.name} className="space-y-2">
              <div className={`h-28 border border-arusa-oyster ${color.className}`} />
              <p>{color.name}</p><code className="text-xs">{color.hex}</code>
            </div>
          ))}
        </div>
      </section>

      <section id="arusa-typography" aria-labelledby="arusa-typography-title" className="scroll-mt-6 space-y-6">
        <h2 id="arusa-typography-title" className="text-arusa-label uppercase">02 / Typography</h2>
        <div className="divide-y divide-arusa-oyster">
          {typography.map((type) => (
            <div key={type.name} className="space-y-4 py-6">
              <p>{type.name} · {type.detail}</p>
              <p className={`wrap-anywhere ${type.className}`}>{type.sample}</p>
              <code className="block wrap-anywhere text-xs">{type.className}</code>
            </div>
          ))}
        </div>
      </section>

      <section id="arusa-spacing" aria-labelledby="arusa-spacing-title" className="scroll-mt-6 space-y-6">
        <h2 id="arusa-spacing-title" className="text-arusa-label uppercase">03 / Spacing & shape</h2>
        <p>Nilai yang teramati: gap tombol 8px, gap konten 24/36/48px, padding tombol 8 × 36px dan radius 8px.</p>
        <div className="flex flex-wrap items-end gap-9">
          {spacing.map((value) => (
            <div key={value} className="space-y-2">
              <div className="bg-arusa-stormy" style={{ width: value, height: value }} />
              <p>{value}px</p>
            </div>
          ))}
        </div>
      </section>

      <section id="arusa-buttons" aria-labelledby="arusa-buttons-title" className="scroll-mt-6 space-y-6">
        <h2 id="arusa-buttons-title" className="text-arusa-label uppercase">04 / Buttons</h2>
        <p>Filled, outline dan text terverifikasi dari Figma. Focus, hover dan disabled ditambahkan untuk penggunaan web.</p>
        <ActionPlayground />
      </section>

      <section id="arusa-specimen" aria-labelledby="arusa-specimen-title" className="scroll-mt-6 space-y-12 border-t border-arusa-oyster pt-9">
        <h2 id="arusa-specimen-title" className="text-arusa-label uppercase">05 / Responsive specimens</h2>
        <p>Heading memakai 36/42px pada mobile, lalu 96px untuk hero dan 72px untuk section pada desktop. Breakpoint 768px adalah pilihan implementasi di antara dua ukuran referensi.</p>
        <div className="flex flex-col items-center gap-12 bg-arusa-stormy px-4 py-12 text-center text-arusa-white sm:px-9">
          <ArusaHeading as="h3" size="hero" className="w-full max-w-186.25">
            Seamless <ArusaEmphasis>furniture</ArusaEmphasis><br />with natural fabrics
          </ArusaHeading>
          <ArusaLink variant="filled" href="#arusa-buttons">Shop all</ArusaLink>
        </div>
        <p>Permukaan Stormy di atas dipakai untuk memeriksa teks White. Foto hero halaman HOME belum termasuk dalam preview fondasi ini.</p>
        <div className="flex flex-col items-center gap-6 pb-12 text-center">
          <div className="flex w-full max-w-137 flex-col items-center gap-9">
            <ArusaHeading as="h3">
              Creating <ArusaEmphasis>perfect</ArusaEmphasis><br />lines and imposing<br />presence
            </ArusaHeading>
            <ArusaParagraph className="max-w-126.5">Developed the concept of exclusivity, a Arusa features timeless furniture, with natural fabrics, curved lines, plenty of mirrors and classic design, which can be incorporated into any decor project. The pieces enchant for their sobriety, to last for generations, faithful to the shapes of each period, with a touch of the present.</ArusaParagraph>
          </div>
          <ArusaLink variant="outline" href="https://www.figma.com/design/DdFyUOqx3b1egzOnpdprsS/ARUSA?node-id=123-2769">Read about us</ArusaLink>
        </div>
      </section>
    </div>
  </main>
);

export { ArusaFoundations };
