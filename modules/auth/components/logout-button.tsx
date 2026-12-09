"use client";

import { SiteText } from "@/shared/site/site-text";
import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "../lib/auth-client";
import { LogOut } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";

const LogoutButton = () => {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const logout = () => startTransition(async () => {
    setError("");
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setError("Gagal keluar. Coba kembali.");
        return;
      }
      queryClient.clear();
      window.location.replace("/cms/login");
    } catch {
      setError("Tidak dapat terhubung. Coba kembali.");
    }
  });

  return (
    <div>
      <CmsButton variant="ghost" onClick={logout} disabled={pending} className="w-full justify-start">
        <LogOut size={16} />
        <SiteText text={pending ? "Memproses…" : "Keluar"} />
      </CmsButton>
      {error && <p role="alert" className="mt-2 text-sm text-destructive"><SiteText text={error} /></p>}
    </div>
  );
};

export { LogoutButton };
