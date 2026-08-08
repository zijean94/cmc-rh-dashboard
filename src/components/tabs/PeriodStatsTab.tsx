"use client";

import { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import type { Ruban } from "@/lib/app-state";
import { fetchStats, type PeriodStat } from "@/lib/api-client";
import { ChartCard } from "@/components/charts/ChartCard";
import { formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";
import { Loader2 } from "lucide-react";

export function PeriodStatsTab({ ruban }: { ruban: Ruban }) {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const [mode, setMode] = useState<"mois" | "annee">("mois");
  const [annee, setAnnee] = useState(new Date().getFullYear());
  const [periods, setPeriods] = useState<PeriodStat[]>([]);
  const [commentaire, setCommentaire] = useState("");
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    setChargement(true);
    fetchStats({ categorie: ruban, mode, annee })
      .then((res) => {
        setPeriods(res.periods);
        setCommentaire(res.commentaire);
      })
      .finally(() => setChargement(false));
  }, [ruban, mode, annee]);

  const anneesDisponibles = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 8 }).map((_, i) => current - i);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          <button
            onClick={() => setMode("mois")}
            className={`px-3.5 py-2 text-xs font-semibold ${mode === "mois" ? "bg-medical-blue-600 text-white" : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"}`}
          >
            Par mois
          </button>
          <button
            onClick={() => setMode("annee")}
            className={`px-3.5 py-2 text-xs font-semibold ${mode === "annee" ? "bg-medical-blue-600 text-white" : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"}`}
          >
            Par année
          </button>
        </div>
        {mode === "mois" && (
          <select
            value={annee}
            onChange={(e) => setAnnee(Number(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
          >
            {anneesDisponibles.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        )}
        <span className="text-[11px] text-slate-400 italic">Les filtres temporels sont volontairement ignorés ici afin d&apos;afficher l&apos;évolution complète.</span>
      </div>

      {chargement ? (
        <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 className="animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard
              titre="Évolution des effectifs"
              commentaire={commentaire}
              enfant={
                <ResponsiveContainer>
                  <LineChart data={periods}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="libelle" tick={{ fontSize: 9.5 }} interval={mode === "mois" ? 0 : "preserveStartEnd"} angle={mode === "mois" ? -30 : 0} textAnchor={mode === "mois" ? "end" : "middle"} height={mode === "mois" ? 55 : 30} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="effectifActif" name="Effectif actif" stroke="#144EDE" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="entrees" name="Entrées" stroke="#0D9256" strokeWidth={2} dot={{ r: 2.5 }} />
                    <Line type="monotone" dataKey="sorties" name="Sorties" stroke="#DC2626" strokeWidth={2} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              }
            />
            <ChartCard
              titre="Évolution de la masse salariale"
              enfant={
                <ResponsiveContainer>
                  <LineChart data={periods}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="libelle" tick={{ fontSize: 9.5 }} interval={mode === "mois" ? 0 : "preserveStartEnd"} angle={mode === "mois" ? -30 : 0} textAnchor={mode === "mois" ? "end" : "middle"} height={mode === "mois" ? 55 : 30} />
                    <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatMontant(v, devise)} />
                    <Legend />
                    <Line type="monotone" dataKey="masseBrute" name="Masse brute" stroke="#144EDE" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="netAPayer" name="Net à payer" stroke="#0D9256" strokeWidth={2} dot={{ r: 2.5 }} />
                    <Line type="monotone" dataKey="coutEmployeur" name="Coût employeur" stroke="#EE5A07" strokeWidth={2} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              }
            />
          </div>

          <div className="surface rounded-xl border shadow-card overflow-x-auto">
            <table className="w-full text-[11.5px] min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60">
                  {["Période", "Effectif actif", "Entrées", "Sorties", "Masse brute", "Net à payer", "Coût employeur", "Âge moyen"].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 dark:text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((p) => (
                  <tr key={p.cle} className="border-t">
                    <td className="px-3 py-2 font-medium">{p.libelle}</td>
                    <td className="px-3 py-2">{p.effectifActif}</td>
                    <td className="px-3 py-2 text-medical-green-600">{p.entrees}</td>
                    <td className="px-3 py-2 text-red-500">{p.sorties}</td>
                    <td className="px-3 py-2">{formatMontant(p.masseBrute, devise)}</td>
                    <td className="px-3 py-2">{formatMontant(p.netAPayer, devise)}</td>
                    <td className="px-3 py-2">{formatMontant(p.coutEmployeur, devise)}</td>
                    <td className="px-3 py-2">{p.ageMoyen ?? "—"}</td>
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
