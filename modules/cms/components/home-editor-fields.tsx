import Image from "next/image";
import type { HomePayload } from "@/modules/content/contracts";
import type { Json, Workspace } from "../types";
import { ContentFields } from "./content-fields";
import { homeImageLabels, homeSectionInfo } from "../home-editor-config";
import { HomeReferenceField } from "./home-reference-field";

type FieldProps = { value: Json; onChange: (value: Json) => void };
const HomeImageField = ({ value, onChange, workspace, label }: FieldProps & { workspace: Workspace; label: string }) => {
  const image = value as Record<string, Json>;
  const shared = { documents: workspace.documents, media: workspace.media };
  if (!image.desktop) return <ContentFields {...shared} value={value} onChange={onChange} label={label} />;
  return <section className="space-y-4 rounded-lg border border-cms-line p-4"><h4 className="font-medium">{label}</h4><ContentFields {...shared} value={image.desktop} label="desktop" onChange={(next) => onChange({ ...image, desktop: next })} /><details className="space-y-3"><summary className="cursor-pointer text-sm text-cms-accent">Gambar untuk ponsel</summary><p className="text-xs leading-6 text-cms-muted">Gunakan gambar desktop yang sama atau pilih gambar berbeda untuk layar kecil.</p><button type="button" className="cms-button-secondary" onClick={() => onChange({ ...image, mobile: structuredClone(image.desktop) })}>Samakan dengan desktop</button><ContentFields {...shared} value={image.mobile} label="mobile" onChange={(next) => onChange({ ...image, mobile: next })} /></details></section>;
};
const HomeHeadingField = ({ value, onChange, workspace }: FieldProps & { workspace: Workspace }) => {
  const parts = value as Array<{ text: string; italic: boolean }>;
  const updateText = (text: string) => {
    const next: Array<{ text: string; italic: boolean }> = []; let cursor = 0;
    for (const part of parts.filter((item) => item.italic && item.text.length > 0)) {
      const index = text.indexOf(part.text, cursor); if (index === -1) continue;
      if (index > cursor) next.push({ text: text.slice(cursor, index), italic: false });
      next.push({ text: part.text, italic: true }); cursor = index + part.text.length;
    }
    if (cursor < text.length || next.length === 0) next.push({ text: text.slice(cursor), italic: false });
    onChange(next);
  };
  return <div className="space-y-3"><label className="block space-y-2 text-sm"><span>Judul</span><textarea rows={3} maxLength={160} className="cms-input" value={parts.map((part) => part.text).join("")} onChange={(event) => updateText(event.target.value)} /></label><details className="space-y-3"><summary className="cursor-pointer text-xs text-cms-accent">Atur kata miring (opsional)</summary><ContentFields documents={workspace.documents} media={workspace.media} value={value} label="heading" onChange={onChange} /></details></div>;
};
const HomeActionField = ({ value, onChange, sections }: FieldProps & { sections: HomePayload["sections"] }) => {
  const action = value as { label: string; target: { kind: string; sectionId?: string; url?: string } };
  const target = action.target;
  const exists = sections.some((section) => section.id === target.sectionId);
  return <section className="space-y-4 rounded-lg border border-cms-line p-4"><h4 className="font-medium">Tombol pada bagian ini</h4><label className="block space-y-2 text-sm"><span>Teks tombol</span><input className="cms-input" value={action.label} maxLength={160} onChange={(event) => onChange({ ...action, label: event.target.value })} /></label><label className="block space-y-2 text-sm"><span>Saat diklik</span><select className="cms-input" value={target.kind} onChange={(event) => { const kind = event.target.value; onChange({ ...action, target: kind === "external" ? { kind, url: "https://" } : kind === "brand-story" ? { kind } : { kind: "section", sectionId: sections.find((section) => section.enabled)?.id ?? "home" } }); }}><option value="section">Pergi ke bagian lain di landing page</option><option value="external">Buka website lain</option><option value="brand-story">Buka cerita Tentang Arusa</option></select></label>{target.kind === "section" && <label className="block space-y-2 text-sm"><span>Bagian tujuan</span><select className="cms-input" value={target.sectionId ?? ""} onChange={(event) => onChange({ ...action, target: { kind: "section", sectionId: event.target.value } })}>{!exists && <option value={target.sectionId ?? ""}>Pilih bagian pengganti</option>}{sections.map((section) => <option key={section.id} value={section.id} disabled={!section.enabled}>{homeSectionInfo[section.type].label}{!section.enabled && " · disembunyikan"}</option>)}</select>{!sections.some((section) => section.id === target.sectionId && section.enabled) && <p className="text-xs text-red-800">Tujuan harus berupa bagian yang ditampilkan. Periksa tab Urutan & tampilan.</p>}</label>}{target.kind === "external" && <label className="block space-y-2 text-sm"><span>Alamat website (https://…)</span><input type="url" className="cms-input" value={target.url ?? ""} onChange={(event) => onChange({ ...action, target: { kind: "external", url: event.target.value } })} /></label>}{target.kind === "brand-story" && !sections.some((section) => section.type === "intro" && section.enabled) && <p className="text-xs text-red-800">Aktifkan Tentang Arusa sebelum memakai tombol ini.</p>}</section>;
};
const HomeEditorField = ({ field, value, onChange, workspace, sections, sectionType }: FieldProps & { sectionType: HomePayload["sections"][number]["type"]; field: string; workspace: Workspace; sections: HomePayload["sections"] }) => {
  if (field === "heading") return <HomeHeadingField value={value} onChange={onChange} workspace={workspace} />;
  if (field === "cta") return <HomeActionField value={value} onChange={onChange} sections={sections} />;
  if (["image", "background"].includes(field)) return <HomeImageField value={value} onChange={onChange} workspace={workspace} label={field === "background" ? "Gambar latar" : "Gambar utama"} />;
  if (field === "images") return <div className="space-y-5"><h4 className="font-medium">Gambar pada bagian ini</h4>{Object.entries(value as Record<string, Json>).map(([slot, image]) => {
    const record = image as Record<string, Json>;
    const usage = (record.desktop ?? record) as Record<string, Json>;
    return <details key={slot} className="space-y-3 rounded-lg border border-cms-line p-4"><summary className="flex cursor-pointer items-center gap-3 text-sm font-medium">{typeof usage.mediaId === "string" && <Image src={`/api/media/${usage.mediaId}`} alt="" width={56} height={44} unoptimized className="h-11 w-14 rounded bg-cms-soft object-cover" />}<span>{homeImageLabels[slot] ?? slot}</span><span className="ml-auto text-xs font-normal text-cms-accent">Edit gambar</span></summary><HomeImageField value={image} onChange={(next) => onChange({ ...(value as Record<string, Json>), [slot]: next })} workspace={workspace} label={homeImageLabels[slot] ?? slot} /></details>;
  })}</div>;
  if (field.endsWith("Ref") || field.endsWith("Refs")) {
    const kind = field.toLowerCase().includes("product") ? "PRODUCT" : field.toLowerCase().includes("lookbook") ? "LOOKBOOK" : "STORY";
    const multiple = field.endsWith("Refs");
    const lifestyle = sectionType === "lifestyle";
    return <section className="space-y-3"><h4 className="font-medium">{field === "featuredStoryRef" ? "Story utama" : kind === "PRODUCT" ? "Product yang ditampilkan" : kind === "LOOKBOOK" ? "Lookbook yang ditampilkan" : "Story tambahan"}</h4><HomeReferenceField value={value} onChange={onChange} kind={kind} multiple={multiple} min={kind === "PRODUCT" ? lifestyle ? 2 : 1 : 0} max={lifestyle ? 2 : 100} workspace={workspace} /></section>;
  }
  if (field === "video") return <ContentFields value={value} label="video" documents={workspace.documents} media={workspace.media} onChange={onChange} />;
  const labels: Record<string, string> = { title: "Judul bagian", description: "Deskripsi", eyebrow: "Kalimat pengantar", label: "Label kolom email", placeholder: "Contoh email pada kolom", buttonLabel: "Teks tombol kirim" };
  if (field === "mode") return <p className="rounded-lg bg-cms-soft p-4 text-sm text-cms-muted">Form newsletter masih demo. Email pengunjung tidak disimpan atau dikirim.</p>;
  const long = field === "description" || field === "eyebrow";
  return <label className="block space-y-2 text-sm"><span>{labels[field] ?? field}</span>{long ? <textarea rows={4} className="cms-input" maxLength={2000} value={String(value)} onChange={(event) => onChange(event.target.value)} /> : <input className="cms-input" maxLength={160} value={String(value)} onChange={(event) => onChange(event.target.value)} />}</label>;
};
export { HomeEditorField };
