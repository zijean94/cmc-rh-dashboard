"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Settings } from "@/db/schema";
import { fetchSettings, updateSettingsApi } from "@/lib/api-client";

export type Ruban = "salarie" | "prestataire" | "stagiaire";

interface AppStateValue {
  settings: Settings | null;
  services: string[];
  responsables: string[];
  chargement: boolean;
  ruban: Ruban;
  setRuban: (r: Ruban) => void;
  theme: "clair" | "sombre" | "systeme";
  setTheme: (t: "clair" | "sombre" | "systeme") => void;
  sonActif: boolean;
  setSonActif: (v: boolean) => void;
  refreshSettings: () => Promise<void>;
  presentationVisible: boolean;
  ouvrirPresentation: () => void;
  fermerPresentation: (neplusAfficher?: boolean) => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);

function applyThemeToDom(theme: "clair" | "sombre" | "systeme") {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effectiveDark = theme === "sombre" || (theme === "systeme" && systemDark);
  root.classList.toggle("dark", effectiveDark);
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [services, setServices] = useState<string[]>([]);
  const [responsables, setResponsables] = useState<string[]>([]);
  const [chargement, setChargement] = useState(true);
  const [ruban, setRubanState] = useState<Ruban>("salarie");
  const [theme, setThemeState] = useState<"clair" | "sombre" | "systeme">("systeme");
  const [sonActif, setSonActif] = useState(true);
  const [presentationVisible, setPresentationVisible] = useState(false);

  const refreshSettings = useCallback(async () => {
    const res = await fetchSettings();
    setSettings(res.data);
    setServices(res.services);
    setResponsables(res.responsables);
    setThemeState(res.data.theme as "clair" | "sombre" | "systeme");
    setSonActif(res.data.sonActifDefaut);
    setRubanState((res.data.rubanParDefaut as Ruban) || "salarie");
    return;
  }, []);

  useEffect(() => {
    refreshSettings()
      .catch((err) => console.error("Erreur chargement paramètres:", err))
      .finally(() => setChargement(false));
  }, [refreshSettings]);

  useEffect(() => {
    if (!chargement) {
      const dejaVu = localStorage.getItem("cmc_presentation_masquee") === "1";
      if (!dejaVu && settings?.introAOuverture) setPresentationVisible(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chargement]);

  useEffect(() => {
    applyThemeToDom(theme);
    if (theme === "systeme") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const listener = () => applyThemeToDom(theme);
      mq.addEventListener("change", listener);
      return () => mq.removeEventListener("change", listener);
    }
  }, [theme]);

  const setTheme = useCallback((t: "clair" | "sombre" | "systeme") => {
    setThemeState(t);
    updateSettingsApi({ theme: t }).catch(() => {});
  }, []);

  const setRuban = useCallback((r: Ruban) => setRubanState(r), []);

  const ouvrirPresentation = useCallback(() => setPresentationVisible(true), []);
  const fermerPresentation = useCallback((neplusAfficher?: boolean) => {
    setPresentationVisible(false);
    if (neplusAfficher) localStorage.setItem("cmc_presentation_masquee", "1");
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        settings,
        services,
        responsables,
        chargement,
        ruban,
        setRuban,
        theme,
        setTheme,
        sonActif,
        setSonActif,
        refreshSettings,
        presentationVisible,
        ouvrirPresentation,
        fermerPresentation,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState doit être utilisé dans AppStateProvider");
  return ctx;
}
