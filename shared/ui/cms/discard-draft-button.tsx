"use client";

import { Trash2 } from "lucide-react";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { translate } from "@/shared/site/translate";
import { SiteText } from "@/shared/site/site-text";
import { CmsButton } from "./cms-button";

const DiscardDraftButton = ({ disabled, onDiscard }: { disabled: boolean; onDiscard: () => void }) => {
  const { settings } = useSiteSettings();
  return <CmsButton variant="outline" disabled={disabled} onClick={() => {
    if (window.confirm(translate("Hapus draft dan kembalikan ke publikasi terakhir?", settings.language))) onDiscard();
  }}><Trash2 size={16} aria-hidden="true" /><SiteText text="Hapus draft" /></CmsButton>;
};

export { DiscardDraftButton };
