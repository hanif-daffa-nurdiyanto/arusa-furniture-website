"use client";

import { ArrowIcon } from "@/shared/ui/arrow-icon";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const fieldClass = "min-h-11 w-full rounded-arusa-button border border-arusa-oyster bg-arusa-white px-4 py-3 text-arusa-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arusa-stormy";

const AdminLoginForm = () => {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email")).trim(), password: String(form.get("password")), rememberMe: false }),
      });
      if (!response.ok) {
        setError(response.status === 429 ? "Too many attempts. Please try again in a minute." : response.status >= 500 ? "Sign-in is temporarily unavailable. Please try again." : "Unable to sign in with these credentials.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6" aria-busy={pending}>
      <div className="space-y-2"><label htmlFor="admin-email" className="text-arusa-label uppercase">Email</label><input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254} className={fieldClass} disabled={pending} /></div>
      <div className="space-y-2"><label htmlFor="admin-password" className="text-arusa-label uppercase">Password</label><input id="admin-password" name="password" type="password" autoComplete="current-password" required maxLength={128} className={fieldClass} disabled={pending} /></div>
      <p role="alert" className="min-h-5 text-arusa-body">{error}</p>
      <button type="submit" className="cms-button w-full" disabled={pending}>{pending ? "Memproses…" : <>Masuk ke content studio <ArrowIcon /></>}</button>
    </form>
  );
};

export { AdminLoginForm };
