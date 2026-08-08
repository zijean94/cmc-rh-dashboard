"use client";

import { useState } from "react";
import Link from "next/link";
import { Sun, Moon, Monitor, Volume2, VolumeX, Info, Settings as SettingsIcon, Download, Menu, X, Share2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAppState } from "@/lib/app-state";
import { exportUrl } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const THEME_ICONS = { clair: Sun, sombre: Moon, systeme: Monitor };
const THEME_LABELS: Record<string, string> = { clair: "Mode clair", sombre: "Mode sombre", systeme: "Mode système" };
const THEME_ORDER: Array<"clair" | "sombre" | "systeme"> = ["clair", "sombre", "systeme"];

export function Header({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { settings, theme, setTheme, sonActif, setSonActif, ouvrirPresentation } = useAppState();
  const [menuOuvert, setMenuOuvert] = useState(false);

  const ThemeIcon = THEME_ICONS[theme];

  function cyclerTheme() {
    const idx = THEME_ORDER.indexOf(theme);
    setTheme(THEME_ORDER[(idx + 1) % THEME_ORDER.length]!);
  }

  return (
    <header className="sticky top-0 z-40 border-b surface shadow-sm no-print">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 py-2.5 flex items-center gap-3">
        <Logo size={38} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[13.5px] sm:text-base font-bold leading-tight truncate text-medical-blue-700 dark:text-medical-blue-300">
            {settings?.etablissementNom ?? "Centre Médico-Chirurgical de Ouagadougou"}
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
            {settings?.etablissementDirection ?? "Direction des Ressources Humaines"} · Tableau de bord RH &amp; Masse salariale
          </p>
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <NavLink href="/partage" icon={<Share2 size={15} />} label="Partage" />
          <NavLink href="/rapport" icon={null} label="Rapport" />
          <NavLink href="/publier" icon={null} label="Publier" />
          <NavLink href="/deploiement" icon={null} label="Déploiement" />
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <a
            href={exportUrl("excel")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-medical-green-600 hover:bg-medical-green-700 text-white text-xs font-semibold px-3 py-2 transition-colors shadow-sm"
            title="Télécharger le classeur Excel complet"
          >
            <Download size={14} /> Excel direct
          </a>
          <button
            onClick={ouvrirPresentation}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Revoir la présentation"
          >
            <Info size={17} />
          </button>
          <button
            onClick={() => setSonActif(!sonActif)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={sonActif ? "Désactiver les alertes sonores" : "Activer les alertes sonores"}
          >
            {sonActif ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button
            onClick={cyclerTheme}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={THEME_LABELS[theme]}
          >
            <ThemeIcon size={17} />
          </button>
          <button
            onClick={onOpenSettings}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Paramètres"
          >
            <SettingsIcon size={17} />
          </button>
        </div>

        <button className="sm:hidden rounded-lg p-2 text-slate-500" onClick={() => setMenuOuvert((v) => !v)}>
          {menuOuvert ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOuvert && (
        <div className="sm:hidden border-t px-4 py-3 flex flex-col gap-2 surface animate-fade-in">
          <a href={exportUrl("excel")} className="rounded-lg bg-medical-green-600 text-white text-sm font-semibold px-3 py-2.5 text-center">
            Télécharger Excel direct
          </a>
          <div className="flex gap-2">
            <NavLink href="/partage" icon={null} label="Partage" />
            <NavLink href="/rapport" icon={null} label="Rapport" />
          </div>
          <div className="flex gap-2">
            <NavLink href="/publier" icon={null} label="Publier" />
            <NavLink href="/deploiement" icon={null} label="Déploiement" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t">
            <button onClick={ouvrirPresentation} className={cn("flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300")}>
              <Info size={16} /> Présentation
            </button>
            <button onClick={() => setSonActif(!sonActif)} className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              {sonActif ? <Volume2 size={16} /> : <VolumeX size={16} />} Son
            </button>
            <button onClick={cyclerTheme} className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <ThemeIcon size={16} /> Thème
            </button>
            <button onClick={onOpenSettings} className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <SettingsIcon size={16} /> Réglages
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

function NavLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      {icon}
      {label}
    </Link>
  );
}
