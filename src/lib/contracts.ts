import type { Settings } from "@/db/schema";

export interface ContractCheckInput {
  typeContrat: string;
  dureeContratMois: number | null | undefined;
  nombreRenouvellements: number;
}

export interface ContractCheckResult {
  valide: boolean;
  messages: string[];
  alerteApprochePlafond: boolean;
}

/**
 * Vérifie les règles CDD (renouvellements max, durée totale max) et stage (durée max conseillée).
 * La durée totale considérée = dureeContratMois * (nombreRenouvellements + 1), approximation
 * du cumul des renouvellements pour un contrat de durée fixe reconduit à l'identique.
 */
export function checkContractRules(input: ContractCheckInput, settings: Settings): ContractCheckResult {
  const messages: string[] = [];
  let valide = true;
  let alerteApprochePlafond = false;

  if (input.typeContrat === "CDD") {
    if (input.nombreRenouvellements > settings.cddRenouvellementsMax) {
      valide = false;
      messages.push(
        `Le nombre de renouvellements (${input.nombreRenouvellements}) dépasse le plafond autorisé de ${settings.cddRenouvellementsMax} pour un CDD. Au-delà, le contrat doit être requalifié en CDI.`
      );
    } else if (input.nombreRenouvellements === settings.cddRenouvellementsMax) {
      alerteApprochePlafond = true;
      messages.push(`Ce CDD a atteint le plafond de ${settings.cddRenouvellementsMax} renouvellement(s). Le prochain renouvellement nécessite une requalification en CDI.`);
    }

    const dureeTotale = (input.dureeContratMois ?? 0) * (input.nombreRenouvellements + 1);
    if (dureeTotale > settings.cddDureeMaxMois) {
      valide = false;
      messages.push(
        `La durée cumulée estimée (${dureeTotale} mois) dépasse la durée maximale autorisée de ${settings.cddDureeMaxMois} mois pour un CDD.`
      );
    } else if (dureeTotale >= settings.cddDureeMaxMois * 0.85) {
      alerteApprochePlafond = true;
      messages.push(`La durée cumulée estimée (${dureeTotale} mois) approche la durée maximale autorisée (${settings.cddDureeMaxMois} mois).`);
    }
  }

  if (input.typeContrat === "Prestation") {
    if (settings.prestationRenouvellementsMax > 0 && input.nombreRenouvellements > settings.prestationRenouvellementsMax) {
      valide = false;
      messages.push(
        `Le nombre de renouvellements (${input.nombreRenouvellements}) dépasse le plafond configuré de ${settings.prestationRenouvellementsMax} pour un contrat de prestation.`
      );
    }
  }

  if (input.typeContrat === "Stage") {
    if ((input.dureeContratMois ?? 0) > settings.stageDureeMaxMois) {
      messages.push(
        `La durée du stage (${input.dureeContratMois} mois) dépasse la durée maximale conseillée de ${settings.stageDureeMaxMois} mois.`
      );
      alerteApprochePlafond = true;
    }
  }

  return { valide, messages, alerteApprochePlafond };
}
