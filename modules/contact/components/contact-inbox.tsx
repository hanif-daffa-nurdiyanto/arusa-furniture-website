"use client";

import { SiteText } from "@/shared/site/site-text";
import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, MailCheck, MailOpen } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { PageSkeleton } from "@/shared/ui/page-skeleton";
import { Pagination } from "@/shared/ui/pagination";
import { SiteDate } from "@/shared/site/site-date";
import { fetchContactInbox, updateMessageRead } from "../lib/contact-api";

const ContactInbox = () => {
  const [page, setPage] = useState(1);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["contact", "inbox", page], queryFn: ({ signal }) => fetchContactInbox(page, signal), placeholderData: keepPreviousData, retry: false });
  const update = useMutation({ mutationFn: updateMessageRead, onSuccess: () => client.invalidateQueries({ queryKey: ["contact", "inbox"] }) });
  return (
    <section className="cms-panel space-y-5 p-6">
      <div><h2 className="text-lg font-semibold"><SiteText text={"Pesan masuk"} /></h2><p role="status" className="mt-1 text-sm text-muted"><SiteText text={query.data ? `${query.data.total} pesan · ${query.data.unread} belum dibaca${query.isFetching ? " · Memperbarui…" : ""}` : "Memuat pesan…"} /></p></div>
      {query.isPending && <PageSkeleton />}
      {query.error && <div role="alert" className="space-y-3 text-sm text-destructive"><p><SiteText text={query.error.message} /></p><CmsButton variant="outline" onClick={() => query.refetch()}><SiteText text={"Coba kembali"} /></CmsButton></div>}
      {update.error && <p role="alert" className="text-sm text-destructive"><SiteText text={update.error.message} /></p>}
      {query.data?.items.length === 0 && <div className="rounded-lg border border-dashed border-border p-10 text-center"><Inbox size={28} className="mx-auto text-muted" aria-hidden="true" /><p className="mt-3 text-sm text-muted"><SiteText text={"Belum ada pesan pada halaman ini."} /></p></div>}
      <div className="space-y-3" aria-busy={query.isFetching}>
        {query.data?.items.map((item) => (
          <details key={item.id} className="rounded-lg border border-border p-4">
            <summary className="flex flex-wrap items-center gap-3 text-sm">
              <span className="min-w-0 flex-1"><span className="block font-medium [overflow-wrap:anywhere]">{item.name}</span><span className="mt-1 block text-xs text-muted [overflow-wrap:anywhere]">{item.email}</span></span>
              {!item.readAt && <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-primary"><SiteText text={"Baru"} /></span>}
              <time dateTime={item.createdAt} className="text-xs text-muted"><SiteDate value={item.createdAt} /></time>
            </summary>
            <div className="mt-4 space-y-4 border-t border-border pt-4">
              {item.company && <p className="text-sm text-muted"><SiteText text={"Perusahaan: "} />{item.company}</p>}
              <p className="text-sm leading-7 whitespace-pre-wrap [overflow-wrap:anywhere]">{item.message}</p>
              <div className="flex flex-wrap gap-2"><a href={`mailto:${item.email}`} className="cms-button cms-button-outline"><SiteText text={"Balas melalui email"} /></a>
                <CmsButton variant="outline" disabled={update.isPending || query.isPlaceholderData} onClick={() => update.mutate({ id: item.id, read: !item.readAt })}>
                  {item.readAt ? <MailOpen size={16} aria-hidden="true" /> : <MailCheck size={16} aria-hidden="true" />}<SiteText text={item.readAt ? "Tandai belum dibaca" : "Tandai sudah dibaca"} />
                </CmsButton>
              </div>
            </div>
          </details>
        ))}
      </div>
      {query.data && <Pagination label="Halaman pesan kontak" page={page} totalPages={Math.ceil(query.data.total / query.data.pageSize)} disabled={query.isPlaceholderData} onPageChange={setPage} />}
    </section>
  );
};

export { ContactInbox };
