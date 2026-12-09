import { Suspense, type ReactNode } from "react";
import { PublicLayout } from "@/modules/site-pages";
import { PublicProviders } from "@/modules/site-pages/components/public-providers";

const Layout = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<p className="bg-arusa-linen p-8 text-arusa-stormy">Loading…</p>}><PublicProviders><PublicLayout>{children}</PublicLayout></PublicProviders></Suspense>
);

export { Layout as default };
