import { db } from "./index";
import { settings, services, responsables } from "./schema";
import { eq } from "drizzle-orm";

const SERVICES_DEFAUT = [
  "Direction",
  "Administration & Finances",
  "Ressources Humaines",
  "Bloc Opératoire",
  "Maternité",
  "Infirmerie / Hospitalisation",
  "Pharmacie",
  "Laboratoire",
  "Imagerie Médicale",
  "Anesthésie-Réanimation",
  "Consultations Externes",
  "Accueil & Caisse",
  "Hygiène & Logistique",
  "Sécurité",
];

async function main() {
  const existing = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (!existing[0]) {
    await db.insert(settings).values({ id: 1 });
    console.log("Paramètres par défaut initialisés.");
  } else {
    console.log("Paramètres déjà existants — conservés tels quels.");
  }

  for (const nom of SERVICES_DEFAUT) {
    await db.insert(services).values({ nom }).onConflictDoNothing();
  }
  console.log(`Liste de services initialisée (${SERVICES_DEFAUT.length} entrées, doublons ignorés).`);

  const respExisting = await db.select().from(responsables).limit(1);
  if (!respExisting[0]) {
    await db.insert(responsables).values({ nom: "Direction des Ressources Humaines" }).onConflictDoNothing();
  }

  console.log("Amorçage terminé. Aucune donnée d'employé fictive n'a été créée.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Erreur lors de l'amorçage :", err);
  process.exit(1);
});
