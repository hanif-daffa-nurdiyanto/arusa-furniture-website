"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteSection, SiteDiv } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { Images } from "lucide-react";
import { useId, useState } from "react";
import type { ProductImage } from "../types";

const ProductGallery = ({ slug, name, images }: { slug: string; name: string; images: ProductImage[] }) => {
  const id = useId();
  const [selectedId, setSelectedId] = useState(images[0]?.id);
  const selected = images.find((image) => image.id === selectedId) || images[0];
  const index = selected ? images.findIndex((image) => image.id === selected.id) : 0;

  if (!selected) return <div className="flex aspect-square flex-col items-center justify-center gap-3 text-muted"><Images size={32} aria-hidden="true" /><p className="text-sm"><SiteText text={"Gambar segera hadir"} /></p></div>;

  return (
    <SiteSection aria-label={`Galeri ${name}`} className="min-w-0 space-y-3">
      <div className="relative overflow-hidden bg-arusa-linen/40">
        <Image id={`${id}-main`} key={selected.id} src={`/api/products/${slug}/images/${selected.id}`}
          alt={selected.alt || name} width={1000} height={1000} unoptimized loading="eager"
          className="aspect-square w-full object-contain" />
        {images.length > 1 && <span aria-hidden="true" className="absolute right-3 bottom-3 rounded-md bg-surface/90 px-2.5 py-1 text-xs font-medium">{index + 1} / {images.length}</span>}
      </div>
      <p role="status" className="sr-only"><SiteText text={"Gambar "} />{index + 1}<SiteText text={" dari "} />{images.length}</p>
      {images.length > 1 && <SiteDiv role="group" aria-label="Pilih gambar produk" className="flex gap-3 overflow-x-auto p-1">
        {images.map((image, position) => (
          <SiteButton key={image.id} type="button" aria-label={`Lihat gambar ${position + 1}`} aria-pressed={selected.id === image.id}
            aria-controls={`${id}-main`} onClick={() => setSelectedId(image.id)}
            className={`size-18 shrink-0 overflow-hidden border-2 bg-surface transition-colors sm:size-20 ${selected.id === image.id ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/50"}`}>
            <Image src={`/api/products/${slug}/images/${image.id}`} alt="" width={100} height={100} unoptimized className="size-full object-cover" />
          </SiteButton>
        ))}
      </SiteDiv>}
    </SiteSection>
  );
};

export { ProductGallery };
