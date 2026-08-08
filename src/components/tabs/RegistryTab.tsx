"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, ArrowUpDown, Printer, FileDown, FileSpreadsheet, FileText } from "lucide-react";
import type { Ruban } from "@/lib/app-state";
import { FilterBar, type Filtres } from "@/components/FilterBar";
import { useEmployeesList } from "@/lib/hooks";
import { useAppState } from "@/lib/app-state";
import { formatDateFr, formatMontant } from "@/lib/dates";
import { deleteEmployeeApi, exportUrl } from "@/lib/api-client";
import { EmployeeFormModal } from "@/components/EmployeeFormModal";
import { LABEL_STATUT_CONTRAT } from "@/lib/export/excel-helpers";

const COLONNES: { cle: string; label: string }[] = [
  { cle: "numeroOrdre", label: "N°" },
  { cle: "nom", label: "Nom" },
  { cle: "prenom", label: "Prénom" },
  { cle: "service", label: "Service" },
  { cle: "fonction", label: "Fonction" },
  { cle: "typeContrat", label: "Contrat" },
  { cle: "dateDebut", label: "Début" },
  { cle: "dateFin", label: "Fin" },
  { cle: "salaireBrutMensuel", label: "Brut" },
];

const STATUT_STYLE: Record<string, string> = {
  en_cours: "bg-green-100 text-green-700",
  echeance_proche: "bg-orange-100 text-orange-700",
  expire: "bg-red-100 text-red-700",
  indetermine: "bg-slate-100 text-slate-500",
};

export function RegistryTab({ ruban }: { ruban: Ruban }) {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const pageSize = settings?.lignesParPage ?? 25;

  const [filtres, setFiltres] = useState<Filtres>({ search: "", service: "", sexe: "", typeContrat: "" });
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("numeroOrdre");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [modalOuvert, setModalOuvert] = useState(false);
  const [employeeEdite, setEmployeeEdite] = useState<string | null>(null);
  const [suppression, setSuppression] = useState<{ id: string; nom: string } | null>(null);

  const { data, total, chargement, recharger } = useEmployeesList({ categorie: ruban, page, pageSize, sortBy, sortDir, ...filtres });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function trier(cle: string) {
    if (sortBy === cle) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(cle);
      setSortDir("asc");
    }
  }

  function ouvrirAjout() {
    setEmployeeEdite(null);
    setModalOuvert(true);
  }
  function ouvrirEdition(id: string) {
    setEmployeeEdite(id);
    setModalOuvert(true);
  }

  async function confirmerSuppression() {
    if (!suppression) return;
    await deleteEmployeeApi(suppression.id);
    setSuppression(null);
    recharger();
  }

  return (
    <div className="space-y-4 print-area">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <FilterBar ruban={ruban} filtres={filtres} onChange={(f) => { setFiltres(f); setPage(1); }} />
        <div className="flex flex-wrap gap-1.5 mb-4">
          <button onClick={ouvrirAjout} className="inline-flex items-center gap-1.5 rounded-lg bg-medical-blue-600 hover:bg-medical-blue-700 text-white text-xs font-semibold px-3 py-2">
            <Plus size={14} /> Ajouter
          </button>
          <a href={exportUrl("excel", { categorie: ruban, ...filtres })} className="inline-flex items-center gap-1.5 rounded-lg bg-medical-green-600 hover:bg-medical-green-700 text-white text-xs font-semibold px-3 py-2">
            <FileSpreadsheet size={14} /> Excel
          </a>
          <a href={exportUrl("csv", { categorie: ruban, ...filtres })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-2">
            <FileDown size={14} /> CSV
          </a>
          <a href={exportUrl("pdf", { categorie: ruban, ...filtres })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-2">
            <FileText size={14} /> PDF
          </a>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold px-3 py-2">
            <Printer size={14} /> Imprimer
          </button>
        </div>
      </div>

      <div className="surface rounded-xl border shadow-card overflow-x-auto">
        <table className="w-full text-[11.5px] min-w-[980px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60">
              {COLONNES.map((c) => (
                <th key={c.cle} className="px-3 py-2.5 text-left font-semibold text-slate-500 dark:text-slate-400 select-none">
                  <button onClick={() => trier(c.cle)} className="flex items-center gap-1 hover:text-medical-blue-600">
                    {c.label} <ArrowUpDown size={10} className={sortBy === c.cle ? "text-medical-blue-600" : "opacity-30"} />
                  </button>
                </th>
              ))}
              <th className="px-3 py-2.5 text-left font-semibold text-slate-500 dark:text-slate-400">Statut</th>
              <th className="px-3 py-2.5 text-left font-semibold text-slate-500 dark:text-slate-400 no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {chargement ? (
              <tr><td colSpan={11} className="text-center py-10 text-slate-400">Chargement…</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={11} className="text-center py-10 text-slate-400">Aucun agent trouvé.</td></tr>
            ) : (
              data.map((e) => (
                <tr key={e.id} className="border-t hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2">{e.numeroOrdre}</td>
                  <td className="px-3 py-2 font-medium">{e.nom}</td>
                  <td className="px-3 py-2">{e.prenom}</td>
                  <td className="px-3 py-2">{e.service}</td>
                  <td className="px-3 py-2">{e.fonction}</td>
                  <td className="px-3 py-2">{e.typeContrat}</td>
                  <td className="px-3 py-2">{formatDateFr(e.dateDebut)}</td>
                  <td className="px-3 py-2">{e.typeContrat === "CDI" ? "—" : formatDateFr(e.dateFin ?? e.dateFinCalculee)}</td>
                  <td className="px-3 py-2">{formatMontant(e.cotisations.salaireBrut, devise)}</td>
                  <td className="px-3 py-2"><span className={`badge ${STATUT_STYLE[e.statutContrat] ?? ""}`}>{LABEL_STATUT_CONTRAT[e.statutContrat] ?? e.statutContrat}</span></td>
                  <td className="px-3 py-2 no-print">
                    <div className="flex gap-1">
                      <button onClick={() => ouvrirEdition(e.id)} className="rounded-md p-1.5 text-slate-400 hover:text-medical-blue-600 hover:bg-medical-blue-50 dark:hover:bg-medical-blue-950/40"><Pencil size={13} /></button>
                      <button onClick={() => setSuppression({ id: e.id, nom: `${e.nom} ${e.prenom}` })} className="rounded-md p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between no-print">
        <p className="text-[11px] text-slate-400">{total} agent(s) — page {page} / {totalPages}</p>
        <div className="flex gap-1.5">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border p-1.5 disabled:opacity-30"><ChevronLeft size={14} /></button>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border p-1.5 disabled:opacity-30"><ChevronRight size={14} /></button>
        </div>
      </div>

      <EmployeeFormModal ouvert={modalOuvert} onFermer={() => setModalOuvert(false)} employeeId={employeeEdite} ruban={ruban} onSaved={recharger} />

      {suppression && (
        <div className="fixed inset-0 z-[95] bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="surface rounded-xl border shadow-2xl p-5 max-w-sm w-full">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Confirmer la suppression</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Voulez-vous vraiment supprimer <strong>{suppression.nom}</strong> ? Cette action est irréversible et supprimera également son historique salarial.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setSuppression(null)} className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">Annuler</button>
              <button onClick={confirmerSuppression} className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 text-xs font-semibold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
