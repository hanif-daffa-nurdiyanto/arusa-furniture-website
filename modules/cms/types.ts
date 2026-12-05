import type { listWorkspace } from "./server/documents";

type Workspace = Awaited<ReturnType<typeof listWorkspace>>;
type CmsDocument = Workspace["documents"][number];
type CmsMedia = Workspace["media"][number];
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type { Workspace, CmsDocument, CmsMedia, Json };
