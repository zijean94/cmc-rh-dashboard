import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq, ne } from "drizzle-orm";
import { enrichEmployee } from "@/lib/derived";
import { getSettings } from "@/lib/settings";

export async function computeContractAlerts() {
  const settings = await getSettings();
  const rows = await db.select().from(employees).where(ne(employees.typeContrat, "CDI"));
  const actifs = rows.filter((r) => r.estActif);
  const enriched = actifs.map((r) => enrichEmployee(r, settings));

  const alertes = enriched
    .filter((e) => e.statutContrat === "expire" || e.statutContrat === "echeance_proche")
    .map((e) => {
      const dureeJoursTotale = e.dureeContratMois ? e.dureeContratMois * 30.44 : null;
      const progression =
        dureeJoursTotale && e.joursRestantsContrat !== null
          ? Math.min(100, Math.max(0, Math.round(((dureeJoursTotale - e.joursRestantsContrat) / dureeJoursTotale) * 100)))
          : null;
      return {
        id: e.id,
        nom: e.nom,
        prenom: e.prenom,
        categorie: e.categorie,
        typeContrat: e.typeContrat,
        service: e.service,
        fonction: e.fonction,
        responsable: e.responsable,
        dateFin: e.dateFin ?? e.dateFinCalculee,
        joursRestants: e.joursRestantsContrat,
        statut: e.statutContrat as "expire" | "echeance_proche",
        progression,
        couleur: e.statutContrat === "expire" ? "rouge" : "orange",
      };
    })
    .sort((a, b) => (a.joursRestants ?? 0) - (b.joursRestants ?? 0));

  return {
    total: alertes.length,
    expires: alertes.filter((a) => a.statut === "expire").length,
    echeanceProche: alertes.filter((a) => a.statut === "echeance_proche").length,
    items: alertes,
  };
}

export async function computeRetirementAlerts() {
  const settings = await getSettings();
  const rows = await db.select().from(employees).where(eq(employees.estActif, true));
  const enriched = rows.map((r) => enrichEmployee(r, settings));

  const alertes = enriched
    .filter((e) => e.palierRetraite && e.palierRetraite !== "plus_1_an")
    .map((e) => ({
      id: e.id,
      nom: e.nom,
      prenom: e.prenom,
      categorie: e.categorie,
      service: e.service,
      fonction: e.fonction,
      responsable: e.responsable,
      dateRetraite: e.dateRetraite,
      joursAvantRetraite: e.joursAvantRetraite,
      palier: e.palierRetraite,
      preavisANotifier: e.joursAvantRetraite !== null && e.joursAvantRetraite > 0 && e.joursAvantRetraite <= settings.retraitePreavisMois * 30.44,
      couleur: "violet" as const,
    }))
    .sort((a, b) => (a.joursAvantRetraite ?? 0) - (b.joursAvantRetraite ?? 0));

  return {
    total: alertes.length,
    preavisANotifier: alertes.filter((a) => a.preavisANotifier).length,
    items: alertes,
  };
}
