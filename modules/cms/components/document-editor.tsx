import { LookbookEditor } from "./lookbook-editor";
import type { CmsDocument, Json, Workspace } from "../types";
import { ContentFields } from "./content-fields";
import { documentTitle } from "./content-collection";
import { HomeSettingsEditor } from "./home-settings-editor";
import { SiteSettingsEditor } from "./site-settings-editor";

const DocumentEditor = ({ document, payload, workspace, dirty, onChange, onSave, onBack }: {
  document: CmsDocument; payload: Json; workspace: Workspace; dirty: boolean;
  onChange: (value: Json) => void; onSave: (status: "DRAFT" | "PUBLISHED") => void; onBack?: () => void;
}) => {
  const lookbook = document.kind === "LOOKBOOK";
  const home = document.kind === "HOME";
  const site = document.kind === "SITE";
  const record = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : null;
  const fields = record ? Object.entries(record).filter(([key]) => key !== "schemaVersion" && (document.kind === "PRODUCT" ? ["image", "price"].includes(key) : document.kind === "STORY" ? key === "image" : true)) : [];
  const shared = { documents: workspace.documents, media: workspace.media };
  return (
    <section className="space-y-6" aria-labelledby="editor-title">
      {onBack && <button type="button" onClick={onBack} className="text-sm text-cms-muted underline">Kembali ke daftar</button>}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cms-line pb-6"><div><h1 id="editor-title" className="font-arusa-display text-4xl">{home ? "Home" : site ? "Identitas, menu & footer" : documentTitle(document)}</h1><p className="mt-3 text-sm text-cms-muted">{dirty ? "Perubahan belum disimpan" : document.status === "PUBLISHED" ? "Published" : "Draft"}</p></div><div className="flex flex-wrap gap-3"><button type="button" className="cms-button-secondary" disabled={!dirty && document.status === "DRAFT"} onClick={() => onSave("DRAFT")}>Save as Draft</button><button type="button" className="cms-button" disabled={!dirty && document.status === "PUBLISHED"} onClick={() => onSave("PUBLISHED")}>Publish</button></div></div>
      {lookbook && <LookbookEditor payload={payload} workspace={workspace} onChange={onChange} />}
      {!lookbook && <div className="cms-panel min-w-0 space-y-6 p-5 sm:p-7">
        {home && <HomeSettingsEditor payload={payload} workspace={workspace} onChange={onChange} />}
        {site && <SiteSettingsEditor payload={payload} workspace={workspace} onChange={onChange} />}
        {!home && !site && record && fields.map(([key, value]) => <ContentFields key={key} {...shared} label={key} path={`content.${key}`} value={value} onChange={(next) => onChange({ ...record, [key]: next })} />)}
      </div>}
    </section>
  );
};

export { DocumentEditor };
