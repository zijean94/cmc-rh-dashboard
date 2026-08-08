"use client";

import { cn } from "@/lib/utils";

const COULEURS = {
  bleu: "text-medical-blue-600 dark:text-medical-blue-400 bg-medical-blue-50 dark:bg-medical-blue-950/40",
  vert: "text-medical-green-600 dark:text-medical-green-400 bg-medical-green-50 dark:bg-medical-green-950/40",
  orange: "text-medical-orange-600 dark:text-medical-orange-400 bg-medical-orange-50 dark:bg-medical-orange-950/40",
  violet: "text-medical-violet-600 dark:text-medical-violet-400 bg-medical-violet-50 dark:bg-medical-violet-950/40",
  gris: "text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/60",
};

export function KpiCard({
  label,
  valeur,
  sousTexte,
  icon,
  couleur = "bleu",
  onClick,
}: {
  label: string;
  valeur: string | number;
  sousTexte?: string;
  icon?: React.ReactNode;
  couleur?: keyof typeof COULEURS;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "surface rounded-xl border shadow-card p-3.5 text-left transition-all w-full",
        onClick && "hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer",
        !onClick && "cursor-default"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">{label}</span>
        {icon && <span className={cn("rounded-lg p-1.5", COULEURS[couleur])}>{icon}</span>}
      </div>
      <div className="text-lg font-bold text-slate-800 dark:text-slate-100 truncate">{valeur}</div>
      {sousTexte && <div className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-0.5">{sousTexte}</div>}
    </button>
  );
}
