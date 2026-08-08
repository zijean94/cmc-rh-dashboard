import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq } from "drizzle-orm";
import { enrichEmployee } from "@/lib/derived";
import { getSettings } from "@/lib/settings";
import { toDate } from "@/lib/dates";

export async function computeRetirementAnalysis(categorie?: string) {
  const settings = await getSettings();
  const rows = await db.select().from(employees).where(eq(employees.estActif, true));
  const filtered = categorie && categorie !== "all" ? rows.filter((r) => r.categorie === categorie) : rows;
  const enriched = filtered.map((r) => enrichEmployee(r, settings));

  const paliers = {
    plus_1_an: enriched.filter((e) => e.palierRetraite === "plus_1_an"),
    moins_12_mois: enriched.filter((e) => e.palierRetraite === "moins_12_mois"),
    moins_6_mois: enriched.filter((e) => e.palierRetraite === "moins_6_mois"),
    moins_3_mois: enriched.filter((e) => e.palierRetraite === "moins_3_mois"),
    moins_1_mois: enriched.filter((e) => e.palierRetraite === "moins_1_mois"),
    retraite: enriched.filter((e) => e.palierRetraite === "retraite"),
  };

  const horizon12Mois = [...paliers.moins_12_mois, ...paliers.moins_6_mois, ...paliers.moins_3_mois, ...paliers.moins_1_mois];
  const masseSalarialeConcernee = Math.round(horizon12Mois.reduce((s, e) => s + e.cotisations.salaireBrut, 0));
  const coutEmployeurConcerne = Math.round(horizon12Mois.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0));

  const agesDepart = enriched.map((e) => e.ageRetraiteApplicable).filter((a): a is number => !!a);
  const ageMoyenDepart = agesDepart.length ? Math.round((agesDepart.reduce((a, b) => a + b, 0) / agesDepart.length) * 10) / 10 : null;

  const departsParAnnee: Record<string, number> = {};
  const currentYear = new Date().getFullYear();
  for (let y = currentYear; y <= currentYear + 6; y++) departsParAnnee[String(y)] = 0;
  for (const e of enriched) {
    const d = toDate(e.dateRetraite);
    if (d) {
      const y = d.getFullYear();
      if (y >= currentYear && y <= currentYear + 6) {
        departsParAnnee[String(y)] = (departsParAnnee[String(y)] ?? 0) + 1;
      }
    }
  }

  const impactBudgetaire = Object.entries(departsParAnnee).map(([annee, nb]) => {
    const employesAnnee = enriched.filter((e) => {
      const d = toDate(e.dateRetraite);
      return d && String(d.getFullYear()) === annee;
    });
    return {
      annee,
      nombreDeparts: nb,
      coutEmployeurLibere: Math.round(employesAnnee.reduce((s, e) => s + e.cotisations.coutAnnuelEmployeur, 0)),
    };
  });

  const preavisANotifier = enriched
    .filter((e) => e.joursAvantRetraite !== null && e.joursAvantRetraite > 0 && e.joursAvantRetraite <= settings.retraitePreavisMois * 30.44)
    .sort((a, b) => (a.joursAvantRetraite ?? 0) - (b.joursAvantRetraite ?? 0));

  return {
    seuils: {
      s12: settings.retraiteSeuil12Mois,
      s6: settings.retraiteSeuil6Mois,
      s3: settings.retraiteSeuil3Mois,
      s1: settings.retraiteSeuil1Mois,
      preavis: settings.retraitePreavisMois,
    },
    synthese: {
      moins1Mois: paliers.moins_1_mois.length,
      moins3Mois: paliers.moins_3_mois.length,
      moins6Mois: paliers.moins_6_mois.length,
      moins12Mois: paliers.moins_12_mois.length,
      dejaRetraites: paliers.retraite.length,
      plusUnAn: paliers.plus_1_an.length,
      ageMoyenDepart,
      masseSalarialeConcernee,
      coutEmployeurConcerne,
    },
    departsParAnnee: Object.entries(departsParAnnee).map(([annee, nombre]) => ({ annee, nombre })),
    departsParPalier: [
      { palier: "Retraité", nombre: paliers.retraite.length },
      { palier: "< 1 mois", nombre: paliers.moins_1_mois.length },
      { palier: "< 3 mois", nombre: paliers.moins_3_mois.length },
      { palier: "< 6 mois", nombre: paliers.moins_6_mois.length },
      { palier: "< 12 mois", nombre: paliers.moins_12_mois.length },
      { palier: "> 1 an", nombre: paliers.plus_1_an.length },
    ],
    impactBudgetaire,
    listeSuivi: enriched
      .filter((e) => e.palierRetraite !== "plus_1_an")
      .sort((a, b) => (a.joursAvantRetraite ?? 0) - (b.joursAvantRetraite ?? 0))
      .map((e) => ({
        id: e.id,
        nom: e.nom,
        prenom: e.prenom,
        service: e.service,
        fonction: e.fonction,
        dateNaissance: e.dateNaissance,
        age: e.age,
        ageRetraiteApplicable: e.ageRetraiteApplicable,
        dateRetraite: e.dateRetraite,
        joursAvantRetraite: e.joursAvantRetraite,
        palier: e.palierRetraite,
      })),
    preavisANotifier: preavisANotifier.map((e) => ({
      id: e.id,
      nom: e.nom,
      prenom: e.prenom,
      service: e.service,
      dateRetraite: e.dateRetraite,
      joursAvantRetraite: e.joursAvantRetraite,
    })),
  };
}
