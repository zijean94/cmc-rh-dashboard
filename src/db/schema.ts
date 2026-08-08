import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  date,
  boolean,
  timestamp,
  serial,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const TYPES_CONTRAT = ["CDI", "CDD", "Prestation", "Stage"] as const;
export type TypeContrat = (typeof TYPES_CONTRAT)[number];

export const CATEGORIES = ["salarie", "prestataire", "stagiaire"] as const;
export type Categorie = (typeof CATEGORIES)[number];

export function categorieFromTypeContrat(type: string): Categorie {
  if (type === "CDI" || type === "CDD") return "salarie";
  if (type === "Prestation") return "prestataire";
  return "stagiaire";
}

export const employees = pgTable(
  "employees",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    numeroOrdre: serial("numero_ordre").notNull(),
    nom: text("nom").notNull(),
    prenom: text("prenom").notNull(),
    sexe: text("sexe").notNull().default("M"), // 'M' | 'F'
    dateNaissance: date("date_naissance"),
    situationMatrimoniale: text("situation_matrimoniale").notNull().default("Célibataire"),
    enfantsCharge: integer("enfants_charge").notNull().default(0),
    service: text("service").notNull().default(""),
    fonction: text("fonction").notNull().default(""),
    typeContrat: text("type_contrat").notNull().default("CDI"),
    categorie: text("categorie").notNull().default("salarie"), // salarie | prestataire | stagiaire (dénormalisé pour filtrage rapide)
    dateDebut: date("date_debut"),
    dureeContratMois: integer("duree_contrat_mois"),
    dateFin: date("date_fin"),
    nombreRenouvellements: integer("nombre_renouvellements").notNull().default(0),
    responsable: text("responsable").notNull().default(""),
    ageDepartRetraitePersonnalise: integer("age_depart_retraite_personnalise").notNull().default(0),
    salaireBrutMensuel: numeric("salaire_brut_mensuel", { precision: 14, scale: 2 }).notNull().default("0"),
    iutsMensuel: numeric("iuts_mensuel", { precision: 14, scale: 2 }).notNull().default("0"),
    estActif: boolean("est_actif").notNull().default(true),
    notes: text("notes").notNull().default(""),
    dateCreation: timestamp("date_creation", { withTimezone: true }).notNull().default(sql`now()`),
    dateModification: timestamp("date_modification", { withTimezone: true }).notNull().default(sql`now()`),
  },
  (t) => [
    index("idx_employees_categorie").on(t.categorie),
    index("idx_employees_type_contrat").on(t.typeContrat),
    index("idx_employees_service").on(t.service),
    index("idx_employees_est_actif").on(t.estActif),
  ]
);

export const salaryHistory = pgTable(
  "salary_history",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    annee: integer("annee").notNull(),
    salaireBrutMensuel: numeric("salaire_brut_mensuel", { precision: 14, scale: 2 }).notNull().default("0"),
    iutsMensuel: numeric("iuts_mensuel", { precision: 14, scale: 2 }).notNull().default("0"),
    commentaire: text("commentaire").notNull().default(""),
    dateCreation: timestamp("date_creation", { withTimezone: true }).notNull().default(sql`now()`),
    dateModification: timestamp("date_modification", { withTimezone: true }).notNull().default(sql`now()`),
  },
  (t) => [
    unique("uq_salary_history_employee_annee").on(t.employeeId, t.annee),
    index("idx_salary_history_employee").on(t.employeeId),
  ]
);

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull().unique(),
});

