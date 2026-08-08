"use client";

import { useMemo, useState } from "react";
import { Building2, UserRound } from "lucide-react";
import type { Ruban } from "@/lib/app-state";
import { FilterBar, type Filtres } from "@/components/FilterBar";
import { useEmployeesList } from "@/lib/hooks";
import { formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";
import { ChargementPlaceholder, EtatVide } from "@/components/tabs/OverviewTab";
import { exportUrl } from "@/lib/api-client";
import { Download } from "lucide-react";

export function PayrollTab({ ruban }: { ruban: Ruban }) {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const [filtres, setFiltres] = useState<Filtres>({ search: "", service: "", sexe: "", typeContrat: "" });
  const { data, chargement } = useEmployeesList({ categorie: ruban, pageSize: 5000, ...filtres });

  const totaux = useMemo(() => {
    return data.reduce(
      (acc, e) => {
        acc.brut += e.cotisations.salaireBrut;
        acc.cnssEmployeur += e.cotisations.cnssEmployeur;
        acc.cnamuEmployeur += e.cotisations.cnamuEmployeur;
        acc.chargesPatronales += e.cotisations.chargesPatronales;
        acc.coutTotalEmployeur += e.cotisations.coutTotalEmployeur;
        acc.cnssSalarie += e.cotisations.cnssSalarie;
        acc.cnamuSalarie += e.cotisations.cnamuSalarie;
        acc.iuts += e.cotisations.iuts;
        acc.effortPaix += e.cotisations.effortPaix;
        acc.totalRetenues += e.cotisations.totalRetenues;
        acc.netAPayer += e.cotisations.netAPayer;
        acc.annuelBrut += e.cotisations.salaireAnnuelBrut;
        acc.annuelNet += e.cotisations.netAnnuel;
        acc.annuelCoutEmployeur += e.cotisations.coutAnnuelEmployeur;
        return acc;
      },
      { brut: 0, cnssEmployeur: 0, cnamuEmployeur: 0, chargesPatronales: 0, coutTotalEmployeur: 0, cnssSalarie: 0, cnamuSalarie: 0, iuts: 0, effortPaix: 0, totalRetenues: 0, netAPayer: 0, annuelBrut: 0, annuelNet: 0, annuelCoutEmployeur: 0 }
    );
  }, [data]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterBar ruban={ruban} filtres={filtres} onChange={setFiltres} />
        <a
          href={exportUrl("excel", { categorie: ruban, ...filtres })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-medical-green-600 hover:bg-medical-green-700 text-white text-xs font-semibold px-3 py-2 shrink-0 mb-4"
        >
          <Download size={14} /> Export masse salariale
        </a>
      </div>

      {chargement ? (
        <ChargementPlaceholder />
      ) : data.length === 0 ? (
        <EtatVide ruban={ruban} />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="surface rounded-xl border shadow-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="rounded-lg bg-medical-blue-50 dark:bg-medical-blue-950/40 p-2 text-medical-blue-600 dark:text-medical-blue-400"><Building2 size={18} /></span>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">A. Montant supporté par l&apos;employeur</h3>
              </div>
              <LigneMontant label="CNSS employeur" valeur={totaux.cnssEmployeur} devise={devise} />
              <LigneMontant label="CNAMU employeur" valeur={totaux.cnamuEmployeur} devise={devise} />
              <LigneMontant label="Total charges patronales" valeur={totaux.chargesPatronales} devise={devise} accent />
              <LigneMontant label="Coût total employeur" valeur={totaux.coutTotalEmployeur} devise={devise} accent gros />
            </div>

            <div className="surface rounded-xl border shadow-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="rounded-lg bg-medical-green-50 dark:bg-medical-green-950/40 p-2 text-medical-green-600 dark:text-medical-green-400"><UserRound size={18} /></span>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">B. Montant supporté par le travailleur</h3>
              </div>
              <LigneMontant label="CNSS travailleur" valeur={totaux.cnssSalarie} devise={devise} />
              <LigneMontant label="CNAMU travailleur" valeur={totaux.cnamuSalarie} devise={devise} />
              <LigneMontant label="IUTS" valeur={totaux.iuts} devise={devise} />
              <LigneMontant label="Effort de paix" valeur={totaux.effortPaix} devise={devise} />
              <LigneMontant label="Total retenues" valeur={totaux.totalRetenues} devise={devise} accent />
              <LigneMontant label="Net à payer" valeur={totaux.netAPayer} devise={devise} accent gros />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface rounded-xl border shadow-card p-4">
              <p className="text-[11px] text-slate-400 mb-1">Salaire annuel brut</p>
              <p className="text-lg font-bold text-medical-blue-600">{formatMontant(totaux.annuelBrut, devise)}</p>
            </div>
            <div className="surface rounded-xl border shadow-card p-4">
              <p className="text-[11px] text-slate-400 mb-1">Net annuel</p>
              <p className="text-lg font-bold text-medical-green-600">{formatMontant(totaux.annuelNet, devise)}</p>
            </div>
            <div className="surface rounded-xl border shadow-card p-4">
              <p className="text-[11px] text-slate-400 mb-1">Coût annuel employeur</p>
              <p className="text-lg font-bold text-medical-orange-600">{formatMontant(totaux.annuelCoutEmployeur, devise)}</p>
            </div>
          </div>

          <div className="surface rounded-xl border shadow-card overflow-x-auto">
            <table className="w-full text-[11px] min-w-[1100px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60">
                  {["Nom", "Prénom", "Service", "Brut", "CNSS employeur", "CNAMU employeur", "Coût employeur", "CNSS travailleur", "CNAMU travailleur", "IUTS", "Effort paix", "Net à payer"].map((h) => (
                    <th key={h} className="px-2.5 py-2 text-left font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((e) => (
                  <tr key={e.id} className="border-t hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-2.5 py-1.5 font-medium">{e.nom}</td>
                    <td className="px-2.5 py-1.5">{e.prenom}</td>
                    <td className="px-2.5 py-1.5">{e.service}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.salaireBrut, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.cnssEmployeur, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.cnamuEmployeur, "")}</td>
                    <td className="px-2.5 py-1.5 font-semibold text-medical-orange-600">{formatMontant(e.cotisations.coutTotalEmployeur, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.cnssSalarie, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.cnamuSalarie, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.iuts, "")}</td>
                    <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.effortPaix, "")}</td>
                    <td className="px-2.5 py-1.5 font-semibold text-medical-green-600">{formatMontant(e.cotisations.netAPayer, "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function LigneMontant({ label, valeur, devise, accent, gros }: { label: string; valeur: number; devise: string; accent?: boolean; gros?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-2 ${accent ? "border-t mt-1 pt-2.5" : ""}`}>
      <span className={`text-xs ${accent ? "font-semibold text-slate-700 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>{label}</span>
      <span className={`${gros ? "text-base font-bold" : "text-sm font-semibold"} text-slate-800 dark:text-slate-100`}>{formatMontant(valeur, devise)}</span>
    </div>
  );
}
