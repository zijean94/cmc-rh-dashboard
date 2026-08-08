"use client";

import { Search } from "lucide-react";
import { useAppState, type Ruban } from "@/lib/app-state";

export interface Filtres {
  search: string;
  service: string;
  sexe: string;
  typeContrat: string;
}

const TYPES_PAR_RUBAN: Record<Ruban, string[]> = {
  salarie: ["CDI", "CDD"],
  prestataire: ["Prestation"],
  stagiaire: ["Stage"],
};

export function FilterBar({ ruban, filtres, onChange }: { ruban: Ruban; filtres: Filtres; onChange: (f: Filtres) => void }) {
  const { services } = useAppState();

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <div className="relative flex-1 min-w-[180px]">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={filtres.search}
          onChange={(e) => onChange({ ...filtres, search: e.target.value })}
          placeholder="Rechercher un agent, service, fonction…"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-medical-blue-400"
        />
      </div>
      <select
        value={filtres.service}
        onChange={(e) => onChange({ ...filtres, service: e.target.value })}
        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
      >
        <option value="">Tous les services</option>
        {services.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <select
        value={filtres.sexe}
        onChange={(e) => onChange({ ...filtres, sexe: e.target.value })}
        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
      >
        <option value="">Tous sexes</option>
        <option value="M">Hommes</option>
        <option value="F">Femmes</option>
      </select>
      <select
        value={filtres.typeContrat}
        onChange={(e) => onChange({ ...filtres, typeContrat: e.target.value })}
        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
      >
        <option value="">Tout type de contrat</option>
        {TYPES_PAR_RUBAN[ruban].map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
      {(filtres.search || filtres.service || filtres.sexe || filtres.typeContrat) && (
        <button
          onClick={() => onChange({ search: "", service: "", sexe: "", typeContrat: "" })}
          className="text-[11px] font-medium text-medical-blue-600 dark:text-medical-blue-400 hover:underline"
        >
          Réinitialiser
        </button>
      )}
    </div>
  );
}
