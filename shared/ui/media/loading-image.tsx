"use client";

import Image, { type ImageProps } from "next/image";
import { useCallback, useState, type CSSProperties } from "react";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { translate } from "@/shared/site/translate";

type LoadingImageProps = Omit<ImageProps, "src" | "fill"> & { src: string; naturalAspect?: boolean; alignment?: "left" | "center" | "right" };
const ImageFrame = ({ src, alt, width = 1200, height = 800, className = "", style, onLoad, onError, naturalAspect = false, alignment, ...props }: LoadingImageProps) => {
  const { settings } = useSiteSettings();
  const [state, setState] = useState<{ status: "loading" | "loaded" | "error"; ratio?: string }>({ status: "loading" });
  const loaded = useCallback((image: HTMLImageElement) => {
    setState((previous) => previous.status === "loaded" ? previous : { status: "loaded", ...(naturalAspect && { ratio: `${image.naturalWidth} / ${image.naturalHeight}` }) });
  }, [naturalAspect]);
  const imageRef = useCallback((image: HTMLImageElement | null) => { if (image?.complete && image.naturalWidth > 0) loaded(image); }, [loaded]);
  return <span className={`image-frame ${className}`} data-state={state.status} data-align={alignment} aria-busy={state.status === "loading"}
    role={state.status === "error" && alt ? "img" : undefined} aria-label={state.status === "error" && alt ? `${alt}: ${translate("Gambar gagal dimuat", settings.language)}` : undefined}
    style={{ "--image-frame-ratio": state.ratio || `${width} / ${height}`, ...style } as CSSProperties}>
    <Image {...props} ref={imageRef} src={src} alt={alt} fill sizes={props.sizes || "100vw"} aria-hidden={state.status === "error" || undefined}
      className="image-frame-content" onLoad={(event) => { loaded(event.currentTarget); onLoad?.(event); }} onError={(event) => { setState({ status: "error" }); onError?.(event); }} />
    <span className="image-skeleton" aria-hidden="true"><span className="image-placeholder-icon" /></span>
  </span>;
};
const LoadingImage = (props: LoadingImageProps) => <ImageFrame key={props.src} {...props} />;
export { LoadingImage };
