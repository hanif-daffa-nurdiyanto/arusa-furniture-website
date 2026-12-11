import Image from "next/image";

type ContentImageData = { src: string; alt: string; width?: number; height?: number; decorative?: boolean; crop?: { x: number; y: number; width: number; height: number } };
type ResponsiveContentImage = { desktop: ContentImageData; mobile: ContentImageData };
const ContentImage = ({ image, sizes, className = "", fit = "cover", unoptimized = false }: { image: ContentImageData | ResponsiveContentImage; sizes: string; className?: string; fit?: "cover" | "contain"; unoptimized?: boolean }) => {
  const render = (data: ContentImageData, visibility = "") => {
    const { crop, width, height } = data;
    const alt = data.decorative ? "" : data.alt;
    if (crop && width && height) return <svg viewBox={`${crop.x * width} ${crop.y * height} ${crop.width * width} ${crop.height * height}`} preserveAspectRatio={fit === "contain" ? "xMidYMid meet" : "xMidYMid slice"} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined} focusable="false" className={`absolute inset-0 size-full overflow-hidden ${visibility} ${className}`}><image href={data.src} width={width} height={height} /></svg>;
    return <Image src={data.src} alt={alt} fill sizes={sizes} unoptimized={unoptimized || data.src.startsWith("/api/media/") || data.src.startsWith("/api/products/") || data.src.startsWith("/api/blog/") || data.src.startsWith("/api/lookbooks/")} className={`${fit === "contain" ? "object-contain" : "object-cover"} ${visibility} ${className}`} />;
  };
  if ("desktop" in image) return <>{render(image.desktop, "hidden md:block")}{render(image.mobile, "md:hidden")}</>;
  return render(image);
};
export { ContentImage };
export type { ContentImageData, ResponsiveContentImage };
