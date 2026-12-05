"use client";

import { useState } from "react";
import { ArusaButton, ArusaLink } from "@/shared/ui";

const ActionPlayground = () => {
  const [lastAction, setLastAction] = useState("Belum ada tombol yang ditekan.");

  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-3">
        {(["filled", "outline", "text"] as const).map((variant) => (
          <div key={variant} className="flex flex-col items-start gap-6 border border-arusa-oyster p-6">
            <p className="text-arusa-label uppercase">{variant}</p>
            <ArusaButton variant={variant} onClick={() => setLastAction(`Tombol ${variant} ditekan.`)}>Shop all</ArusaButton>
            <ArusaButton variant={variant} disabled>Shop all</ArusaButton>
            <ArusaLink variant={variant} href="#arusa-specimen">See specimen</ArusaLink>
          </div>
        ))}
      </div>
      <p role="status" className="min-h-5">{lastAction}</p>
      <p>Tombol menjalankan aksi; link melakukan navigasi. Gunakan Tab untuk memeriksa focus dan Enter atau Space untuk mengaktifkan tombol.</p>
    </div>
  );
};

export { ActionPlayground };
