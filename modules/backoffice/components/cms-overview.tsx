import Link from "next/link";
import { requireCmsSession } from "@/modules/auth";
import { getDatabase } from "@/shared/server/database";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";

const CmsOverview = async () => {
  await requireCmsSession();
  const database = getDatabase();
  const [products, stories, lookbooks, media, inbox] = await Promise.all([
    database.product.count(), database.blog.count(),
    database.contentDocument.count({ where: { kind: "LOOKBOOK", archivedAt: null } }),
    database.mediaAsset.count({ where: { status: "READY", archivedAt: null } }),
    database.contactMessage.count({ where: { readAt: null } }),
  ]);
  const items = [
    { label: "Produk", count: products, href: "/cms/products" },
    { label: "Artikel", count: stories, href: "/cms/blog" },
    { label: "Lookbook", count: lookbooks, href: "/cms/lookbooks" },
    { label: "Aset landing", count: media, href: "/cms/arusa-media" },
    { label: "Pesan belum dibaca", count: inbox, href: "/cms/contact" },
  ];
  return (
    <div className="space-y-8">
      <CmsPageHeader title="Ruang untuk cerita yang baik." description="Kelola koleksi, cerita, dan setiap detail Arusa." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => <Link key={item.href} href={item.href} className="cms-panel space-y-4 p-6"><p className="text-sm text-muted">{item.label}</p><p className="font-arusa-display text-5xl">{item.count}</p><p className="text-xs text-muted">Kelola {item.label.toLowerCase()} →</p></Link>)}</div>
      <section className="rounded-xl bg-cms-ink p-8 text-arusa-white sm:p-10"><p className="text-xs tracking-[0.2em] uppercase">Your space, thoughtfully curated.</p><h2 className="mt-5 font-arusa-display text-4xl">Mulai dari detail.<br /><em>Hadirkan keseluruhan.</em></h2><p className="mt-5 max-w-lg text-sm leading-7 text-white/70">Edit konten melalui menu masing-masing. Save as Draft menyimpan perubahan; Publish menerbitkannya langsung dari editor.</p><Link href="/cms/landing-page" className="mt-6 inline-block rounded-lg border border-white/30 px-5 py-3 text-sm">Edit halaman utama →</Link></section>
    </div>
  );
};

export { CmsOverview };
