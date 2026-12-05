import type { Metadata } from "next";
import type { ReactNode } from "react";

const metadata: Metadata = { title: "Arusa | Admin", robots: { index: false, follow: false } };
const AdminLayout = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen bg-arusa-white font-arusa-body text-arusa-body text-arusa-stormy">{children}</div>
);

export { metadata };
export default AdminLayout;
