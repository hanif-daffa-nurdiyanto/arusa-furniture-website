import { CmsOverview } from "./cms-overview";
import { notFound, redirect } from "next/navigation";
import { requireAdminSession, requireCmsSession } from "@/modules/auth";
import { CmsWorkspace } from "@/modules/cms";
import type { CmsSection } from "@/modules/cms/navigation";

const sections: Record<string, CmsSection> = {
  "landing-page": "home", lookbooks: "lookbooks", site: "site",
  "landing-stories": "stories", "arusa-media": "media",
};
const CmsSectionPage = async ({ params }: { params: Promise<{ section: string }> }) => {
  await requireCmsSession();
  const { section } = await params;
  if (section === "landing-products") redirect("/cms/products");
  if (section === "overview") return <CmsOverview />;
  if (!Object.hasOwn(sections, section)) notFound();
  if (section === "site") await requireAdminSession();
  return <CmsWorkspace key={section} section={sections[section]} />;
};

export { CmsSectionPage };
