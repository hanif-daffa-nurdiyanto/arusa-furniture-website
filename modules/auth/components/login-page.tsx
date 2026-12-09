import Link from "next/link";
import { SiteText } from "@/shared/site/site-text";
import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { redirect } from "next/navigation";
import { getCmsSession } from "../lib/session";
import { LoginForm } from "./login-form";

const LoginPage = async () => {
  const session = await getCmsSession();
  const settings = await getSiteSettings();
  if (session) redirect("/cms");

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <aside className="flex flex-col justify-between bg-cms-ink p-8 text-white sm:p-14">
        <Link href="/" className="font-arusa-display text-5xl">arusa.</Link>
        <div className="py-12 lg:py-20"><p className="mb-6 text-xs tracking-[0.22em] text-white/50 uppercase">Content studio</p><h1 className="max-w-lg font-arusa-display text-5xl leading-tight sm:text-6xl">A considered space.<br /><em className="text-arusa-oyster">A lasting story.</em></h1><p className="mt-6 max-w-sm text-sm leading-7 text-white/65">Ruang untuk merangkai koleksi, cerita, dan setiap detail Arusa.</p></div>
        <p className="hidden text-xs text-white/40 lg:block">Thoughtfully arranged.</p>
      </aside>
      <section className="flex items-center justify-center p-7 sm:p-14"><div className="w-full max-w-sm space-y-8"><div><p className="mb-4 text-xs tracking-widest text-muted">{settings.name} / CMS</p><h2 className="font-arusa-display text-4xl">Selamat datang kembali.</h2><p className="mt-3 text-sm leading-6 text-muted"><SiteText text="Masuk untuk mengelola konten situs." /></p></div><LoginForm /><Link href="/" className="inline-block text-sm text-muted underline underline-offset-4">Kembali ke website</Link></div></section>
    </main>
  );
};

export { LoginPage };
