import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { cmsButtonClass } from "./cms-button";

type CmsPageHeaderProps = { title: string; description?: string; backHref?: string; children?: ReactNode };
const CmsPageHeader = ({ title, description, backHref, children }: CmsPageHeaderProps) => (
  <header className="sticky top-0 z-50 flex min-h-20 flex-wrap items-center justify-between gap-4 bg-background py-4">
    <div className="flex min-w-0 items-center gap-3">
      {backHref && <Link href={backHref} aria-label="Kembali ke daftar" className={cmsButtonClass("ghost", true)}><ArrowLeft size={20} /></Link>}
      <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight"><SiteText text={title} /></h1>
        {description && <p className="mt-1 text-sm text-muted"><SiteText text={description} /></p>}
      </div>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
);

export { CmsPageHeader };
