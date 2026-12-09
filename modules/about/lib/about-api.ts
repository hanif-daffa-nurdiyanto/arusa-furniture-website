import { AboutError, parseAboutContent } from "./about-validation";
import type { AboutContent } from "../types";

const updateAboutContent = async (input: AboutContent): Promise<AboutContent> => {
  const response = await fetch("/api/cms/about", { method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input) });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new AboutError(result?.error || "Konten gagal disimpan.", response.status, result?.fields);
  return parseAboutContent(result);
};

export { updateAboutContent };
