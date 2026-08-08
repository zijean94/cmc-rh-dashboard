"use client";

import { useState } from "react";
import { Header } from "@/components/Header";
import { PresentationScreen } from "@/components/PresentationScreen";
import { Ribbons } from "@/components/Ribbons";
import { Tabs, type TabKey } from "@/components/Tabs";
import { SettingsPanel } from "@/components/SettingsPanel";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { AnalysesTab } from "@/components/tabs/AnalysesTab";
import { PeriodStatsTab } from "@/components/tabs/PeriodStatsTab";
import { PayrollTab } from "@/components/tabs/PayrollTab";
import { AlertsTab } from "@/components/tabs/AlertsTab";
import { RetirementTab } from "@/components/tabs/RetirementTab";
import { RegistryTab } from "@/components/tabs/RegistryTab";
import { useAppState } from "@/lib/app-state";

export default function DashboardPage() {
  const { ruban, setRuban, chargement } = useAppState();
  const [tab, setTab] = useState<TabKey>("vue");
  const [settingsOuvert, setSettingsOuvert] = useState(false);

  return (
    <div className="min-h-screen">
      <Header onOpenSettings={() => setSettingsOuvert(true)} />
      <Ribbons ruban={ruban} onChange={setRuban} />
      <Tabs actif={tab} onChange={setTab} />

      <main className="mx-auto max-w-[1600px] px-3 sm:px-5 py-5">
        {chargement ? (
          <div className="flex items-center justify-center py-24 text-slate-400 text-sm">Chargement du tableau de bord…</div>
        ) : (
          <>
            {tab === "vue" && <OverviewTab ruban={ruban} />}
            {tab === "analyses" && <AnalysesTab ruban={ruban} />}
            {tab === "periode" && <PeriodStatsTab ruban={ruban} />}
            {tab === "masse" && <PayrollTab ruban={ruban} />}
            {tab === "alertes" && <AlertsTab />}
            {tab === "retraite" && <RetirementTab />}
            {tab === "registre" && <RegistryTab ruban={ruban} />}
          </>
        )}
      </main>

      <PresentationScreen onChoisirRuban={setRuban} />
      <SettingsPanel ouvert={settingsOuvert} onFermer={() => setSettingsOuvert(false)} />

      <footer className="no-print text-center py-6 text-[11px] text-slate-400">
        Tableau de bord RH &amp; Masse salariale — Centre Médico-Chirurgical de Ouagadougou · Usage interne confidentiel
      </footer>
    </div>
  );
}
