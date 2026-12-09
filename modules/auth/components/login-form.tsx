"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteInput } from "@/shared/site/localized-elements";
import { useActionState } from "react";
import { LockKeyhole, UserRound } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "../lib/auth-client";

const LoginForm = () => {
  const queryClient = useQueryClient();
  const [error, submit, pending] = useActionState(async (_previous: string, formData: FormData) => {
    try {
      const { error } = await authClient.signIn.email({
        email: String(formData.get("email") ?? "").trim().toLowerCase(),
        password: String(formData.get("password") ?? ""),
        rememberMe: false,
      });
      if (error) return "Login gagal. Periksa email dan password atau coba kembali nanti.";
      queryClient.clear();
      window.location.replace("/cms");
      return "";
    } catch {
      return "Tidak dapat terhubung. Silakan coba kembali.";
    }
  }, "");

  return (
    <form action={submit} className="space-y-5" aria-busy={pending}>
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm leading-none font-medium"><SiteText text={"Email"} /></label>
        <div className="relative"><UserRound size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <SiteInput id="email" name="email" type="email" autoComplete="username" placeholder="Masukkan email" required maxLength={254} disabled={pending} className="cms-input-icon" />
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm leading-none font-medium"><SiteText text={"Password"} /></label>
        <div className="relative"><LockKeyhole size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <SiteInput id="password" name="password" type="password" autoComplete="current-password" placeholder="Masukkan password" required maxLength={128} disabled={pending} className="cms-input-icon" />
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive"><SiteText text={error} /></p>}
      <CmsButton type="submit" disabled={pending} className="w-full"><SiteText text={pending ? "Memeriksa..." : "Masuk"} /></CmsButton>
    </form>
  );
};

export { LoginForm };
