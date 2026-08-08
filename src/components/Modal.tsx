"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  ouvert,
  onFermer,
  titre,
  children,
  taille = "md",
}: {
  ouvert: boolean;
  onFermer: () => void;
  titre: string;
  children: React.ReactNode;
  taille?: "sm" | "md" | "lg" | "xl";
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onFermer();
    }
    if (ouvert) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ouvert, onFermer]);

  if (!ouvert) return null;

  const largeur = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[taille];

  return (
    <div className="fixed inset-0 z-[90] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in no-print">
      <div className={cn("surface w-full rounded-2xl shadow-2xl border max-h-[90vh] overflow-y-auto", largeur)}>
        <div className="sticky top-0 surface flex items-center justify-between px-5 py-3.5 border-b z-10">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{titre}</h3>
          <button onClick={onFermer} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
