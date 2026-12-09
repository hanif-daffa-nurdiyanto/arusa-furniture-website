import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { LogoutButton } from "@/modules/auth/client";

const CmsMobileFooter = () => (
  <div className="mt-8 flex items-center gap-3 lg:hidden">
    <Link href="/" target="_blank" rel="noopener noreferrer" className="text-sm text-primary"><SiteText text={"Lihat situs"} /></Link>
    <LogoutButton />
  </div>
);

export { CmsMobileFooter };
