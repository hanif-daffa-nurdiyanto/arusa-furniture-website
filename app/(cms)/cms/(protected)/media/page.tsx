import { Suspense } from "react";
import Link from "next/link";
import { MediaPage } from "@/modules/library";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const Page = () => (
  <><nav className="mb-6 flex gap-4 border-b border-border pb-4" aria-label="Media"><span aria-current="page">Gambar katalog & artikel</span><Link href="/cms/arusa-media" className="text-muted underline">Video, SVG & aset landing</Link></nav><Suspense fallback={<PageSkeleton />}><MediaPage /></Suspense></>
);

export { Page as default };
