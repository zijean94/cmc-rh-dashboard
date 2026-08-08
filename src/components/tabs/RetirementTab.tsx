"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from "recharts";
import { Loader2, ShieldAlert, BellRing } from "lucide-react";
import { fetchRetirement } from "@/lib/api-client";
import { ChartCard } from "@/components/charts/ChartCard";
import { formatDateFr, formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";
import { couleurParIndex } from "@/lib/chart-colors";

interface RetirementData {
  synthese: {
    moins1Mois: number; moins3Mois: number; moins6Mois: number; moins12Mois: number;
    dejaRetraites: number; plusUnAn: number; ageMoyenDepart: number | null;
    masseSalarialeConcernee: number; coutEmployeurConcerne: number;
  };
  departsParAnnee: { annee: string; nombre: number }[];
  departsParPalier: { palier: string; nombre: number }[];
  impactBudgetaire: { annee: string; nombreDeparts: number; coutEmployeurLibere: number }[];
  listeSuivi: { id: string; nom: string; prenom: string; service: string; fonction: string; age: number | null; ageRetraiteApplicable: number; dateRetraite: string | null; joursAvantRetraite: number | null; palier: string }[];
  preavisANotifier: { id: string; nom: string; prenom: string; service: string; dateRetraite: string | null; joursAvantRetraite: number | null }[];
}

const PALIER_LABEL: Record<string, string> = {
  retraite: "Déjà retraité", moins_1_mois: "< 1 mois", moins_3_mois: "< 3 mois",
  moins_6_mois: "< 6 mois", moins_12_mois: "< 12 mois", plus_1_an: "> 1 an",
};
const PALIER_COULEUR: Record<string, string> = {
  retraite: "bg-violet-100 text-violet-700", moins_1_mois: "bg-red-100 text-red-700",
  moins_3_mois: "bg-orange-100 text-orange-700", moins_6_mois: "bg-amber-100 text-amber-700",
  moins_12_mois: "bg-yellow-100 text-yellow-700", plus_1_an: "bg-green-100 text-green-700",
};

export function RetirementTab() {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const [data, setData] = useState<RetirementData | null>(null);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    fetchRetirement("all")
      .then((res) => setData(res as unknown as RetirementData))
      .finally(() => setChargement(false));
  }, []);

  if (chargement) return <div className="flex items-center justify-center py-16 text-slate-400"><Loader2 className="animate-spin" /></div>;
  if (!data) return null;

  const { synthese } = data;

  return (
    <div className="space-y-5">
      <div className="rounded-lg bg-medical-violet-50 dark:bg-medical-violet-950/30 border border-medical-violet-200 dark:border-medical-violet-900 px-4 py-2.5 text-[11.5px] text-medical-violet-700 dark:text-medical-violet-300 flex items-center gap-2">
        <ShieldAlert size={14} className="shrink-0" />
        Vue consolidée — le suivi des départs à la retraite regroupe les trois catégories.
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <SyntheseCard label="< 1 mois" valeur={synthese.moins1Mois} couleur="rouge" />
        <SyntheseCard label="< 3 mois" valeur={synthese.moins3Mois} couleur="orange" />
        <SyntheseCard label="< 6 mois" valeur={synthese.moins6Mois} couleur="orange" />
        <SyntheseCard label="< 12 mois" valeur={synthese.moins12Mois} couleur="violet" />
        <SyntheseCard label="Déjà retraités" valeur={synthese.dejaRetraites} couleur="gris" />
        <SyntheseCard label="Âge moyen départ" valeur={synthese.ageMoyenDepart ?? "—"} couleur="bleu" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="surface rounded-xl border shadow-card p-4">
          <p className="text-[11px] text-slate-400 mb-1">Masse salariale concernée (horizon 12 mois)</p>
          <p className="text-lg font-bold text-medical-blue-600">{formatMontant(synthese.masseSalarialeConcernee, devise)}</p>
        </div>
        <div className="surface rounded-xl border shadow-card p-4">
          <p className="text-[11px] text-slate-400 mb-1">Coût employeur concerné (horizon 12 mois)</p>
          <p className="text-lg font-bold text-medical-orange-600">{formatMontant(synthese.coutEmployeurConcerne, devise)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          titre="Départs par année"
          hauteur={240}
          donneesTable={{ colonnes: ["Année", "Départs"], lignes: data.departsParAnnee.map((d) => [d.annee, d.nombre]) }}
          enfant={
            <ResponsiveContainer>
              <BarChart data={data.departsParAnnee}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="annee" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="nombre" fill="#7640D8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          }
        />
        <ChartCard
          titre="Départs par palier"
          hauteur={240}
          donneesTable={{ colonnes: ["Palier", "Effectif"], lignes: data.departsParPalier.map((d) => [d.palier, d.nombre]) }}
          enfant={
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data.departsParPalier} dataKey="nombre" nameKey="palier" outerRadius={80}>
                  {data.departsParPalier.map((p, i) => <Cell key={p.palier} fill={couleurParIndex(i)} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          }
        />
        <ChartCard
          titre="Impact budgétaire"
          hauteur={240}
          commentaire="Coût employeur annuel libéré par les départs prévus, année par année."
          donneesTable={{ colonnes: ["Année", "Départs", "Coût libéré"], lignes: data.impactBudgetaire.map((d) => [d.annee, d.nombreDeparts, formatMontant(d.coutEmployeurLibere, devise)]) }}
          enfant={
            <ResponsiveContainer>
              <BarChart data={data.impactBudgetaire}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="annee" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: number) => formatMontant(v, devise)} />
                <Bar dataKey="coutEmployeurLibere" fill="#EE5A07" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          }
        />
      </div>

      {data.preavisANotifier.length > 0 && (
        <div className="rounded-xl border-2 border-medical-violet-300 bg-medical-violet-50 dark:bg-medical-violet-950/30 p-4">
          <div className="flex items-center gap-2 mb-2">
            <BellRing size={15} className="text-medical-violet-600" />
            <h4 className="text-sm font-bold text-medical-violet-700 dark:text-medical-violet-300">Préavis à notifier</h4>
          </div>
          <ul className="space-y-1">
            {data.preavisANotifier.map((p) => (
              <li key={p.id} className="text-xs text-medical-violet-700 dark:text-medical-violet-300 flex justify-between">
                <span>{p.nom} {p.prenom} — {p.service}</span>
                <span>{formatDateFr(p.dateRetraite)} ({p.joursAvantRetraite} j)</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="surface rounded-xl border shadow-card overflow-x-auto">
        <table className="w-full text-[11.5px] min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60">
              {["Nom", "Prénom", "Service", "Fonction", "Âge", "Âge retraite", "Date retraite", "Jours restants", "Palier"].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.listeSuivi.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="px-3 py-1.5 font-medium">{e.nom}</td>
                <td className="px-3 py-1.5">{e.prenom}</td>
                <td className="px-3 py-1.5">{e.service}</td>
                <td className="px-3 py-1.5">{e.fonction}</td>
                <td className="px-3 py-1.5">{e.age ?? "—"}</td>
                <td className="px-3 py-1.5">{e.ageRetraiteApplicable}</td>
                <td className="px-3 py-1.5">{formatDateFr(e.dateRetraite)}</td>
                <td className="px-3 py-1.5">{e.joursAvantRetraite ?? "—"}</td>
                <td className="px-3 py-1.5"><span className={`badge ${PALIER_COULEUR[e.palier] ?? ""}`}>{PALIER_LABEL[e.palier] ?? e.palier}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SyntheseCard({ label, valeur, couleur }: { label: string; valeur: string | number; couleur: "rouge" | "orange" | "violet" | "gris" | "bleu" }) {
  const styles = {
    rouge: "bg-red-50 dark:bg-red-950/30 text-red-600",
    orange: "bg-orange-50 dark:bg-orange-950/30 text-orange-600",
    violet: "bg-violet-50 dark:bg-violet-950/30 text-violet-600",
    gris: "bg-slate-100 dark:bg-slate-800/60 text-slate-600",
    bleu: "bg-blue-50 dark:bg-blue-950/30 text-blue-600",
  }[couleur];
  return (
    <div className={`rounded-xl p-3.5 ${styles}`}>
      <p className="text-[10.5px] font-medium opacity-80 mb-1">{label}</p>
      <p className="text-lg font-bold">{valeur}</p>
    </div>
  );
}
