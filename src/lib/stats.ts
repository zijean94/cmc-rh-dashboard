import { db } from "@/db";
import { employees } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import type { Settings } from "@/db/schema";
import { calculerCotisations } from "@/lib/payroll";
import { toDate, calculateAge, calculateAnciennete } from "@/lib/dates";
import { MOIS_FR } from "@/lib/dates";

export interface StatsFilters {
  categorie: string;
  service?: string;
  sexe?: string;
  typeContrat?: string;
}

export interface PeriodStat {
  cle: string;
  libelle: string;
  effectifActif: number;
  entrees: number;
  sorties: number;
  finsContrat: number;
  echeances: number;
  masseBrute: number;
  netAPayer: number;
  coutEmployeur: number;
  ageMoyen: number | null;
  omit?: never;
  ancienneteMoyenneMois: number | null;
}

async function fetchEmployeesForStats(filters: StatsFilters) {
  const conditions = [];
  if (filters.categorie && filters.categorie !== "all") conditions.push(eq(employees.categorie, filters.categorie));
  if (filters.service) conditions.push(eq(employees.service, filters.service));
  if (filters.sexe) conditions.push(eq(employees.sexe, filters.sexe));
  if (filters.typeContrat) conditions.push(eq(employees.typeContrat, filters.typeContrat));
  const where = conditions.length ? and(...conditions) : undefined;
  return db.select().from(employees).where(where);
}

function lastDayOfMonth(year: number, monthIndex0: number): Date {
  return new Date(year, monthIndex0 + 1, 0, 23, 59, 59);
}

function computePeriodStat(
  cle: string,
  libelle: string,
  periodStart: Date,
  periodEnd: Date,
  rows: Awaited<ReturnType<typeof fetchEmployeesForStats>>,
  settings: Settings
): PeriodStat {
  let effectifActif = 0;
  let entrees = 0;
  let sorties = 0;
  let finsContrat = 0;
  let masseBrute = 0;
  let netAPayer = 0;
  let coutEmployeur = 0;
  let ageSum = 0;
  let ageCount = 0;
  let ancienneteSum = 0;
  let ancienneteCount = 0;

  for (const emp of rows) {
    const debut = toDate(emp.dateDebut);
    const fin = toDate(emp.dateFin);

    const estActifAPeriode = !!debut && debut <= periodEnd && (!fin || fin >= periodEnd);
    if (estActifAPeriode) {
      effectifActif++;
      const cot = calculerCotisations(emp.salaireBrutMensuel, emp.iutsMensuel, emp.typeContrat, settings);
      masseBrute += cot.salaireBrut;
      netAPayer += cot.netAPayer;
      coutEmployeur += cot.coutTotalEmployeur;
      const age = calculateAge(emp.dateNaissance, periodEnd);
      if (age !== null) {
        ageSum += age;
        ageCount++;
      }
      const anc = calculateAnciennete(emp.dateDebut, periodEnd);
      if (anc) {
        ancienneteSum += anc.annees * 12 + anc.mois;
        ancienneteCount++;
      }
    }

    if (debut && debut >= periodStart && debut <= periodEnd) entrees++;
    if (fin && fin >= periodStart && fin <= periodEnd && emp.typeContrat !== "CDI") {
      finsContrat++;
      sorties++;
    }
  }

  return {
    cle,
    libelle,
    effectifActif,
    entrees,
    sorties,
    finsContrat,
    echeances: finsContrat,
    masseBrute: Math.round(masseBrute),
    netAPayer: Math.round(netAPayer),
    coutEmployeur: Math.round(coutEmployeur),
    ageMoyen: ageCount ? Math.round((ageSum / ageCount) * 10) / 10 : null,
    ancienneteMoyenneMois: ancienneteCount ? Math.round(ancienneteSum / ancienneteCount) : null,
  };
}

export async function computeMonthlyStats(annee: number, filters: StatsFilters, settings: Settings): Promise<PeriodStat[]> {
  const rows = await fetchEmployeesForStats(filters);
  const periods: PeriodStat[] = [];
  for (let m = 0; m < 12; m++) {
    const periodStart = new Date(annee, m, 1);
    const periodEnd = lastDayOfMonth(annee, m);
    periods.push(computePeriodStat(`${annee}-${String(m + 1).padStart(2, "0")}`, `${MOIS_FR[m]} ${annee}`, periodStart, periodEnd, rows, settings));
  }
  return periods;
}

export async function computeAnnualStats(filters: StatsFilters, settings: Settings): Promise<PeriodStat[]> {
  const rows = await fetchEmployeesForStats(filters);
  const now = new Date();
  const years = rows
    .map((r) => toDate(r.dateDebut)?.getFullYear())
    .filter((y): y is number => !!y);
  const minYear = years.length ? Math.min(...years) : now.getFullYear();
  const maxYear = now.getFullYear();

  const periods: PeriodStat[] = [];
  for (let y = minYear; y <= maxYear; y++) {
    const periodStart = new Date(y, 0, 1);
    const periodEnd = y === maxYear ? now : new Date(y, 11, 31, 23, 59, 59);
    periods.push(computePeriodStat(String(y), String(y), periodStart, periodEnd, rows, settings));
  }
  return periods;
}

export function buildAutoComment(periods: PeriodStat[]): string {
  if (periods.length < 2) return "Données insuffisantes pour dégager une tendance.";
  const last = periods[periods.length - 1]!;
  const prev = periods[periods.length - 2]!;

  const deltaEffectif = last.effectifActif - prev.effectifActif;
  const deltaCout = prev.coutEmployeur > 0 ? ((last.coutEmployeur - prev.coutEmployeur) / prev.coutEmployeur) * 100 : 0;

  const parts: string[] = [];
  if (deltaEffectif > 0) parts.push(`Progression de l'effectif de ${deltaEffectif} agent(s) sur la dernière période (${prev.libelle} → ${last.libelle}).`);
  else if (deltaEffectif < 0) parts.push(`Baisse de l'effectif de ${Math.abs(deltaEffectif)} agent(s) sur la dernière période (${prev.libelle} → ${last.libelle}).`);
  else parts.push(`Effectif stable entre ${prev.libelle} et ${last.libelle}.`);

  if (last.entrees > last.sorties) parts.push(`Les entrées (${last.entrees}) dépassent les sorties (${last.sorties}), traduisant une dynamique de recrutement positive.`);
  else if (last.entrees < last.sorties) parts.push(`Les sorties (${last.sorties}) dépassent les entrées (${last.entrees}), point de vigilance pour la continuité du service.`);
  else parts.push(`Entrées et sorties sont équilibrées (${last.entrees} chacune).`);

  if (Math.abs(deltaCout) >= 0.5) {
    parts.push(`Le coût employeur a ${deltaCout > 0 ? "augmenté" : "diminué"} de ${Math.abs(deltaCout).toFixed(1)} % par rapport à la période précédente.`);
  } else {
    parts.push(`Le coût employeur est resté globalement stable par rapport à la période précédente.`);
  }

  return parts.join(" ");
}
