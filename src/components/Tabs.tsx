"use client";

import { LayoutDashboard, BarChart3, CalendarRange, Wallet, BellRing, UserRoundX, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabKey = "vue" | "analyses" | "periode" | "masse" | "alertes" | "retraite" | "registre";

export const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "vue", label: "Vue d'ensemble", icon: <LayoutDashboard size={15} /> },
  { key: "analyses", label: "Analyses", icon: <BarChart3 size={15} /> },
  { key: "periode", label: "Par mois / année", icon: <CalendarRange size={15} /> },
  { key: "masse", label: "Masse salariale", icon: <Wallet size={15} /> },
  { key: "alertes", label: "Alertes & échéances", icon: <BellRing size={15} /> },
  { key: "retraite", label: "Départs à la retraite", icon: <UserRoundX size={15} /> },
  { key: "registre", label: "Registre du personnel", icon: <Table2 size={15} /> },
];

export function Tabs({ actif, onChange }: { actif: TabKey; onChange: (t: TabKey) => void }) {
  return (
    <div className="tabs-bar no-print border-b surface sticky top-[61px] z-30 overflow-x-auto">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 flex gap-1 min-w-max">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-3 text-[12.5px] font-medium border-b-2 transition-colors whitespace-nowrap",
              actif === t.key
                ? "border-medical-blue-600 text-medical-blue-700 dark:text-medical-blue-300"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
