"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton } from "@/shared/site/localized-elements";
const RetryError = ({ retry }: { retry: () => void }) => (
  <section role="alert" className="space-y-5 border border-border bg-surface p-8">
    <h1 className="text-2xl font-medium"><SiteText text={"Halaman belum dapat dimuat."} /></h1>
    <p className="text-muted"><SiteText text={"Silakan coba kembali beberapa saat lagi."} /></p>
    <SiteButton type="button" onClick={retry} className="bg-primary px-5 py-3 text-primary-foreground"><SiteText text={"Coba kembali"} /></SiteButton>
  </section>
);

export { RetryError };
