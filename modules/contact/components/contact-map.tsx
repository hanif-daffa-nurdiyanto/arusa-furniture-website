import { SiteFrame } from "@/shared/site/localized-elements";
const ContactMap = ({ url, className = "" }: { url: string; className?: string }) => (
  <SiteFrame title="Lokasi kami di Google Maps" src={url} loading="lazy" allowFullScreen
    referrerPolicy="strict-origin-when-cross-origin" className={`h-72 w-full border-0 ${className}`} />
);

export { ContactMap };
