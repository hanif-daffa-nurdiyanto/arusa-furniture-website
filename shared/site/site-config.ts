import type { CSSProperties } from "react";

type SiteSettings = { name: string; language: "id" | "en"; theme: string; blogShowIndex: boolean; marketplaceEnabled: boolean; currency: string; version: number };
const DEFAULT_SITE: SiteSettings = { name: "Arusa", language: "id", theme: "arusa", blogShowIndex: true, marketplaceEnabled: true, currency: "IDR", version: 0 };
const CURRENCIES = ["IDR", "USD", "EUR", "SGD", "MYR", "AUD", "GBP", "JPY"] as const;
// Arusa has one fixed identity. Theme selection is intentionally unavailable.
const siteThemeStyle = (): CSSProperties => ({});

export { CURRENCIES, DEFAULT_SITE, siteThemeStyle };
export type { SiteSettings };
