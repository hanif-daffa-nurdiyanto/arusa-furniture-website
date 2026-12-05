import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminDashboardScreen } from "@/modules/admin";
import { isCmsSection } from "@/modules/cms/navigation";

const AdminSection = async ({ params }: { params: Promise<{ section: string }> }) => {
  const { section } = await params;
  if (!isCmsSection(section) || section === "overview") notFound();
  return <AdminDashboardScreen section={section} />;
};
const AdminSectionPage = (props: { params: Promise<{ section: string }> }) => (
  <Suspense fallback={<p className="bg-cms-paper p-8 text-cms-ink">Memuat admin…</p>}><AdminSection {...props} /></Suspense>
);
export default AdminSectionPage;
