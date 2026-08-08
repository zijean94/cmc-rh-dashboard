"use client";

import { useState } from "react";
import { X, Users, Briefcase, GraduationCap, Calculator, BellRing, FileSpreadsheet, ShieldCheck, Clock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAppState, type Ruban } from "@/lib/app-state";
import { cn } from "@/lib/utils";

const CATEGORIES: { key: Ruban; titre: string; description: string; icon: React.ReactNode; couleur: string }[] = [
  {
    key: "salarie",
    titre: "Personnel salarié — CDI / CDD",
    description: "Suivi complet des contrats à durée indéterminée et déterminée, cotisations sociales et masse salariale.",
    icon: <Users size={22} />,
    couleur: "border-medical-blue-300 bg-medical-blue-50 dark:bg-medical-blue-950/40 text-medical-blue-700 dark:text-medical-blue-300",
  },
  {
    key: "prestataire",
    titre: "Prestataires de services",
    description: "Gestion des contrats de prestation, renouvellements et échéances spécifiques.",
    icon: <Briefcase size={22} />,
    couleur: "border-medical-orange-300 bg-medical-orange-50 dark:bg-medical-orange-950/40 text-medical-orange-700 dark:text-medical-orange-300",
  },
  {
    key: "stagiaire",
    titre: "Stagiaires",
    description: "Suivi des conventions de stage, durées et échéances.",
    icon: <GraduationCap size={22} />,
    couleur: "border-medical-violet-300 bg-medical-violet-50 dark:bg-medical-violet-950/40 text-medical-violet-700 dark:text-medical-violet-300",
  },
];

const POINTS = [
  { icon: <ShieldCheck size={16} />, texte: "Suivi des contrats et de leurs échéances" },
  { icon: <Calculator size={16} />, texte: "Calcul automatique des cotisations (CNSS, CNAMU, effort de paix)" },
  { icon: <BellRing size={16} />, texte: "Alertes contractuelles et alertes de départ à la retraite" },
  { icon: <Clock size={16} />, texte: "Statistiques mensuelles et annuelles de l'effectif et de la masse salariale" },
  { icon: <FileSpreadsheet size={16} />, texte: "Exports Excel, PDF et CSV professionnels" },
];

export function PresentationScreen({ onChoisirRuban }: { onChoisirRuban: (r: Ruban) => void }) {
  const { presentationVisible, fermerPresentation } = useAppState();
  const [neplusAfficher, setNeplusAfficher] = useState(false);

  if (!presentationVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="surface w-full max-w-3xl rounded-2xl shadow-2xl border max-h-[92vh] overflow-y-auto">
        <div className="relative bg-gradient-to-br from-medical-blue-600 to-medical-blue-800 text-white p-6 sm:p-8 rounded-t-2xl">
          <button
            onClick={() => fermerPresentation(false)}
            className="absolute top-4 right-4 rounded-lg p-1.5 hover:bg-white/15 transition-colors"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white rounded-xl p-1.5"><Logo size={36} /></div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold">Tableau de bord RH &amp; Masse salariale</h2>
              <p className="text-xs sm:text-sm text-blue-100">Centre Médico-Chirurgical de Ouagadougou</p>
            </div>
          </div>
          <p className="text-sm text-blue-50/90 leading-relaxed">
            Cet outil centralise la gestion des ressources humaines et de la masse salariale de l&apos;établissement :
            suivi des contrats, calcul automatique des cotisations sociales, alertes contractuelles et de retraite,
            statistiques et exports professionnels.
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-6">
            {POINTS.map((p, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5 text-[11.5px] text-slate-600 dark:text-slate-300">
                <span className="text-medical-blue-600 dark:text-medical-blue-400 mt-0.5">{p.icon}</span>
                <span>{p.texte}</span>
              </div>
            ))}
          </div>

          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
            Choisissez une catégorie pour commencer — les trois rubans sont totalement indépendants :
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => {
                  onChoisirRuban(c.key);
                  fermerPresentation(neplusAfficher);
                }}
                className={cn("text-left rounded-xl border-2 p-4 transition-all hover:shadow-card-hover hover:-translate-y-0.5", c.couleur)}
              >
                <div className="mb-2">{c.icon}</div>
                <div className="font-semibold text-sm mb-1">{c.titre}</div>
                <div className="text-[11.5px] opacity-80 leading-snug">{c.description}</div>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mt-6 pt-4 border-t">
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer">
              <input type="checkbox" checked={neplusAfficher} onChange={(e) => setNeplusAfficher(e.target.checked)} className="rounded" />
              Ne plus afficher cette présentation
            </label>
            <button
              onClick={() => fermerPresentation(neplusAfficher)}
              className="text-xs font-medium text-medical-blue-600 dark:text-medical-blue-400 hover:underline"
            >
              Passer directement au tableau de bord →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
