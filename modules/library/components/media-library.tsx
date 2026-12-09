"use client";

import { SiteText } from "@/shared/site/site-text";
import { MediaBrowser } from "./media-browser";
import { MediaUpload } from "./media-upload";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";

const MediaLibrary = () => (
  <div>
    <CmsPageHeader title="Media" description="Kelola gambar untuk konten website Anda." />
    <div className="space-y-6">
      <MediaUpload />
      <section className="cms-panel p-6"><h2 className="mb-5 text-lg font-semibold"><SiteText text={"Media library"} /></h2><MediaBrowser mode="manage" /></section>
    </div>
  </div>
);

export { MediaLibrary };
