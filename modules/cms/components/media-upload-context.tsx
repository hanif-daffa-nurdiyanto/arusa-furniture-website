"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { CmsMedia } from "../types";

type MediaUpload = (file: File, kind?: "IMAGE" | "VIDEO") => Promise<CmsMedia>;
const MediaUploadContext = createContext<{ upload: MediaUpload; busy: boolean } | null>(null);
const MediaUploadProvider = ({ upload, busy, children }: { upload: MediaUpload; busy: boolean; children: ReactNode }) => (
  <MediaUploadContext.Provider value={{ upload, busy }}>{children}</MediaUploadContext.Provider>
);
const useMediaUpload = () => useContext(MediaUploadContext);
export { MediaUploadProvider, useMediaUpload };
