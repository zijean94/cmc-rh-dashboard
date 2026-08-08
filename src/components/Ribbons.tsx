"use client";

import { Users, Briefcase, GraduationCap } from "lucide-react";
import type { Ruban } from "@/lib/app-state";
import { cn } from "@/lib/utils";

const RUBANS: { key: Ruban; label: string; icon: React.ReactNode; actif: string; inactif: string }[] = [
  {
    key: "salarie",
    label: "Personnel salarié (CDI / CDD)",
    icon: <Users size={16} />,
    actif: "bg-medical-blue-600 text-white border-medical-blue-600 shadow-card",
    inactif: "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-medical-blue-300",
  },
  {
    key: "prestataire",
    label: "Prestataires de services",
    icon: <Briefcase size={16} />,
    actif: "bg-medical-orange-600 text-white border-medical-orange-600 shadow-card",
    inactif: "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-medical-orange-300",
  },
  {
    key: "stagiaire",
    label: "Stagiaires",
    icon: <GraduationCap size={16} />,
    actif: "bg-medical-violet-600 text-white border-medical-violet-600 shadow-card",
    inactif: "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-medical-violet-300",
  },
];

export function Ribbons({ ruban, onChange }: { ruban: Ruban; onChange: (r: Ruban) => void }) {
  return (
    <div className="ribbons-bar no-print">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 pt-4 flex flex-col sm:flex-row sm:items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 shrink-0">Ruban actif :</span>
        <div className="flex flex-wrap gap-2">
          {RUBANS.map((r) => (
            <button
              key={r.key}
              onClick={() => onChange(r.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-xs sm:text-[13px] font-semibold transition-all",
                ruban === r.key ? r.actif : r.inactif
              )}
            >
              {r.icon}
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
