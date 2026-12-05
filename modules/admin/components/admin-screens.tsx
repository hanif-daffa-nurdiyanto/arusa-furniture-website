
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import { headers } from "next/headers";
import { CmsWorkspace } from "@/modules/cms";
import type { CmsSection } from "@/modules/cms/navigation";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdmin } from "../server/admin-access";
import { AdminLoginForm } from "./admin-login-form";
import { AdminLogoutButton } from "./admin-logout-button";

const AdminLoginScreen = async () => {
  const admin = await getAdmin(await headers());
  if (admin) redirect("/admin");
  return (
    <main className="cms-admin grid min-h-screen bg-cms-paper text-cms-ink lg:grid-cols-2">
      <aside className="flex flex-col justify-between bg-cms-ink p-8 text-white sm:p-14"><Link href="/" className="self-start font-arusa-display text-5xl">arusa.</Link><div className="py-12 lg:py-20"><p className="mb-6 text-xs tracking-[0.22em] text-white/50 uppercase">Content studio</p><h1 className="max-w-lg font-arusa-display text-5xl leading-tight sm:text-6xl">A considered space.<br /><em className="text-[#d9c6af]">A lasting story.</em></h1><p className="mt-6 max-w-sm text-sm leading-7 text-white/65">Ruang untuk merangkai koleksi, cerita, dan setiap detail Arusa.</p></div><p className="hidden text-xs text-white/40 lg:block">Thoughtfully arranged.</p></aside>
      <section className="flex items-center justify-center p-7 sm:p-14"><div className="w-full max-w-sm space-y-8"><div><p className="mb-4 text-xs tracking-widest text-cms-accent uppercase">Arusa / Admin</p><h2 className="font-arusa-display text-4xl">Selamat datang kembali.</h2><p className="mt-3 text-sm leading-6 text-cms-muted">Masuk untuk mengelola konten website Anda.</p></div><AdminLoginForm /><Link href="/" className="inline-block text-sm text-cms-muted underline underline-offset-4"><ArrowIcon direction="left" /> Kembali ke website</Link></div></section>
    </main>
  );
};

const AdminDashboardScreen = async ({ section = "overview" }: { section?: CmsSection }) => {
  const admin = await getAdmin(await headers());
  if (!admin) redirect("/admin/login");
  return <CmsWorkspace key={section} section={section} adminName={admin.name} accountActions={<AdminLogoutButton />} />;
};

export { AdminLoginScreen, AdminDashboardScreen };
