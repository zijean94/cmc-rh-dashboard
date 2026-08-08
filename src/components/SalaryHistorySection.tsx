"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Plus, Trash2, History, CalendarClock, Loader2 } from "lucide-react";
import { fetchSalaryHistory, saveSalaryHistoryEntry, deleteSalaryHistoryEntry } from "@/lib/api-client";
import { formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";
import { calculerCotisations } from "@/lib/payroll";

interface Entree {
  id: string;
  annee: number;
  salaireBrutMensuel: string;
  iutsMensuel: string;
  commentaire: string;
}

export function SalaryHistorySection({
  employeeId,
  typeContrat,
  salaireActuel,
  iutsActuel,
}: {
  employeeId: string;
  typeContrat: string;
  salaireActuel: number;
  iutsActuel: number;
}) {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const [entrees, setEntrees] = useState<Entree[]>([]);
  const [chargement, setChargement] = useState(true);
  const [formulaire, setFormulaire] = useState({ annee: new Date().getFullYear(), salaireBrutMensuel: salaireActuel, iutsMensuel: iutsActuel, commentaire: "" });
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  function charger() {
    setChargement(true);
    fetchSalaryHistory(employeeId)
      .then((res) => setEntrees(res.data as Entree[]))
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  async function soumettre() {
    setEnregistrement(true);
    setErreur(null);
    try {
      await saveSalaryHistoryEntry({ employeeId, ...formulaire });
      charger();
      setFormulaire({ annee: formulaire.annee - 1, salaireBrutMensuel: formulaire.salaireBrutMensuel, iutsMensuel: formulaire.iutsMensuel, commentaire: "" });
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur d'enregistrement");
    } finally {
      setEnregistrement(false);
    }
  }

  async function supprimer(id: string) {
    if (!confirm("Supprimer cette entrée de l'historique salarial ?")) return;
    await deleteSalaryHistoryEntry(id);
    charger();
  }

  function anneeMoins1() {
    if (!settings) return;
    if (entrees.length === 0) {
      setFormulaire({ annee: new Date().getFullYear() - 1, salaireBrutMensuel: salaireActuel, iutsMensuel: iutsActuel, commentaire: "" });
      return;
    }
    const trie = [...entrees].sort((a, b) => a.annee - b.annee);
    const plusAncienne = trie[0]!;
    const dernierConnu = trie[trie.length - 1]!;
    setFormulaire({
      annee: plusAncienne.annee - 1,
      salaireBrutMensuel: parseFloat(dernierConnu.salaireBrutMensuel),
      iutsMensuel: parseFloat(dernierConnu.iutsMensuel),
      commentaire: "",
    });
  }

  const trieAsc = [...entrees].sort((a, b) => a.annee - b.annee);
  const lignesAvecVariation = trieAsc.map((e, i) => {
    const brut = parseFloat(e.salaireBrutMensuel);
    const iuts = parseFloat(e.iutsMensuel);
    const precedent = i > 0 ? parseFloat(trieAsc[i - 1]!.salaireBrutMensuel) : null;
    const variationF = precedent !== null ? brut - precedent : null;
    const variationPct = precedent !== null && precedent !== 0 ? ((brut - precedent) / precedent) * 100 : null;
    const net = settings ? calculerCotisations(brut, iuts, typeContrat, settings).netAPayer : brut - iuts;
    return { ...e, brut, iuts, net, variationF, variationPct };
  });

  const chartData = lignesAvecVariation.map((l) => ({ annee: String(l.annee), brut: l.brut, net: l.net }));

  return (
    <div className="mt-6 border-t pt-5">
      <div className="flex items-center gap-2 mb-3">
        <History size={16} className="text-medical-blue-600" />
        <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">Évolution annuelle du salaire</h4>
      </div>

      {chargement ? (
        <div className="flex justify-center py-6 text-slate-400"><Loader2 className="animate-spin" size={18} /></div>
      ) : (
        <>
          {lignesAvecVariation.length > 0 && (
            <div className="overflow-x-auto rounded-lg border mb-3">
              <table className="w-full text-[11px] min-w-[560px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60">
                    {["Année", "Brut mensuel", "IUTS", "Net indicatif", "Variation FCFA", "Variation %", "Commentaire", ""].map((h) => (
                      <th key={h} className="px-2.5 py-1.5 text-left font-semibold text-slate-500 dark:text-slate-400">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lignesAvecVariation.map((l) => (
                    <tr key={l.id} className="border-t">
                      <td className="px-2.5 py-1.5 font-medium">{l.annee}</td>
                      <td className="px-2.5 py-1.5">{formatMontant(l.brut, devise)}</td>
                      <td className="px-2.5 py-1.5">{formatMontant(l.iuts, devise)}</td>
                      <td className="px-2.5 py-1.5">{formatMontant(l.net, devise)}</td>
                      <td className={`px-2.5 py-1.5 ${l.variationF && l.variationF > 0 ? "text-medical-green-600" : l.variationF && l.variationF < 0 ? "text-red-500" : ""}`}>
                        {l.variationF !== null ? `${l.variationF > 0 ? "+" : ""}${formatMontant(l.variationF, devise)}` : "—"}
                      </td>
                      <td className="px-2.5 py-1.5">{l.variationPct !== null ? `${l.variationPct > 0 ? "+" : ""}${l.variationPct.toFixed(1)} %` : "—"}</td>
                      <td className="px-2.5 py-1.5 text-slate-500">{l.commentaire}</td>
                      <td className="px-2.5 py-1.5">
                        <button onClick={() => supprimer(l.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {chartData.length > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="rounded-lg border p-2" style={{ height: 160 }}>
                <p className="text-[10.5px] text-slate-400 mb-1 px-1">Brut par année</p>
                <ResponsiveContainer width="100%" height="85%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="annee" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 9 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatMontant(v, devise)} />
                    <Line type="monotone" dataKey="brut" stroke="#144EDE" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-lg border p-2" style={{ height: 160 }}>
                <p className="text-[10.5px] text-slate-400 mb-1 px-1">Net par année</p>
                <ResponsiveContainer width="100%" height="85%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="annee" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 9 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatMontant(v, devise)} />
                    <Line type="monotone" dataKey="net" stroke="#0D9256" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 border p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Ajouter / mettre à jour une année</span>
              <button onClick={anneeMoins1} className="flex items-center gap-1 text-[11px] font-medium text-medical-blue-600 dark:text-medical-blue-400 hover:underline">
                <CalendarClock size={12} /> Année -1
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input type="number" value={formulaire.annee} onChange={(e) => setFormulaire({ ...formulaire, annee: Number(e.target.value) })} placeholder="Année" className="rounded-lg border px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900" />
              <input type="number" value={formulaire.salaireBrutMensuel} onChange={(e) => setFormulaire({ ...formulaire, salaireBrutMensuel: Number(e.target.value) })} placeholder="Brut mensuel" className="rounded-lg border px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900" />
              <input type="number" value={formulaire.iutsMensuel} onChange={(e) => setFormulaire({ ...formulaire, iutsMensuel: Number(e.target.value) })} placeholder="IUTS" className="rounded-lg border px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900" />
              <input value={formulaire.commentaire} onChange={(e) => setFormulaire({ ...formulaire, commentaire: e.target.value })} placeholder="Commentaire" className="rounded-lg border px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900" />
            </div>
            {erreur && <p className="text-[11px] text-red-500 mt-2">{erreur}</p>}
            <button
              onClick={soumettre}
              disabled={enregistrement}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-medical-blue-600 hover:bg-medical-blue-700 text-white text-xs font-semibold px-3 py-1.5 disabled:opacity-60"
            >
              <Plus size={13} /> {enregistrement ? "Enregistrement…" : "Enregistrer cette année"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
