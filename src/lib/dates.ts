import {
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarYears,
  format,
  isValid,
  parseISO,
} from "date-fns";
import { fr } from "date-fns/locale";

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = typeof value === "string" ? parseISO(value) : value;
  return isValid(d) ? d : null;
}

export function formatDateFr(value: string | Date | null | undefined, motif = "—"): string {
  const d = toDate(value);
  if (!d) return motif;
  return format(d, "dd/MM/yyyy", { locale: fr });
}

export function formatDateISO(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

export function calculateAge(dateNaissance: string | Date | null | undefined, atDate: Date = new Date()): number | null {
  const d = toDate(dateNaissance);
  if (!d) return null;
  return differenceInCalendarYears(atDate, d);
}

export function calculateEndDate(dateDebut: string | Date | null | undefined, dureeMois: number | null | undefined): Date | null {
  const d = toDate(dateDebut);
  if (!d || !dureeMois) return null;
  const fin = addMonths(d, dureeMois);
  fin.setDate(fin.getDate() - 1);
  return fin;
}

export function calculateRetirementDate(
  dateNaissance: string | Date | null | undefined,
  ageDepart: number
): Date | null {
  const d = toDate(dateNaissance);
  if (!d) return null;
  const dep = new Date(d);
  dep.setFullYear(dep.getFullYear() + ageDepart);
  return dep;
}

export function monthsBetween(d1: Date, d2: Date): number {
  return differenceInCalendarMonths(d2, d1);
}

export function daysBetween(d1: Date, d2: Date): number {
  return differenceInCalendarDays(d2, d1);
}

export function calculateAnciennete(dateDebut: string | Date | null | undefined, atDate: Date = new Date()): { annees: number; mois: number } | null {
  const d = toDate(dateDebut);
  if (!d) return null;
  const totalMois = Math.max(0, differenceInCalendarMonths(atDate, d));
  return { annees: Math.floor(totalMois / 12), mois: totalMois % 12 };
}

export function formatMontant(value: number | string | null | undefined, devise = "FCFA"): string {
  const n = typeof value === "string" ? parseFloat(value) : value ?? 0;
  const arrondi = Math.round(n || 0);
  return `${arrondi.toLocaleString("fr-FR")} ${devise}`;
}

export function formatNombre(value: number | string | null | undefined, decimales = 0): string {
  const n = typeof value === "string" ? parseFloat(value) : value ?? 0;
  return (n || 0).toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export const MOIS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export function retirementPalier(
  joursRestants: number | null,
  seuils: { s12: number; s6: number; s3: number; s1: number }
): "retraite" | "moins_1_mois" | "moins_3_mois" | "moins_6_mois" | "moins_12_mois" | "plus_1_an" {
  if (joursRestants === null) return "plus_1_an";
  if (joursRestants <= 0) return "retraite";
  const mois = joursRestants / 30.44;
  if (mois <= seuils.s1) return "moins_1_mois";
  if (mois <= seuils.s3) return "moins_3_mois";
  if (mois <= seuils.s6) return "moins_6_mois";
  if (mois <= seuils.s12) return "moins_12_mois";
  return "plus_1_an";
}

export function contractStatus(
  dateFin: string | Date | null | undefined,
  seuilAlerteMois: number,
  atDate: Date = new Date()
): "indetermine" | "expire" | "echeance_proche" | "en_cours" {
  const d = toDate(dateFin);
  if (!d) return "indetermine";
  const jours = differenceInCalendarDays(d, atDate);
  if (jours < 0) return "expire";
  const seuilJours = seuilAlerteMois * 30.44;
  if (jours <= seuilJours) return "echeance_proche";
  return "en_cours";
}
