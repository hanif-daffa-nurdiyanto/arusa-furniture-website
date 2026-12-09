"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteInput, SiteSelect } from "@/shared/site/localized-elements";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, ShieldCheck, Users, X } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { PageSkeleton } from "@/shared/ui/page-skeleton";
import { Pagination } from "@/shared/ui/pagination";
import { RequestError } from "@/shared/lib/request-error";
import { parseNewUser } from "../lib/user-validation";
import type { CmsUser, NewUserInput, UserList } from "../types";

const userRequest = async <T,>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(data?.error || "Permintaan pengguna gagal.", response.status, data?.fields);
  return data;
};
const emptyUser: NewUserInput = { name: "", email: "", password: "", role: "EDITOR" };
const UserManager = () => {
  const id = useId();
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState({ ...emptyUser });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const element = dialog.current; return () => element?.close(); }, []);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["cms", "users", page], queryFn: ({ signal }) => userRequest<UserList>(`/api/cms/users?page=${page}`, { signal }), retry: false, placeholderData: keepPreviousData });
  const create = useMutation({ mutationFn: (input: NewUserInput) => userRequest<CmsUser>("/api/cms/users", { method: "POST", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input) }), onSuccess: () => client.invalidateQueries({ queryKey: ["cms", "users"] }) });
  const update = useMutation({ mutationFn: (input: { id: string; role: CmsUser["role"]; isActive: boolean }) => userRequest(`/api/cms/users/${input.id}`, { method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input) }), onSuccess: () => client.invalidateQueries({ queryKey: ["cms", "users"] }) });

  return (
    <div>
      <CmsPageHeader title="Pengguna"><CmsButton onClick={() => { setDraft({ ...emptyUser }); setError(""); setFields({}); dialog.current?.showModal(); }}><Plus size={16} aria-hidden="true" /><SiteText text={"Tambah pengguna"} /></CmsButton></CmsPageHeader>
      <section className="cms-panel space-y-5 p-6">
        <div className="flex items-start gap-3"><Users size={22} className="text-primary" aria-hidden="true" /><div><h2 className="text-lg font-semibold"><SiteText text={"Akses CMS"} /></h2><p className="mt-1 text-sm leading-6 text-muted"><SiteText text={"Admin mengelola pengguna dan pengaturan. Editor mengelola konten, media, dan inbox."} /></p></div></div>
        {query.isPending && <PageSkeleton />}
        {query.error && <p role="alert" className="text-sm text-destructive"><SiteText text={query.error.message} /></p>}
        {update.error && <p role="alert" className="text-sm text-destructive"><SiteText text={update.error.message} /></p>}
        <div className="space-y-3" aria-busy={query.isFetching}>
          {query.data?.items.map((user) => <div key={user.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-border p-4">
            <div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-sm font-medium">{user.name}{user.protected && <ShieldCheck size={15} className="shrink-0 text-primary" aria-label="Akun dilindungi" />}</p><p className="mt-1 text-xs break-all text-muted">{user.email}</p></div>
            <div className="w-28"><SiteSelect aria-label={`Peran ${user.name}`} value={user.role} disabled={user.protected || update.isPending || query.isPlaceholderData} onChange={(event) => update.mutate({ id: user.id, role: event.target.value as CmsUser["role"], isActive: user.isActive })}><option value="ADMIN"><SiteText text={"Admin"} /></option><option value="EDITOR"><SiteText text={"Editor"} /></option></SiteSelect></div>
            <CmsButton variant="outline" disabled={user.protected || update.isPending || query.isPlaceholderData} onClick={() => update.mutate({ id: user.id, role: user.role, isActive: !user.isActive })}><SiteText text={user.isActive ? "Nonaktifkan" : "Aktifkan"} /></CmsButton>
          </div>)}
        </div>
        {query.data && <Pagination label="Halaman pengguna" page={page} totalPages={Math.ceil(query.data.total / query.data.pageSize)} disabled={query.isPlaceholderData} onPageChange={setPage} />}
      </section>
      <dialog ref={dialog} aria-labelledby={`${id}-title`} onCancel={(event) => { if (create.isPending) event.preventDefault(); }} className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto border border-border bg-surface p-6 text-foreground backdrop:bg-black/40">
        <div className="mb-6 flex items-center justify-between"><h2 id={`${id}-title`} className="text-lg font-semibold"><SiteText text={"Tambah pengguna"} /></h2><CmsButton variant="ghost" icon disabled={create.isPending} aria-label="Tutup" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></CmsButton></div>
        <form noValidate className="space-y-4" onSubmit={async (event) => {
          event.preventDefault(); if (create.isPending) return; setError(""); setFields({});
          try { await create.mutateAsync(parseNewUser(draft)); setDraft({ ...emptyUser }); setPage(1); dialog.current?.close(); }
          catch (failure) { if (failure instanceof RequestError) { setFields(failure.fields); setError(failure.message); } else setError("Pengguna belum dibuat. Coba kembali."); }
        }}>
          {([{ key: "name", label: "Nama", type: "text", max: 100 }, { key: "email", label: "Email", type: "email", max: 254 }, { key: "password", label: "Password", type: "password", max: 128 }] as const).map(({ key, label, type, max }) => <div key={key}><label htmlFor={`${id}-${key}`} className="mb-2 block text-sm font-medium"><SiteText text={label} /> *</label><SiteInput id={`${id}-${key}`} type={type} autoComplete={key === "password" ? "new-password" : "off"} maxLength={max} required value={draft[key]} disabled={create.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))} aria-invalid={!!fields[key]} aria-describedby={fields[key] ? `${id}-${key}-error` : undefined} />{fields[key] && <p id={`${id}-${key}-error`} className="mt-1 text-sm text-destructive"><SiteText text={fields[key]} /></p>}</div>)}
          <div><label htmlFor={`${id}-role`} className="mb-2 block text-sm font-medium"><SiteText text={"Peran"} /></label><SiteSelect id={`${id}-role`} value={draft.role} disabled={create.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, role: event.target.value as NewUserInput["role"] }))}><option value="EDITOR"><SiteText text={"Editor"} /></option><option value="ADMIN"><SiteText text={"Admin"} /></option></SiteSelect></div>
          {error && <p role="alert" className="text-sm text-destructive"><SiteText text={error} /></p>}
          <CmsButton type="submit" disabled={create.isPending} className="w-full"><SiteText text={create.isPending ? "Membuat…" : "Buat pengguna"} /></CmsButton>
        </form>
      </dialog>
    </div>
  );
};

export { UserManager };
