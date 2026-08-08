"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock, ShieldAlert, UserRoundX, Loader2 } from "lucide-react";
import { fetchAlerts } from "@/lib/api-client";
import { useAppState } from "@/lib/app-state";
import { jouerAlerteContrat, jouerAlerteRetraite } from "@/lib/audio";
import { formatDateFr } from "@/lib/dates";
import { LABEL_CATEGORIE } from "@/lib/export/excel-helpers";

interface AlerteContrat {
  id: string; nom: string; prenom: string; categorie: string; typeContrat: string; service: string;
  fonction: string; responsable: string; dateFin: string | null; joursRestants: number | null;
  statut: "expire" | "echeance_proche"; progression: number | null; couleur: string;
}
interface AlerteRetraite {
  id: string; nom: string; prenom: string; categorie: string; service: string; fonction: string;
  responsable: string; dateRetraite: string | null; joursAvantRetraite: number | null; palier: string;
  preavisANotifier: boolean; couleur: string;
}

export function AlertsTab() {
  const { sonActif } = useAppState();
  const [contrats, setContrats] = useState<{ total: number; expires: number; echeanceProche: number; items: AlerteContrat[] } | null>(null);
  const [retraite, setRetraite] = useState<{ total: number; preavisANotifier: number; items: AlerteRetraite[] } | null>(null);
  const [chargement, setChargement] = useState(true);
  const sonJoue = useRef(false);

  useEffect(() => {
    setChargement(true);
    fetchAlerts()
      .then((res) => {
        setContrats(res.contrats as never);
        setRetraite(res.retraite as never);
        if (sonActif && !sonJoue.current) {
          if ((res.contrats.expires ?? 0) > 0 || (res.contrats.echeanceProche ?? 0) > 0) jouerAlerteContrat();
          if ((res.retraite.preavisANotifier ?? 0) > 0) setTimeout(() => jouerAlerteRetraite(), 400);
          sonJoue.current = true;
        }
      })
      .finally(() => setChargement(false));
  }, [sonActif]);

  if (chargement) return <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-medical-blue-50 dark:bg-medical-blue-950/30 border border-medical-blue-200 dark:border-medical-blue-900 px-4 py-2.5 text-[11.5px] text-medical-blue-700 dark:text-medical-blue-300 flex items-center gap-2">
        <ShieldAlert size={14} className="shrink-0" />
        Vue consolidée — les alertes contractuelles et de retraite regroupent les trois catégories (Personnel salarié, Prestataires, Stagiaires).
      </div>

      <section>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle size={16} className="text-medical-orange-600" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Alertes contractuelles</h3>
          <span className="badge bg-red-100 text-red-700">{contrats?.expires ?? 0} expiré(s)</span>
          <span className="badge bg-orange-100 text-orange-700">{contrats?.echeanceProche ?? 0} échéance proche</span>
        </div>
        {!contrats?.items.length ? (
          <EtatVideAlerte texte="Aucune alerte contractuelle active." />
        ) : (
          <div className="space-y-2">
            {contrats.items.map((a) => (
              <div key={a.id} className="surface rounded-xl border shadow-card p-3.5 animate-slide-in">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{a.nom} {a.prenom}</span>
                    <span className="text-[11px] text-slate-400 ml-2">{LABEL_CATEGORIE[a.categorie]} · {a.typeContrat} · {a.service}</span>
                  </div>
                  <span className={`badge ${a.statut === "expire" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>
                    {a.statut === "expire" ? "Expiré" : "Échéance proche"}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                  <span className="flex items-center gap-1"><Clock size={11} /> Fin : {formatDateFr(a.dateFin)}</span>
                  <span>{a.joursRestants !== null ? (a.joursRestants >= 0 ? `${a.joursRestants} jour(s) restant(s)` : `Expiré depuis ${Math.abs(a.joursRestants)} jour(s)`) : ""}</span>
                  <span>Responsable : {a.responsable || "—"}</span>
                </div>
                {a.progression !== null && (
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${a.statut === "expire" ? "bg-red-500" : "bg-medical-orange-500"}`}
                      style={{ width: `${a.progression}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-2 mb-3">
          <UserRoundX size={16} className="text-medical-violet-600" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Alertes de départ à la retraite</h3>
          <span className="badge bg-violet-100 text-violet-700">{retraite?.preavisANotifier ?? 0} préavis à notifier</span>
        </div>
        {!retraite?.items.length ? (
          <EtatVideAlerte texte="Aucune alerte de retraite active." />
        ) : (
          <div className="space-y-2">
            {retraite.items.map((a) => (
              <div key={a.id} className="surface rounded-xl border shadow-card p-3.5 border-l-4 border-l-medical-violet-500">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{a.nom} {a.prenom}</span>
                    <span className="text-[11px] text-slate-400 ml-2">{LABEL_CATEGORIE[a.categorie]} · {a.service}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.preavisANotifier && <span className="badge bg-violet-100 text-violet-700">Préavis à notifier</span>}
                    <span className="badge bg-slate-100 text-slate-600">{formatDateFr(a.dateRetraite)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function EtatVideAlerte({ texte }: { texte: string }) {
  return (
    <div className="surface rounded-xl border shadow-card p-6 text-center text-xs text-slate-400">{texte}</div>
  );
}
