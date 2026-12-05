
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import type { ContentPayload } from "@/modules/content/contracts";

type SitePayload = Extract<ContentPayload, { locale: "en" }>;
type SiteAction = SitePayload["navigation"][number];
type SectionOption = { id: string; label: string; enabled: boolean };
const moveItem = <T,>(items: T[], index: number, step: number) => {
  const next = [...items];
  [next[index], next[index + step]] = [next[index + step], next[index]];
  return next;
};
const newSiteAction = (sections: SectionOption[]): SiteAction => ({ label: "", target: { kind: "section", sectionId: sections.find((section) => section.enabled)?.id ?? "home" } });
const SiteLinkEditor = ({ links, sections, onChange }: { links: SiteAction[]; sections: SectionOption[]; onChange: (links: SiteAction[]) => void }) => {
  const update = (index: number, action: SiteAction) => onChange(links.map((item, position) => position === index ? action : item));
  return (
    <div className="space-y-3">
      {links.map((action, index) => {
        const target = action.target;
        const selectedSection = target.kind === "section" && sections.find((section) => section.id === target.sectionId);
        const destination = target.kind === "external" ? target.url : target.kind === "brand-story" ? "Cerita brand (jendela pengenalan)" : selectedSection ? `${selectedSection.label}${selectedSection.enabled ? "" : " · disembunyikan"}` : "Bagian halaman tidak tersedia";
        return <details key={index} className="rounded-lg border border-cms-line bg-white">
          <summary className="cursor-pointer p-4"><span className="ml-2 text-sm font-medium">{action.label || `Tautan baru ${index + 1}`}</span><span className="mt-1 ml-6 block truncate text-xs text-cms-muted">{destination}</span></summary>
          <div className="space-y-4 border-t border-cms-line p-4">
            <label className="block space-y-2 text-sm"><span>Teks yang dilihat pengunjung</span><input className="cms-input" value={action.label} maxLength={160} placeholder="Contoh: Koleksi" onChange={(event) => update(index, { ...action, label: event.target.value })} /></label>
            <label className="block space-y-2 text-sm"><span>Saat tautan diklik</span><select className="cms-input" value={target.kind} onChange={(event) => { const kind = event.target.value; update(index, { ...action, target: kind === "external" ? { kind, url: "https://" } : kind === "brand-story" ? { kind } : newSiteAction(sections).target }); }}><option value="section">Pergi ke bagian halaman utama</option><option value="external">Buka website lain</option><option value="brand-story">Buka cerita brand</option></select></label>
            {target.kind === "section" && <label className="block space-y-2 text-sm"><span>Bagian yang dituju</span><select className="cms-input" value={target.sectionId} onChange={(event) => update(index, { ...action, target: { kind: "section", sectionId: event.target.value } })}>{!selectedSection && <option value={target.sectionId}>Tujuan lama tidak tersedia — pilih pengganti</option>}{sections.map((section) => <option key={section.id} value={section.id} disabled={!section.enabled}>{section.label}{!section.enabled && " · disembunyikan"}</option>)}</select>{(!selectedSection || !selectedSection.enabled) && <p className="text-xs text-red-800">Pilih bagian yang aktif, atau aktifkan kembali bagiannya di Halaman utama sebelum publish.</p>}</label>}
            {target.kind === "external" && <label className="block space-y-2 text-sm"><span>Alamat website</span><input type="url" className="cms-input" value={target.url} placeholder="https://contoh.com" onChange={(event) => update(index, { ...action, target: { kind: "external", url: event.target.value } })} /><span className="block text-xs text-cms-muted">Gunakan alamat lengkap yang diawali https://.</span></label>}
            {target.kind === "brand-story" && <p className="rounded-lg bg-cms-soft p-3 text-xs leading-6 text-cms-muted">Membuka cerita pengenalan Arusa. Bagian pengenalan brand harus aktif pada Halaman utama.</p>}
            <div className="flex flex-wrap items-center gap-2 border-t border-cms-line pt-4"><button type="button" className="cms-button-secondary" disabled={index === 0} aria-label={`Naikkan tautan ${index + 1}`} onClick={() => onChange(moveItem(links, index, -1))}><ArrowIcon direction="up" /> Naik</button><button type="button" className="cms-button-secondary" disabled={index === links.length - 1} aria-label={`Turunkan tautan ${index + 1}`} onClick={() => onChange(moveItem(links, index, 1))}><ArrowIcon direction="down" /> Turun</button><button type="button" className="ml-auto text-sm text-red-800 underline" onClick={() => onChange(links.filter((_, position) => position !== index))}>Hapus tautan</button></div>
          </div>
        </details>;
      })}
      {links.length === 0 && <p className="rounded-lg bg-cms-soft p-5 text-sm text-cms-muted">Belum ada tautan. Tambahkan untuk membantu pengunjung menjelajahi website.</p>}
      <button type="button" className="cms-button-secondary" disabled={links.length >= 30} onClick={() => onChange([...links, newSiteAction(sections)])}>+ Tambah tautan</button>
    </div>
  );
};
export { SiteLinkEditor, moveItem };
export type { SitePayload, SectionOption };
