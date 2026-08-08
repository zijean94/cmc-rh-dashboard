"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import type { Ruban } from "@/lib/app-state";
import { FilterBar, type Filtres } from "@/components/FilterBar";
import { useEmployeesList } from "@/lib/hooks";
import { ChartCard } from "@/components/charts/ChartCard";
import {
  parTypeContrat, parService, parSexe, parTrancheAge, parAnciennete, parSituationMatrimoniale,
  parEnfantsCharge, echeancesParMois, parRenouvellements, masseSalarialeParService, ventilationCharges, parServiceEtType,
} from "@/lib/aggregations";
import { COULEUR_CONTRAT, COULEUR_SEXE, couleurParIndex, PALETTE } from "@/lib/chart-colors";
import { ChargementPlaceholder, EtatVide } from "@/components/tabs/OverviewTab";
import { formatMontant } from "@/lib/dates";
import { useAppState } from "@/lib/app-state";

export function AnalysesTab({ ruban }: { ruban: Ruban }) {
  const { settings } = useAppState();
  const devise = settings?.etablissementDevise ?? "FCFA";
  const [filtres, setFiltres] = useState<Filtres>({ search: "", service: "", sexe: "", typeContrat: "" });
  const { data, chargement } = useEmployeesList({ categorie: ruban, pageSize: 5000, ...filtres });

  const typeContrat = useMemo(() => parTypeContrat(data), [data]);
  const service = useMemo(() => parService(data), [data]);
  const serviceEtType = useMemo(() => parServiceEtType(data), [data]);
  const sexe = useMemo(() => parSexe(data), [data]);
  const trancheAge = useMemo(() => parTrancheAge(data), [data]);
  const anciennete = useMemo(() => parAnciennete(data), [data]);
  const situationMatrimoniale = useMemo(() => parSituationMatrimoniale(data), [data]);
  const enfantsCharge = useMemo(() => parEnfantsCharge(data), [data]);
  const echeances = useMemo(() => echeancesParMois(data), [data]);
  const renouvellements = useMemo(() => parRenouvellements(data), [data]);
  const masseParService = useMemo(() => masseSalarialeParService(data), [data]);
  const ventilation = useMemo(() => ventilationCharges(data), [data]);

  if (chargement) return <ChargementPlaceholder />;

  return (
    <div className="space-y-4">
      <FilterBar ruban={ruban} filtres={filtres} onChange={setFiltres} />
      {data.length === 0 ? (
        <EtatVide ruban={ruban} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          <ChartCard
            titre="Types de contrat"
            commentaire={`Répartition des ${data.length} agent(s) par type de contrat.`}
            donneesTable={{ colonnes: ["Type", "Effectif"], lignes: typeContrat.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={typeContrat} dataKey="value" nameKey="name" outerRadius={85}>
                    {typeContrat.map((p) => <Cell key={p.name} fill={COULEUR_CONTRAT[p.name] ?? couleurParIndex(0)} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Services"
            commentaire="Effectif par service."
            donneesTable={{ colonnes: ["Service", "Effectif"], lignes: service.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={service}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#144EDE" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Service × Type de contrat"
            commentaire="Composition contractuelle de chaque service."
            donneesTable={{
              colonnes: ["Service", "CDI", "CDD", "Prestation", "Stage"],
              lignes: serviceEtType.map((s) => [s.service, s.CDI, s.CDD, s.Prestation, s.Stage]),
            }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={serviceEtType}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="service" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis allowDecimals={false} />
                  <Tooltip /><Legend />
                  <Bar dataKey="CDI" stackId="a" fill={COULEUR_CONTRAT.CDI} />
                  <Bar dataKey="CDD" stackId="a" fill={COULEUR_CONTRAT.CDD} />
                  <Bar dataKey="Prestation" stackId="a" fill={COULEUR_CONTRAT.Prestation} />
                  <Bar dataKey="Stage" stackId="a" fill={COULEUR_CONTRAT.Stage} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Répartition hommes / femmes"
            donneesTable={{ colonnes: ["Sexe", "Effectif"], lignes: sexe.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={sexe} dataKey="value" nameKey="name" outerRadius={85}>
                    {sexe.map((p) => <Cell key={p.name} fill={COULEUR_SEXE[p.name] ?? couleurParIndex(0)} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Tranches d'âge"
            donneesTable={{ colonnes: ["Tranche", "Effectif"], lignes: trancheAge.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={trancheAge}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#18B56B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Ancienneté"
            donneesTable={{ colonnes: ["Tranche", "Effectif"], lignes: anciennete.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={anciennete}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-20} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#7640D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Situation matrimoniale"
            donneesTable={{ colonnes: ["Situation", "Effectif"], lignes: situationMatrimoniale.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={situationMatrimoniale} dataKey="value" nameKey="name" outerRadius={85}>
                    {situationMatrimoniale.map((p, i) => <Cell key={p.name} fill={couleurParIndex(i)} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Enfants à charge"
            donneesTable={{ colonnes: ["Nombre", "Effectif"], lignes: enfantsCharge.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={enfantsCharge}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#EE5A07" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Échéances par mois (12 prochains mois)"
            commentaire="Nombre de contrats arrivant à échéance chaque mois."
            donneesTable={{ colonnes: ["Mois", "Échéances"], lignes: echeances.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={echeances}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 8.5 }} interval={0} angle={-40} textAnchor="end" height={55} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#EE5A07" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Renouvellements de contrat"
            donneesTable={{ colonnes: ["Renouvellements", "Effectif"], lignes: renouvellements.map((p) => [p.name, p.value]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={renouvellements} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#144EDE" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Masse salariale par service"
            donneesTable={{ colonnes: ["Service", "Brut mensuel"], lignes: masseParService.map((p) => [p.name, formatMontant(p.value, devise)]) }}
            enfant={
              <ResponsiveContainer>
                <BarChart data={masseParService}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => formatMontant(v, devise)} />
                  <Bar dataKey="value" fill="#0D9256" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            }
          />

          <ChartCard
            titre="Ventilation des charges"
            commentaire="Décomposition de la masse salariale brute totale."
            donneesTable={{ colonnes: ["Poste", "Montant"], lignes: ventilation.map((p) => [p.name, formatMontant(p.value, devise)]) }}
            enfant={
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={ventilation} dataKey="value" nameKey="name" outerRadius={85}>
                    {ventilation.map((p, i) => <Cell key={p.name} fill={couleurParIndex(i)} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatMontant(v, devise)} /><Legend />
                </PieChart>
              </ResponsiveContainer>
            }
          />
        </div>
      )}
    </div>
  );
}
