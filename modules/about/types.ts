import type { RichDocument } from "@/shared/rich-text/types";

type AboutContent = { published?: { content: RichDocument; status: "PUBLISHED" } | null; content: RichDocument; version: number; status: "DRAFT" | "PUBLISHED" };

export type { AboutContent };
