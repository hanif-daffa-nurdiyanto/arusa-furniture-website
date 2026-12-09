import { WorkspaceProvider } from "@/modules/backoffice/components/workspace-provider";
import { Suspense, type ReactNode } from "react";

const metadata = { title: "CMS", robots: { index: false, follow: false } };
const CmsLayout = ({ children }: { children: ReactNode }) => (
  <div className="cms-theme min-h-dvh bg-background text-foreground"><Suspense fallback={<p className="p-8">Memuat CMS…</p>}><WorkspaceProvider>{children}</WorkspaceProvider></Suspense></div>
);

export { metadata, CmsLayout as default };
