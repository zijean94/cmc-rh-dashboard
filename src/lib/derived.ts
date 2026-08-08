import type { Employee, Settings } from "@/db/schema";
import { calculateAge, calculateAnciennete, calculateEndDate, calculateRetirementDate, contractStatus, daysBetween, retirementPalier } from "@/lib/dates";
import { calculerCotisations, calculerPartsFiscales } from "@/lib/payroll";

export function seuilAlertePour(typeContrat: string, settings: Settings): number {
  if (typeContrat === "CDD") return settings.seuilAlerteCddMois;
  if (typeContrat === "Prestation") return settings.seuilAlertePrestationMois;
  if (typeContrat === "Stage") return settings.seuilAlerteStageMois;
  return settings.seuilAlerteCddMois;
}

export function enrichEmployee(emp: Employee, settings: Settings) {
  const age = calculateAge(emp.dateNaissance);
  const anciennete = calculateAnciennete(emp.dateDebut);
  const dateFinCalculee = emp.typeContrat === "CDI" ? null : calculateEndDate(emp.dateDebut, emp.dureeContratMois);
  const partsFiscales = calculerPartsFiscales(emp.situationMatrimoniale, emp.enfantsCharge);
  const cotisations = calculerCotisations(emp.salaireBrutMensuel, emp.iutsMensuel, emp.typeContrat, settings);

  const ageRetraiteApplicable = emp.ageDepartRetraitePersonnalise && emp.ageDepartRetraitePersonnalise > 0
    ? emp.ageDepartRetraitePersonnalise
    : settings.ageRetraiteGeneral;
  const dateRetraite = calculateRetirementDate(emp.dateNaissance, ageRetraiteApplicable);
  const joursAvantRetraite = dateRetraite ? daysBetween(new Date(), dateRetraite) : null;
  const palierRetraite = dateRetraite
    ? retirementPalier(joursAvantRetraite, {
        s12: settings.retraiteSeuil12Mois,
        s6: settings.retraiteSeuil6Mois,
        s3: settings.retraiteSeuil3Mois,
        s1: settings.retraiteSeuil1Mois,
      })
    : null;

  const seuilAlerte = seuilAlertePour(emp.typeContrat, settings);
  const statutContrat = emp.typeContrat === "CDI" ? "en_cours" : contractStatus(emp.dateFin ?? dateFinCalculee, seuilAlerte);
  const joursRestantsContrat = emp.typeContrat === "CDI" ? null : (() => {
    const fin = emp.dateFin ?? dateFinCalculee;
    if (!fin) return null;
    return daysBetween(new Date(), typeof fin === "string" ? new Date(fin) : fin);
  })();

  return {
    ...emp,
    age,
    ancienneteAnnees: anciennete?.annees ?? null,
    ancienneteMois: anciennete?.mois ?? null,
    dateFinCalculee: dateFinCalculee ? dateFinCalculee.toISOString().slice(0, 10) : null,
    partsFiscales,
    cotisations,
    ageRetraiteApplicable,
    dateRetraite: dateRetraite ? dateRetraite.toISOString().slice(0, 10) : null,
    joursAvantRetraite,
    palierRetraite,
    statutContrat,
    joursRestantsContrat,
    seuilAlerteMois: seuilAlerte,
  };
}

export type EnrichedEmployee = ReturnType<typeof enrichEmployee>;
