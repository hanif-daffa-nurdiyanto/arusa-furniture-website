"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const AdminLogoutButton = () => {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const logout = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!response.ok) throw new Error("Sign-out failed.");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
      setPending(false);
    }
  };
  return <div className="space-y-2"><button type="button" className="rounded-lg border border-current/20 px-4 py-2 text-sm" onClick={logout} disabled={pending}>{pending ? "Keluar…" : "Keluar"}</button>{error && <p role="alert" className="text-sm">{error}</p>}</div>;
};

export { AdminLogoutButton };
