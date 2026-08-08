"use client";

import { useMemo, useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Users, UserCheck, FileWarning, Wallet, HeartPulse, Baby, TrendingUp } from "lucide-react";
import type { Ruban } from "@/lib/app-state";
import type { Filtres } from "@/components/FilterBar";
import { FilterBar } from "@/components/FilterBar";
import { useEmployeesList } from "@/lib/hooks";
import { KpiCard } from "@/components/KpiCard";
import { ChartCard } from "@/components/charts/ChartCard";
import { parTypeContrat, parService } from "@/lib/aggregations";
import { COULEUR_CONTRAT, couleurParIndex } from "@/lib/chart-colors";
import { formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";
import { Modal } from "@/components/Modal";

const RUBAN_LABEL: Record<Ruban, string> = { salarie: "personnel salarié", prestataire: "prestataires", stagiaire: "stagiaires" };

export function OverviewTab({ ruban }: { ruban: Ruban }) {
  const { settings } = useAppState();
  const [filtres, setFiltres] = useState<Filtres>({ search: "", service: "", sexe: "", typeContrat: "" });
  const { data, chargement } = useEmployeesList({ categorie: ruban, pageSize: 5000, ...filtres });
  const [kpiDetail, setKpiDetail] = useState<null | { titre: string; contenu: React.ReactNode }>(null);

  const devise = settings?.etablissementDevise ?? "FCFA";

  const kpis = useMemo(() => {
    const total = data.length;
    const femmes = data.filter((e) => e.sexe === "F").length;
    const enfants = data.reduce((s, e) => s + e.enfantsCharge, 0);
    const echeanceProche = data.filter((e) => e.statutContrat === "echeance_proche").length;
    const expires = data.filter((e) => e.statutContrat === "expire").length;
    const retraite1An = data.filter((e) => e.palierRetraite && e.palierRetraite !== "plus_1_an" && e.palierRetraite !== "retraite").length;
    const ages = data.map((e) => e.age).filter((a): a is number => a !== null);
    const ancienneteMois = data.map((e) => (e.ancienneteAnnees ?? 0) * 12 + (e.ancienneteMois ?? 0));

    const masseBrute = data.reduce((s, e) => s + e.cotisations.salaireBrut, 0);
    const netAPayer = data.reduce((s, e) => s + e.cotisations.netAPayer, 0);
    const coutEmployeur = data.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0);
    const cnss = data.reduce((s, e) => s + e.cotisations.totalCnss, 0);
    const cnamu = data.reduce((s, e) => s + e.cotisations.totalCnamu, 0);
    const iuts = data.reduce((s, e) => s + e.cotisations.iuts, 0);
    const effortPaix = data.reduce((s, e) => s + e.cotisations.effortPaix, 0);

    return {
      total, femmes, enfants, echeanceProche, expires, retraite1An,
      ageMoyen: ages.length ? Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10 : null,
      ancienneteMoyenne: ancienneteMois.length ? Math.round(ancienneteMois.reduce((a, b) => a + b, 0) / ancienneteMois.length) : null,
      masseBrute, netAPayer, coutEmployeur, cnss, cnamu, iuts, effortPaix,
    };
  }, [data]);

  const parType = useMemo(() => parTypeContrat(data), [data]);
  const parServiceData = useMemo(() => parService(data).slice(0, 8), [data]);

  return (
    <div className="space-y-5">
      <FilterBar ruban={ruban} filtres={filtres} onChange={setFiltres} />

      {chargement ? (
        <ChargementPlaceholder />
      ) : data.length === 0 ? (
        <EtatVide ruban={ruban} />
      ) : (
        <>
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">Indicateurs RH</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <KpiCard label="Effectif total" valeur={kpis.total} icon={<Users size={15} />} couleur="bleu" />
              <KpiCard label="Contrats à échéance" valeur={kpis.echeanceProche} icon={<FileWarning size={15} />} couleur="orange" />
              <KpiCard label="Contrats expirés" valeur={kpis.expires} icon={<FileWarning size={15} />} couleur="orange" />
              <KpiCard label="Départs retraite < 1 an" valeur={kpis.retraite1An} icon={<UserCheck size={15} />} couleur="violet" />
              <KpiCard label="Âge moyen" valeur={kpis.ageMoyen ?? "—"} sousTexte="ans" icon={<HeartPulse size={15} />} couleur="vert" />
              <KpiCard label="Enfants à charge" valeur={kpis.enfants} icon={<Baby size={15} />} couleur="gris" />
            </div>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">Indicateurs financiers</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              <KpiCard
                label="Masse salariale brute"
                valeur={formatMontant(kpis.masseBrute, devise)}
                icon={<Wallet size={15} />}
                couleur="bleu"
                onClick={() =>
                  setKpiDetail({
                    titre: "Masse salariale brute",
                    contenu: <DetailFinancier label="Masse salariale brute mensuelle" valeur={kpis.masseBrute} devise={devise} />,
                  })
                }
              />
              <KpiCard
                label="Net à payer"
                valeur={formatMontant(kpis.netAPayer, devise)}
                icon={<Wallet size={15} />}
                couleur="vert"
              />
              <KpiCard
                label="Coût total employeur"
                valeur={formatMontant(kpis.coutEmployeur, devise)}
                icon={<TrendingUp size={15} />}
                couleur="orange"
              />
              <KpiCard label="IUTS + Effort de paix" valeur={formatMontant(kpis.iuts + kpis.effortPaix, devise)} icon={<Wallet size={15} />} couleur="violet" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard
              titre="Répartition par type de contrat"
              commentaire={`${RUBAN_LABEL[ruban]} — ${parType.length} type(s) de contrat représenté(s) sur ${kpis.total} agent(s).`}
              donneesTable={{ colonnes: ["Type", "Effectif"], lignes: parType.map((p) => [p.name, p.value]) }}
              enfant={
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={parType} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                      {parType.map((p) => (
                        <Cell key={p.name} fill={COULEUR_CONTRAT[p.name] ?? couleurParIndex(0)} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              }
            />
            <ChartCard
              titre="Effectif par service (top 8)"
              commentaire="Services classés par effectif décroissant."
              donneesTable={{ colonnes: ["Service", "Effectif"], lignes: parServiceData.map((p) => [p.name, p.value]) }}
              enfant={
                <ResponsiveContainer>
                  <BarChart data={parServiceData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#144EDE" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              }
            />
          </div>
        </>
      )}

      <Modal ouvert={!!kpiDetail} onFermer={() => setKpiDetail(null)} titre={kpiDetail?.titre ?? ""}>
        {kpiDetail?.contenu}
      </Modal>
    </div>
  );
}

function DetailFinancier({ label, valeur, devise }: { label: string; valeur: number; devise: string }) {
  return (
    <div className="text-sm text-slate-600 dark:text-slate-300">
      <p className="mb-2">{label} :</p>
      <p className="text-2xl font-bold text-medical-blue-600">{formatMontant(valeur, devise)}</p>
    </div>
  );
}

export function ChargementPlaceholder() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-20 rounded-xl surface border animate-pulse-soft" />
      ))}
    </div>
  );
}

export function EtatVide({ ruban }: { ruban: Ruban }) {
  return (
    <div className="surface rounded-xl border shadow-card p-10 text-center">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Aucun agent enregistré pour le ruban « {RUBAN_LABEL[ruban]} » avec les filtres actuels.
      </p>
      <p className="text-xs text-slate-400 mt-1">Ajoutez un agent depuis l&apos;onglet « Registre du personnel ».</p>
    </div>
  );
}
