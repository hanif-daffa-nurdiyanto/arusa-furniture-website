import Image from "next/image";
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import type { CmsDocument, Json, Workspace } from "../types";
import { documentTitle } from "./content-collection";

type Reference = { documentId: string; revisionId: string };
const HomeReferenceField = ({ value, kind, multiple = false, min = 0, max = 100, workspace, onChange }: { value: Json; kind: "PRODUCT" | "STORY" | "LOOKBOOK"; multiple?: boolean; min?: number; max?: number; workspace: Workspace; onChange: (value: Json) => void }) => {
  const refs = (multiple ? value : [value]) as Reference[];
  const options = workspace.documents.filter((doc) => doc.kind === kind && doc.draftRevisionId);
  const noun = kind === "PRODUCT" ? "product" : kind === "STORY" ? "story" : "lookbook";
  const commit = (next: Reference[]) => onChange(multiple ? next : next[0]);
  const cover = (document: CmsDocument) => {
    const payload = document.draftRevision?.payload as Record<string, Json> | undefined;
    const image = payload?.image as Record<string, Json> | undefined;
    const desktop = (image?.desktop ?? image) as Record<string, Json> | undefined;
    return typeof desktop?.mediaId === "string" ? desktop.mediaId : undefined;
  };
  return <div className="space-y-3">
    {refs.map((reference, index) => {
      const document = options.find((doc) => doc.id === reference.documentId);
      const oldRevision = document && document.draftRevisionId !== reference.revisionId;
      const mediaId = document && !oldRevision && cover(document);
      return <div key={index} className="rounded-lg border border-cms-line bg-white p-4"><div className="flex items-start gap-3">{mediaId && <Image src={`/api/media/${mediaId}`} width={72} height={72} unoptimized alt="" className="size-16 shrink-0 rounded bg-cms-soft object-contain" />}<div className="min-w-0 flex-1 space-y-2"><label className="block space-y-2 text-sm"><span>{multiple ? `${noun} ${index + 1}` : `Pilih ${noun}`}</span><select className="cms-input" value={reference.revisionId} onChange={(event) => { const selected = options.find((doc) => doc.draftRevisionId === event.target.value); if (selected) commit(refs.map((item, position) => position === index ? { documentId: selected.id, revisionId: selected.draftRevisionId! } : item)); }}><option value="" disabled>Pilih {noun} tersimpan</option>{oldRevision && <option value={reference.revisionId}>{documentTitle(document)} · versi lama terpilih</option>}{!document && reference.revisionId && <option value={reference.revisionId}>Pilihan lama tidak tersedia — pilih pengganti</option>}{options.map((doc) => <option key={doc.id} value={doc.draftRevisionId!} disabled={refs.some((item, position) => position !== index && item.documentId === doc.id)}>{documentTitle(doc)}{!doc.draftRevision?.copyReviewed && " · belum diperiksa"}</option>)}</select></label>{oldRevision && <p className="text-xs leading-5 text-cms-accent">Ada versi tersimpan yang lebih baru. Pilih nama kontennya lagi jika ingin memakai pembaruan tersebut.</p>}</div></div>{multiple && <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="cms-button-secondary" aria-label={`Naikkan ${noun} ${index + 1}`} disabled={index === 0} onClick={() => { const next = [...refs]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; commit(next); }}><ArrowIcon direction="up" /></button><button type="button" className="cms-button-secondary" aria-label={`Turunkan ${noun} ${index + 1}`} disabled={index === refs.length - 1} onClick={() => { const next = [...refs]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; commit(next); }}><ArrowIcon direction="down" /></button><button type="button" className="ml-auto text-sm text-red-800 underline disabled:opacity-40" disabled={refs.length <= min} onClick={() => commit(refs.filter((_, position) => position !== index))}>Hapus</button></div>}</div>;
    })}
    {multiple && refs.length < max && <button type="button" className="cms-button-secondary" disabled={!options.some((doc) => !refs.some((item) => item.documentId === doc.id))} onClick={() => { const document = options.find((doc) => !refs.some((item) => item.documentId === doc.id)); if (document) commit([...refs, { documentId: document.id, revisionId: document.draftRevisionId! }]); }}>+ Tambah {noun}</button>}
    <p className="text-xs leading-6 text-cms-muted">Edit isi {noun} melalui menu {kind === "PRODUCT" ? "Product" : kind === "STORY" ? "Story" : "Lookbook"}. Setelah disimpan, pilih versi terbaru di sini.</p>
  </div>;
};
export { HomeReferenceField };
