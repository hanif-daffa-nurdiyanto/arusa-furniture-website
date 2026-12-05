"use client";
import { useId, useRef, useState } from "react";
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import type { HomePayload } from "@/modules/content/contracts";
import type { Json, Workspace } from "../types";
import { homeSectionInfo } from "../home-editor-config";
import { HomeEditorField } from "./home-editor-fields";

const HomeSettingsEditor = ({ payload, workspace, onChange }: { payload: Json; workspace: Workspace; onChange: (payload: Json) => void }) => {
  const value = payload as HomePayload;
  const [active, setActive] = useState(value.sections[0] ? `section:${value.sections[0].id}` : "layout");
  const navigation = useRef<HTMLDivElement>(null);
  const id = useId();
  const tabs = [{ key: "layout", label: "Urutan & tampilan" }, ...value.sections.map((section) => ({ key: `section:${section.id}`, label: homeSectionInfo[section.type].label }))];
  const currentKey = tabs.some((tab) => tab.key === active) ? active : "layout";
  const section = value.sections.find((item) => `section:${item.id}` === currentKey);
  const setVisible = (sectionId: string, enabled: boolean) => onChange({ ...value, sections: value.sections.map((item) => item.id === sectionId ? { ...item, enabled } : item) });
  const move = (index: number, step: number) => {
    if (value.sections[index]?.type === "hero" || !value.sections[index + step] || value.sections[index + step].type === "hero") return;
    const sections = [...value.sections]; [sections[index], sections[index + step]] = [sections[index + step], sections[index]];
    onChange({ ...value, sections });
  };
  const setField = (field: string, next: Json) => {
    if (!section) return;
    onChange({ ...value, sections: value.sections.map((item) => item.id === section.id ? { ...item, data: { ...item.data, [field]: next } } : item) });
  };
  const fields = Object.entries(section?.data ?? {}) as Array<[string, Json]>;
  const textKeys = ["heading", "title", "description", "eyebrow", "label", "placeholder", "buttonLabel", "mode", "cta"];
  const text = fields.filter(([key]) => textKeys.includes(key));
  const media = fields.filter(([key]) => !textKeys.includes(key));
  const renderFields = (items: Array<[string, Json]>) => items.map(([field, child]) => <HomeEditorField key={`${section!.id}-${field}`} sectionType={section!.type} field={field} value={child} onChange={(next) => setField(field, next)} workspace={workspace} sections={value.sections} />);
  return <div className="min-w-0 space-y-6">
    <div className="rounded-lg bg-cms-soft p-4 text-sm leading-6"><p className="font-medium">Pilih bagian, edit isinya, lalu simpan.</p><p className="mt-1 text-cms-muted">Pindah tab tidak membuang perubahan. Gunakan Simpan semua tab untuk menyimpan draft, lalu buka Preview & publish saat siap menerbitkan.</p></div>
    <div ref={navigation} role="tablist" aria-label="Bagian landing page" className="flex flex-wrap gap-2 border-b border-cms-line pb-5" onKeyDown={(event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      const buttons = [...navigation.current!.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      const index = buttons.indexOf(event.target as HTMLButtonElement); if (index < 0) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      setActive(tabs[next].key); buttons[next].focus();
    }}>{tabs.map((tab) => <button key={tab.key} id={`${id}-${tab.key}`} type="button" role="tab" aria-selected={currentKey === tab.key} aria-controls={`${id}-panel`} tabIndex={currentKey === tab.key ? 0 : -1} onClick={() => setActive(tab.key)} className={`rounded-lg px-4 py-2.5 text-sm ${currentKey === tab.key ? "bg-cms-ink text-white" : "bg-cms-soft text-cms-muted hover:text-cms-ink"}`}>{tab.label}</button>)}</div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${currentKey}`} tabIndex={0} className="space-y-6">
      {currentKey === "layout" && <><div><h3 className="font-arusa-display text-2xl">Urutan & tampilan bagian</h3><p className="mt-2 text-sm leading-6 text-cms-muted">Daftar ini mengikuti urutan landing page. Hero tetap menjadi pembuka. Bagian tersembunyi tetap bisa diedit.</p></div><div className="space-y-3">{value.sections.map((item, index) => <div key={item.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-cms-line p-4"><span className="text-xs text-cms-muted">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><button type="button" className="text-left text-sm font-medium underline-offset-4 hover:underline" onClick={() => setActive(`section:${item.id}`)}>{homeSectionInfo[item.type].label}</button><p className="mt-1 text-xs text-cms-muted">{item.enabled ? "Ditampilkan" : "Disembunyikan"}</p></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.enabled} disabled={item.type === "hero"} onChange={(event) => setVisible(item.id, event.target.checked)} className="size-4 accent-cms-accent" />Tampilkan</label><div className="flex gap-2"><button type="button" className="cms-button-secondary" disabled={item.type === "hero" || index === 0 || value.sections[index - 1]?.type === "hero"} aria-label={`Naikkan ${homeSectionInfo[item.type].label}`} onClick={() => move(index, -1)}><ArrowIcon direction="up" /></button><button type="button" className="cms-button-secondary" disabled={item.type === "hero" || index === value.sections.length - 1 || value.sections[index + 1]?.type === "hero"} aria-label={`Turunkan ${homeSectionInfo[item.type].label}`} onClick={() => move(index, 1)}><ArrowIcon direction="down" /></button></div></div>)}</div><p className="text-xs leading-6 text-cms-muted">Jika menyembunyikan bagian, periksa tombol serta menu yang masih menuju bagian tersebut sebelum publish.</p></>}
      {section && <><div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-arusa-display text-2xl">{homeSectionInfo[section.type].label}</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-cms-muted">{homeSectionInfo[section.type].description}</p></div><label className="flex items-center gap-2 rounded-lg bg-cms-soft px-3 py-2 text-sm"><input type="checkbox" checked={section.enabled} disabled={section.type === "hero"} onChange={(event) => setVisible(section.id, event.target.checked)} className="size-4 accent-cms-accent" />Tampilkan di website</label></div>{!section.enabled && <p className="rounded-lg bg-cms-soft p-4 text-sm text-cms-muted">Bagian ini sedang disembunyikan. Edit tetap bisa disimpan; aktifkan kembali agar masuk ke versi publish berikutnya.</p>}<div className={text.length > 0 && media.length > 0 ? "grid items-start gap-7 xl:grid-cols-2" : "space-y-6"}>{text.length > 0 && <div className="min-w-0 space-y-6">{renderFields(text)}</div>}{media.length > 0 && <div className="min-w-0 space-y-6">{renderFields(media)}</div>}</div></>}
    </div>
  </div>;
};
export { HomeSettingsEditor };
