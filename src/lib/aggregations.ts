import type { EnrichedEmployee } from "@/lib/derived";
import { MOIS_FR, toDate } from "@/lib/dates";

export interface Bucket {
  name: string;
  value: number;
}

function tri(map: Map<string, number>): Bucket[] {
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

function compter(list: EnrichedEmployee[], cle: (e: EnrichedEmployee) => string): Bucket[] {
  const m = new Map<string, number>();
  for (const e of list) {
    const k = cle(e) || "Non renseigné";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return tri(m);
}

export const parTypeContrat = (list: EnrichedEmployee[]) => compter(list, (e) => e.typeContrat);
export const parService = (list: EnrichedEmployee[]) => compter(list, (e) => e.service);
export const parSexe = (list: EnrichedEmployee[]) => compter(list, (e) => (e.sexe === "F" ? "Femmes" : "Hommes"));
export const parSituationMatrimoniale = (list: EnrichedEmployee[]) => compter(list, (e) => e.situationMatrimoniale);

export function parTrancheAge(list: EnrichedEmployee[]): Bucket[] {
  const tranches = ["< 25 ans", "25-34 ans", "35-44 ans", "45-54 ans", "55 ans et +"];
  const m = new Map(tranches.map((t) => [t, 0]));
  for (const e of list) {
    const age = e.age;
    if (age === null) continue;
    let t: string;
    if (age < 25) t = tranches[0]!;
    else if (age < 35) t = tranches[1]!;
    else if (age < 45) t = tranches[2]!;
    else if (age < 55) t = tranches[3]!;
    else t = tranches[4]!;
    m.set(t, (m.get(t) ?? 0) + 1);
  }
  return tranches.map((name) => ({ name, value: m.get(name) ?? 0 }));
}

export function parAnciennete(list: EnrichedEmployee[]): Bucket[] {
  const tranches = ["< 1 an", "1-3 ans", "3-5 ans", "5-10 ans", "10 ans et +"];
  const m = new Map(tranches.map((t) => [t, 0]));
  for (const e of list) {
    const mois = (e.ancienneteAnnees ?? 0) * 12 + (e.ancienneteMois ?? 0);
    let t: string;
    if (mois < 12) t = tranches[0]!;
    else if (mois < 36) t = tranches[1]!;
    else if (mois < 60) t = tranches[2]!;
    else if (mois < 120) t = tranches[3]!;
    else t = tranches[4]!;
    m.set(t, (m.get(t) ?? 0) + 1);
  }
  return tranches.map((name) => ({ name, value: m.get(name) ?? 0 }));
}

export function parEnfantsCharge(list: EnrichedEmployee[]): Bucket[] {
  const m = new Map<string, number>([["0", 0], ["1", 0], ["2", 0], ["3", 0], ["4 et +", 0]]);
  for (const e of list) {
    const n = e.enfantsCharge;
    const k = n >= 4 ? "4 et +" : String(n);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Array.from(m.entries()).map(([name, value]) => ({ name, value }));
}

export function parRenouvellements(list: EnrichedEmployee[]): Bucket[] {
  const m = new Map<string, number>();
  for (const e of list) {
    const k = e.nombreRenouvellements === 0 ? "Aucun" : `${e.nombreRenouvellements} renouvellement(s)`;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return tri(m);
}

export function echeancesParMois(list: EnrichedEmployee[]): Bucket[] {
  const now = new Date();
  const result: Bucket[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    result.push({ name: `${MOIS_FR[d.getMonth()]!.slice(0, 3)} ${d.getFullYear()}`, value: 0 });
  }
  for (const e of list) {
    const fin = toDate(e.dateFin ?? e.dateFinCalculee);
    if (!fin) continue;
    const diffMonths = (fin.getFullYear() - now.getFullYear()) * 12 + (fin.getMonth() - now.getMonth());
    if (diffMonths >= 0 && diffMonths < 12) {
      result[diffMonths]!.value += 1;
    }
  }
  return result;
}

export function masseSalarialeParService(list: EnrichedEmployee[]): Bucket[] {
  const m = new Map<string, number>();
  for (const e of list) {
    const k = e.service || "Non renseigné";
    m.set(k, (m.get(k) ?? 0) + e.cotisations.salaireBrut);
  }
  return tri(m).map((b) => ({ ...b, value: Math.round(b.value) }));
}

export function ventilationCharges(list: EnrichedEmployee[]): Bucket[] {
  const totaux = list.reduce(
    (acc, e) => {
      acc.net += e.cotisations.netAPayer;
      acc.cnssSal += e.cotisations.cnssSalarie;
      acc.cnamuSal += e.cotisations.cnamuSalarie;
      acc.iuts += e.cotisations.iuts;
      acc.effortPaix += e.cotisations.effortPaix;
      acc.chargesPatronales += e.cotisations.chargesPatronales;
      return acc;
    },
    { net: 0, cnssSal: 0, cnamuSal: 0, iuts: 0, effortPaix: 0, chargesPatronales: 0 }
  );
  return [
    { name: "Net à payer", value: Math.round(totaux.net) },
    { name: "CNSS salarié", value: Math.round(totaux.cnssSal) },
    { name: "CNAMU salarié", value: Math.round(totaux.cnamuSal) },
    { name: "IUTS", value: Math.round(totaux.iuts) },
    { name: "Effort de paix", value: Math.round(totaux.effortPaix) },
    { name: "Charges patronales", value: Math.round(totaux.chargesPatronales) },
  ];
}

export function parServiceEtType(list: EnrichedEmployee[]): { service: string; CDI: number; CDD: number; Prestation: number; Stage: number }[] {
  const m = new Map<string, { service: string; CDI: number; CDD: number; Prestation: number; Stage: number }>();
  for (const e of list) {
    const k = e.service || "Non renseigné";
    if (!m.has(k)) m.set(k, { service: k, CDI: 0, CDD: 0, Prestation: 0, Stage: 0 });
    const row = m.get(k)!;
    row[e.typeContrat as "CDI" | "CDD" | "Prestation" | "Stage"] += 1;
  }
  return Array.from(m.values());
}