export const responsables = pgTable("responsables", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull().unique(),
});

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),

  // A. Établissement
  etablissementNom: text("etablissement_nom").notNull().default("Centre Médico-Chirurgical de Ouagadougou"),
  etablissementSigle: text("etablissement_sigle").notNull().default("CMC"),
  etablissementVille: text("etablissement_ville").notNull().default("Ouagadougou"),
  etablissementPays: text("etablissement_pays").notNull().default("Burkina Faso"),
  etablissementDirection: text("etablissement_direction").notNull().default("Direction des Ressources Humaines"),
  etablissementDevise: text("etablissement_devise").notNull().default("FCFA"),
  etablissementTelephone: text("etablissement_telephone").notNull().default(""),
  etablissementEmail: text("etablissement_email").notNull().default(""),

  // B. Taux (en %)
  tauxCnssSalarie: numeric("taux_cnss_salarie", { precision: 6, scale: 3 }).notNull().default("5.5"),
  tauxCnssEmployeur: numeric("taux_cnss_employeur", { precision: 6, scale: 3 }).notNull().default("16"),
  tauxCnamuSalarie: numeric("taux_cnamu_salarie", { precision: 6, scale: 3 }).notNull().default("2.5"),
  tauxCnamuEmployeur: numeric("taux_cnamu_employeur", { precision: 6, scale: 3 }).notNull().default("2.5"),
  tauxEffortPaix: numeric("taux_effort_paix", { precision: 6, scale: 3 }).notNull().default("1"),
  seuilEffortPaix: numeric("seuil_effort_paix", { precision: 14, scale: 2 }).notNull().default("100000"),
  assujettirPrestations: boolean("assujettir_prestations").notNull().default(false),
  assujettirStages: boolean("assujettir_stages").notNull().default(false),

  // C. Règles
  cddRenouvellementsMax: integer("cdd_renouvellements_max").notNull().default(2),
  cddDureeMaxMois: integer("cdd_duree_max_mois").notNull().default(60),
  stageDureeMaxMois: integer("stage_duree_max_mois").notNull().default(12),
  prestationRenouvellementsMax: integer("prestation_renouvellements_max").notNull().default(0), // 0 = illimité
  ageMinEmbauche: integer("age_min_embauche").notNull().default(18),
  ageRetraiteGeneral: integer("age_retraite_general").notNull().default(60),
  dureeDefautCddMois: integer("duree_defaut_cdd_mois").notNull().default(12),
  dureeDefautPrestationMois: integer("duree_defaut_prestation_mois").notNull().default(12),
  dureeDefautStageMois: integer("duree_defaut_stage_mois").notNull().default(6),

  // D. Alertes contractuelles
  seuilAlerteCddMois: integer("seuil_alerte_cdd_mois").notNull().default(3),
  seuilAlertePrestationMois: integer("seuil_alerte_prestation_mois").notNull().default(1),
  seuilAlerteStageMois: integer("seuil_alerte_stage_mois").notNull().default(1),
  horizonVeilleMois: integer("horizon_veille_mois").notNull().default(6),
  sonActifDefaut: boolean("son_actif_defaut").notNull().default(true),

  // E. Retraite
  retraiteSeuil12Mois: integer("retraite_seuil_12_mois").notNull().default(12),
  retraiteSeuil6Mois: integer("retraite_seuil_6_mois").notNull().default(6),
  retraiteSeuil3Mois: integer("retraite_seuil_3_mois").notNull().default(3),
  retraiteSeuil1Mois: integer("retraite_seuil_1_mois").notNull().default(1),
  retraitePreavisMois: integer("retraite_preavis_mois").notNull().default(3),
  retraiteAlerteSonore: boolean("retraite_alerte_sonore").notNull().default(true),
  conserverRetraitesDansEffectifs: boolean("conserver_retraites_dans_effectifs").notNull().default(false),

  // G. Affichage
  theme: text("theme").notNull().default("systeme"), // clair | sombre | systeme
  rubanParDefaut: text("ruban_par_defaut").notNull().default("salarie"),
  lignesParPage: integer("lignes_par_page").notNull().default(25),
  introAOuverture: boolean("intro_a_ouverture").notNull().default(true),
  historiqueGraphiques: boolean("historique_graphiques").notNull().default(true),

  dateModification: timestamp("date_modification", { withTimezone: true }).notNull().default(sql`now()`),
});

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;
export type SalaryHistoryEntry = typeof salaryHistory.$inferSelect;
export type NewSalaryHistoryEntry = typeof salaryHistory.$inferInsert;
export type Settings = typeof settings.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Responsable = typeof responsables.$inferSelect;
