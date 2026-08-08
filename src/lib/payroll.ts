import type { Settings } from "@/db/schema";

export interface CotisationsResult {
  assujetti: boolean;
  salaireBrut: number;
  iuts: number;
  cnssSalarie: number;
  cnssEmployeur: number;
  cnamuSalarie: number;
  cnamuEmployeur: number;
  baseEffortPaix: number;
  effortPaix: number;
  totalRetenues: number;
  netAPayer: number;
  totalCnss: number;
  totalCnamu: number;
  chargesPatronales: number;
  coutTotalEmployeur: number;
  salaireAnnuelBrut: number;
  netAnnuel: number;
  coutAnnuelEmployeur: number;
  blocEmployeur: {
    cnssEmployeur: number;
    cnamuEmployeur: number;
    totalChargesPatronales: number;
    coutTotalEmployeur: number;
  };
  blocTravailleur: {
    cnssTravailleur: number;
    cnamuTravailleur: number;
    iuts: number;
    effortPaix: number;
    totalRetenues: number;
    netAPayer: number;
  };
}

export type SettingsRates = Pick<
  Settings,
  | "tauxCnssSalarie"
  | "tauxCnssEmployeur"
  | "tauxCnamuSalarie"
  | "tauxCnamuEmployeur"
  | "tauxEffortPaix"
  | "seuilEffortPaix"
  | "assujettirPrestations"
  | "assujettirStages"
>;

function n(v: string | number): number {
  return typeof v === "string" ? parseFloat(v) || 0 : v || 0;
}

export function estAssujetti(typeContrat: string, settings: SettingsRates): boolean {
  if (typeContrat === "CDI" || typeContrat === "CDD") return true;
  if (typeContrat === "Prestation") return settings.assujettirPrestations;
  if (typeContrat === "Stage") return settings.assujettirStages;
  return false;
}

export function calculerCotisations(
  salaireBrutInput: number | string,
  iutsInput: number | string,
  typeContrat: string,
  settings: SettingsRates
): CotisationsResult {
  const brut = Math.max(0, n(salaireBrutInput));
  const iuts = Math.max(0, n(iutsInput));
  const assujetti = estAssujetti(typeContrat, settings);

  const tauxCnssSal = n(settings.tauxCnssSalarie) / 100;
  const tauxCnssEmp = n(settings.tauxCnssEmployeur) / 100;
  const tauxCnamuSal = n(settings.tauxCnamuSalarie) / 100;
  const tauxCnamuEmp = n(settings.tauxCnamuEmployeur) / 100;
  const tauxEffortPaix = n(settings.tauxEffortPaix) / 100;
  const seuilEffortPaix = n(settings.seuilEffortPaix);

  const cnssSalarie = assujetti ? brut * tauxCnssSal : 0;
  const cnssEmployeur = assujetti ? brut * tauxCnssEmp : 0;
  const cnamuSalarie = assujetti ? brut * tauxCnamuSal : 0;
  const cnamuEmployeur = assujetti ? brut * tauxCnamuEmp : 0;

  const baseEffortPaix = brut - cnssSalarie - cnamuSalarie - iuts;
  const effortPaix = assujetti && baseEffortPaix >= seuilEffortPaix ? baseEffortPaix * tauxEffortPaix : 0;

  const totalRetenues = cnssSalarie + cnamuSalarie + iuts + effortPaix;
  const netAPayer = brut - totalRetenues;
  const totalCnss = cnssSalarie + cnssEmployeur;
  const totalCnamu = cnamuSalarie + cnamuEmployeur;
  const chargesPatronales = cnssEmployeur + cnamuEmployeur;
  const coutTotalEmployeur = brut + chargesPatronales;

  return {
    assujetti,
    salaireBrut: brut,
    iuts,
    cnssSalarie,
    cnssEmployeur,
    cnamuSalarie,
    cnamuEmployeur,
    baseEffortPaix: Math.max(0, baseEffortPaix),
    effortPaix,
    totalRetenues,
    netAPayer,
    totalCnss,
    totalCnamu,
    chargesPatronales,
    coutTotalEmployeur,
    salaireAnnuelBrut: brut * 12,
    netAnnuel: netAPayer * 12,
    coutAnnuelEmployeur: coutTotalEmployeur * 12,
    blocEmployeur: {
      cnssEmployeur,
      cnamuEmployeur,
      totalChargesPatronales: chargesPatronales,
      coutTotalEmployeur,
    },
    blocTravailleur: {
      cnssTravailleur: cnssSalarie,
      cnamuTravailleur: cnamuSalarie,
      iuts,
      effortPaix,
      totalRetenues,
      netAPayer,
    },
  };
}

/**
 * Parts fiscales (quotient familial) — indicatif uniquement, l'IUTS étant saisi manuellement.
 * Barème classique CGI zone UEMOA : 1 part de base, 1,5 si marié(e) ou 1 enfant, +0,5/enfant supp., plafond 5.
 */
export function calculerPartsFiscales(situationMatrimoniale: string, enfantsCharge: number): number {
  const marie = situationMatrimoniale === "Marié(e)";
  const enfants = Math.max(0, enfantsCharge || 0);
  let parts = 1;
  if (marie && enfants === 0) parts = 1.5;
  else if (!marie && enfants >= 1) parts = 1.5;
  else if (marie && enfants >= 1) parts = 1.5;

  const enfantsSupplementaires = marie ? enfants : Math.max(0, enfants - 1);
  parts += enfantsSupplementaires * 0.5;

  return Math.min(5, parts);
}
