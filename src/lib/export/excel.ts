import ExcelJS from "exceljs";
import { db } from "@/db";
import { employees, salaryHistory } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { enrichEmployee, type EnrichedEmployee } from "@/lib/derived";
import { computeMonthlyStats, computeAnnualStats } from "@/lib/stats";
import { computeContractAlerts, computeRetirementAlerts } from "@/lib/alerts";
import { computeRetirementAnalysis } from "@/lib/retirement";
import { formatDateFr } from "@/lib/dates";
import {
  autoWidth,
  couleurStatutContrat,
  FORMAT_DATE,
  FORMAT_MONTANT,
  LABEL_CATEGORIE,
  LABEL_STATUT_CONTRAT,
  nouveauClasseur,
  styleEnteteColonnes,
  styleTitre,
} from "./excel-helpers";
import type { Settings } from "@/db/schema";

const COLONNES_AGENT = [
  "N°", "Nom", "Prénom", "Sexe", "Date naissance", "Âge", "Situation matrimoniale", "Enfants à charge",
  "Parts fiscales", "Service", "Fonction", "Type contrat", "Date début", "Durée (mois)", "Date fin",
  "Renouvellements", "Responsable", "Statut contrat", "Ancienneté", "Âge retraite", "Date retraite",
  "Salaire brut", "IUTS", "CNSS salarié", "CNAMU salarié", "Effort de paix", "Net à payer",
  "CNSS employeur", "CNAMU employeur", "Coût employeur", "Notes",
];

function ligneAgent(e: EnrichedEmployee): (string | number | null)[] {
  return [
    e.numeroOrdre,
    e.nom,
    e.prenom,
    e.sexe,
    formatDateFr(e.dateNaissance),
    e.age ?? "",
    e.situationMatrimoniale,
    e.enfantsCharge,
    e.partsFiscales,
    e.service,
    e.fonction,
    e.typeContrat,
    formatDateFr(e.dateDebut),
    e.dureeContratMois ?? "",
    formatDateFr(e.dateFin ?? e.dateFinCalculee),
    e.nombreRenouvellements,
    e.responsable,
    LABEL_STATUT_CONTRAT[e.statutContrat] ?? e.statutContrat,
    e.ancienneteAnnees !== null ? `${e.ancienneteAnnees} an(s) ${e.ancienneteMois} mois` : "",
    e.ageRetraiteApplicable,
    formatDateFr(e.dateRetraite),
    e.cotisations.salaireBrut,
    e.cotisations.iuts,
    e.cotisations.cnssSalarie,
    e.cotisations.cnamuSalarie,
    e.cotisations.effortPaix,
    e.cotisations.netAPayer,
    e.cotisations.cnssEmployeur,
    e.cotisations.cnamuEmployeur,
    e.cotisations.coutTotalEmployeur,
    e.notes,
  ];
}

function ajouterFeuilleAgents(wb: ExcelJS.Workbook, nom: string, titre: string, liste: EnrichedEmployee[], settings: Settings) {
  const ws = wb.addWorksheet(nom, { views: [{ state: "frozen", ySplit: 4, xSplit: 3 }] });
  styleTitre(ws, `${settings.etablissementSigle} — ${titre}`, COLONNES_AGENT.length, `${settings.etablissementNom} · ${liste.length} agent(s) · Généré le ${formatDateFr(new Date())}`);
  ws.getRow(3).height = 4;

  const headerRow = 4;
  ws.getRow(headerRow).values = COLONNES_AGENT;
  styleEnteteColonnes(ws, headerRow);

  liste.forEach((e, idx) => {
    const rowIdx = headerRow + 1 + idx;
    const row = ws.getRow(rowIdx);
    row.values = ligneAgent(e);
    const bg = couleurStatutContrat(e.statutContrat);
    for (let c = 1; c <= COLONNES_AGENT.length; c++) {
      const cell = row.getCell(c);
      if ((rowIdx - headerRow) % 2 === 0) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      }
      cell.border = { bottom: { style: "hair", color: { argb: "FFE2E8F0" } } };
    }
    row.getCell(18).fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
    [22, 23, 24, 25, 26, 27, 28, 29, 30].forEach((c) => {
      row.getCell(c).numFmt = FORMAT_MONTANT;
    });
    [5, 13, 15, 21].forEach((c) => {
      // dates already formatted as text via formatDateFr; kept as text intentionally for readability
    });
  });

  if (liste.length > 0) {
    ws.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: COLONNES_AGENT.length } };
  }

  autoWidth(ws, COLONNES_AGENT.map((h) => h.length));
  ws.getColumn(2).width = 16;
  ws.getColumn(3).width = 14;
  ws.getColumn(10).width = 22;
  ws.getColumn(11).width = 20;
}

function ajouterFeuilleTableauDeBord(
  wb: ExcelJS.Workbook,
  settings: Settings,
  parCategorie: Record<string, EnrichedEmployee[]>
) {
  const ws = wb.addWorksheet("Tableau de bord");
  styleTitre(ws, `${settings.etablissementNom}`, 6, `${settings.etablissementDirection} · ${settings.etablissementVille}, ${settings.etablissementPays} · Rapport généré le ${formatDateFr(new Date())}`);
  ws.getRow(3).values = ["Tableau de bord RH & Masse salariale"];
  ws.getCell(3, 1).font = { bold: true, size: 13, color: { argb: "FF144EDE" } };
  ws.mergeCells(3, 1, 3, 6);

  let r = 5;
  const toutes = Object.values(parCategorie).flat();

  ws.getCell(r, 1).value = "Indicateur";
  ws.getCell(r, 2).value = "Valeur";
  styleEnteteColonnes(ws, r);
  r++;

  const kpis: [string, string | number][] = [
    ["Effectif total (toutes catégories)", toutes.length],
    ["— Personnel salarié (CDI/CDD)", parCategorie.salarie?.length ?? 0],
    ["— Prestataires de services", parCategorie.prestataire?.length ?? 0],
    ["— Stagiaires", parCategorie.stagiaire?.length ?? 0],
    ["Contrats à échéance proche", toutes.filter((e) => e.statutContrat === "echeance_proche").length],
    ["Contrats expirés", toutes.filter((e) => e.statutContrat === "expire").length],
    ["Départs retraite sous 12 mois", toutes.filter((e) => e.palierRetraite && e.palierRetraite !== "plus_1_an" && e.palierRetraite !== "retraite").length],
    ["Masse salariale brute mensuelle totale", toutes.reduce((s, e) => s + e.cotisations.salaireBrut, 0)],
    ["Net à payer mensuel total", toutes.reduce((s, e) => s + e.cotisations.netAPayer, 0)],
    ["Coût total employeur mensuel", toutes.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0)],
    ["Coût total employeur annuel", toutes.reduce((s, e) => s + e.cotisations.coutAnnuelEmployeur, 0)],
  ];

  for (const [label, val] of kpis) {
    ws.getCell(r, 1).value = label;
    ws.getCell(r, 2).value = val;
    if (typeof val === "number" && label.toLowerCase().includes("mensuel") || label.toLowerCase().includes("annuel")) {
      ws.getCell(r, 2).numFmt = FORMAT_MONTANT;
    }
    ws.getCell(r, 1).font = { bold: label.startsWith("Effectif") || label.startsWith("Masse") };
    r++;
  }

  autoWidth(ws, [45, 20]);
}

function ajouterFeuilleSyntheseRH(wb: ExcelJS.Workbook, settings: Settings, parCategorie: Record<string, EnrichedEmployee[]>) {
  const ws = wb.addWorksheet("Synthèse RH");
  const toutes = Object.values(parCategorie).flat();
  styleTitre(ws, "Synthèse RH", 4, `${toutes.length} agent(s) actif(s) toutes catégories confondues`);

  let r = 4;
  const section = (titre: string, entries: [string, number][]) => {
    ws.getCell(r, 1).value = titre;
    ws.getCell(r, 1).font = { bold: true, size: 12, color: { argb: "FF144EDE" } };
    r += 1;
    ws.getCell(r, 1).value = "Répartition";
    ws.getCell(r, 2).value = "Effectif";
    styleEnteteColonnes(ws, r);
    r += 1;
    for (const [k, v] of entries) {
      ws.getCell(r, 1).value = k;
      ws.getCell(r, 2).value = v;
      r += 1;
    }
    r += 1;
  };

  const count = (list: EnrichedEmployee[], key: (e: EnrichedEmployee) => string) => {
    const map = new Map<string, number>();
    for (const e of list) {
      const k = key(e) || "Non renseigné";
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  };

  section("Par catégorie", [
    ["Personnel salarié", parCategorie.salarie?.length ?? 0],
    ["Prestataires", parCategorie.prestataire?.length ?? 0],
    ["Stagiaires", parCategorie.stagiaire?.length ?? 0],
  ]);
  section("Par type de contrat", count(toutes, (e) => e.typeContrat));
  section("Par service", count(toutes, (e) => e.service));
  section("Par sexe", count(toutes, (e) => (e.sexe === "F" ? "Femmes" : "Hommes")));
  section("Par situation matrimoniale", count(toutes, (e) => e.situationMatrimoniale));

  autoWidth(ws, [35, 14]);
}

function ajouterFeuilleKpiDetailles(wb: ExcelJS.Workbook, settings: Settings, parCategorie: Record<string, EnrichedEmployee[]>) {
  const ws = wb.addWorksheet("KPI détaillés");
  const toutes = Object.values(parCategorie).flat();
  styleTitre(ws, "KPI détaillés", 3);
  let r = 4;
  ws.getCell(r, 1).value = "KPI";
  ws.getCell(r, 2).value = "Valeur";
  ws.getCell(r, 3).value = "Catégorie";
  styleEnteteColonnes(ws, r);
  r++;

  const anciennetesMois = toutes.map((e) => (e.ancienneteAnnees ?? 0) * 12 + (e.ancienneteMois ?? 0));
  const ages = toutes.map((e) => e.age).filter((a): a is number => a !== null);
  const femmes = toutes.filter((e) => e.sexe === "F").length;
  const enfants = toutes.reduce((s, e) => s + e.enfantsCharge, 0);
  const cdd = toutes.filter((e) => e.typeContrat === "CDD");
  const tauxRenouvellement = cdd.length ? (cdd.filter((e) => e.nombreRenouvellements > 0).length / cdd.length) * 100 : 0;

  const rhKpis: [string, string | number][] = [
    ["Effectif total", toutes.length],
    ["CDI", toutes.filter((e) => e.typeContrat === "CDI").length],
    ["CDD", toutes.filter((e) => e.typeContrat === "CDD").length],
    ["Prestations", toutes.filter((e) => e.typeContrat === "Prestation").length],
    ["Stages", toutes.filter((e) => e.typeContrat === "Stage").length],
    ["Contrats à échéance", toutes.filter((e) => e.statutContrat === "echeance_proche").length],
    ["Contrats expirés", toutes.filter((e) => e.statutContrat === "expire").length],
    ["Taux de renouvellement CDD", `${tauxRenouvellement.toFixed(1)} %`],
    ["Ancienneté moyenne (mois)", anciennetesMois.length ? Math.round(anciennetesMois.reduce((a, b) => a + b, 0) / anciennetesMois.length) : 0],
    ["Âge moyen", ages.length ? Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10 : 0],
    ["Part des femmes", `${toutes.length ? ((femmes / toutes.length) * 100).toFixed(1) : 0} %`],
    ["Enfants à charge (total)", enfants],
    ["Départs retraite sous 1 an", toutes.filter((e) => e.palierRetraite && e.palierRetraite !== "plus_1_an" && e.palierRetraite !== "retraite").length],
  ];

  for (const [label, val] of rhKpis) {
    ws.getCell(r, 1).value = label;
    ws.getCell(r, 2).value = val;
    ws.getCell(r, 3).value = "RH";
    r++;
  }

  const finKpis: [string, number][] = [
    ["Masse salariale brute", toutes.reduce((s, e) => s + e.cotisations.salaireBrut, 0)],
    ["CNSS totale", toutes.reduce((s, e) => s + e.cotisations.totalCnss, 0)],
    ["CNAMU totale", toutes.reduce((s, e) => s + e.cotisations.totalCnamu, 0)],
    ["IUTS", toutes.reduce((s, e) => s + e.cotisations.iuts, 0)],
    ["Effort de paix", toutes.reduce((s, e) => s + e.cotisations.effortPaix, 0)],
    ["Retenues salariés", toutes.reduce((s, e) => s + e.cotisations.totalRetenues, 0)],
    ["Net à payer", toutes.reduce((s, e) => s + e.cotisations.netAPayer, 0)],
    ["Charges patronales", toutes.reduce((s, e) => s + e.cotisations.chargesPatronales, 0)],
    ["Coût total employeur", toutes.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0)],
  ];
  for (const [label, val] of finKpis) {
    ws.getCell(r, 1).value = label;
    ws.getCell(r, 2).value = val;
    ws.getCell(r, 2).numFmt = FORMAT_MONTANT;
    ws.getCell(r, 3).value = "Financier";
    r++;
  }

  autoWidth(ws, [38, 20, 14]);
}

function ajouterFeuilleMasseSalariale(wb: ExcelJS.Workbook, settings: Settings, parCategorie: Record<string, EnrichedEmployee[]>) {
  const ws = wb.addWorksheet("Masse salariale", { views: [{ state: "frozen", ySplit: 4 }] });
  const cols = ["Catégorie", "Nom", "Prénom", "Service", "Salaire brut", "CNSS employeur", "CNAMU employeur", "Charges patronales", "Coût employeur", "CNSS salarié", "CNAMU salarié", "IUTS", "Effort de paix", "Total retenues", "Net à payer"];
  styleTitre(ws, "Masse salariale — Détail par agent", cols.length);
  ws.getRow(4).values = cols;
  styleEnteteColonnes(ws, 4);

  let r = 5;
  let totalBrut = 0, totalCoutEmp = 0, totalNet = 0;
  for (const [cat, liste] of Object.entries(parCategorie)) {
    for (const e of liste) {
      ws.getRow(r).values = [
        LABEL_CATEGORIE[cat] ?? cat, e.nom, e.prenom, e.service,
        e.cotisations.salaireBrut, e.cotisations.cnssEmployeur, e.cotisations.cnamuEmployeur,
        e.cotisations.chargesPatronales, e.cotisations.coutTotalEmployeur,
        e.cotisations.cnssSalarie, e.cotisations.cnamuSalarie, e.cotisations.iuts,
        e.cotisations.effortPaix, e.cotisations.totalRetenues, e.cotisations.netAPayer,
      ];
      for (let c = 5; c <= 15; c++) ws.getCell(r, c).numFmt = FORMAT_MONTANT;
      totalBrut += e.cotisations.salaireBrut;
      totalCoutEmp += e.cotisations.coutTotalEmployeur;
      totalNet += e.cotisations.netAPayer;
      r++;
    }
  }
  const rowTotal = ws.getRow(r);
  rowTotal.values = ["TOTAL", "", "", "", totalBrut, "", "", "", totalCoutEmp, "", "", "", "", "", totalNet];
  rowTotal.font = { bold: true };
  rowTotal.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEF5FF" } }));
  [5, 9, 15].forEach((c) => (rowTotal.getCell(c).numFmt = FORMAT_MONTANT));

  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: cols.length } };
  autoWidth(ws, cols.map((c) => c.length + 2));
}

function ajouterFeuilleStats(wb: ExcelJS.Workbook, nom: string, titre: string, periods: { libelle: string; effectifActif: number; entrees: number; sorties: number; masseBrute: number; netAPayer: number; coutEmployeur: number; ageMoyen: number | null }[], categorie: string) {
  const ws = wb.addWorksheet(nom);
  styleTitre(ws, titre, 8, `Catégorie : ${LABEL_CATEGORIE[categorie] ?? categorie}`);
  const cols = ["Période", "Effectif actif", "Entrées", "Sorties", "Masse brute", "Net à payer", "Coût employeur", "Âge moyen"];
  ws.getRow(4).values = cols;
  styleEnteteColonnes(ws, 4);
  periods.forEach((p, i) => {
    const r = 5 + i;
    ws.getRow(r).values = [p.libelle, p.effectifActif, p.entrees, p.sorties, p.masseBrute, p.netAPayer, p.coutEmployeur, p.ageMoyen ?? ""];
    ws.getCell(r, 5).numFmt = FORMAT_MONTANT;
    ws.getCell(r, 6).numFmt = FORMAT_MONTANT;
    ws.getCell(r, 7).numFmt = FORMAT_MONTANT;
  });
  autoWidth(ws, cols.map((c) => c.length + 4));
}

async function ajouterFeuilleEvolutionSalaires(wb: ExcelJS.Workbook, tousLesEmployes: EnrichedEmployee[]) {
  const ws = wb.addWorksheet("Évolution salaires", { views: [{ state: "frozen", ySplit: 4 }] });
  const cols = ["Travailleur", "Service", "Fonction", "Type contrat", "Année", "Brut mensuel", "IUTS", "Variation FCFA", "Variation %", "Commentaire"];
  styleTitre(ws, "Évolution annuelle des salaires", cols.length);
  ws.getRow(4).values = cols;
  styleEnteteColonnes(ws, 4);

  const historique = await db.select().from(salaryHistory).orderBy(asc(salaryHistory.annee));
  const parEmploye = new Map<string, typeof historique>();
  for (const h of historique) {
    const arr = parEmploye.get(h.employeeId) ?? [];
    arr.push(h);
    parEmploye.set(h.employeeId, arr);
  }

  let r = 5;
  for (const emp of tousLesEmployes) {
    const lignes = (parEmploye.get(emp.id) ?? []).sort((a, b) => a.annee - b.annee);
    let precedent: number | null = null;
    for (const h of lignes) {
      const brut = parseFloat(h.salaireBrutMensuel);
      const variationF = precedent !== null ? brut - precedent : 0;
      const variationPct = precedent !== null && precedent !== 0 ? (variationF / precedent) * 100 : 0;
      ws.getRow(r).values = [
        `${emp.nom} ${emp.prenom}`, emp.service, emp.fonction, emp.typeContrat, h.annee,
        brut, parseFloat(h.iutsMensuel),
        precedent !== null ? variationF : "",
        precedent !== null ? `${variationPct.toFixed(1)} %` : "",
        h.commentaire,
      ];
      ws.getCell(r, 6).numFmt = FORMAT_MONTANT;
      ws.getCell(r, 7).numFmt = FORMAT_MONTANT;
      if (typeof ws.getRow(r).getCell(8).value === "number") ws.getCell(r, 8).numFmt = FORMAT_MONTANT;
      precedent = brut;
      r++;
    }
  }
  autoWidth(ws, cols.map((c) => c.length + 4));
}

function ajouterFeuilleRetraite(wb: ExcelJS.Workbook, analyse: Awaited<ReturnType<typeof computeRetirementAnalysis>>) {
  const ws = wb.addWorksheet("Retraite", { views: [{ state: "frozen", ySplit: 4 }] });
  styleTitre(ws, "Départs à la retraite", 8, `Âge moyen de départ : ${analyse.synthese.ageMoyenDepart ?? "—"} ans`);

  let r = 4;
  ws.getRow(r).values = ["Palier", "Effectif"];
  styleEnteteColonnes(ws, r);
  r++;
  for (const p of analyse.departsParPalier) {
    ws.getRow(r).values = [p.palier, p.nombre];
    r++;
  }
  r += 2;

  const cols = ["Nom", "Prénom", "Service", "Fonction", "Date naissance", "Âge", "Âge retraite", "Date retraite", "Jours restants", "Palier"];
  ws.getRow(r).values = cols;
  styleEnteteColonnes(ws, r);
  r++;
  for (const e of analyse.listeSuivi) {
    ws.getRow(r).values = [
      e.nom, e.prenom, e.service, e.fonction, formatDateFr(e.dateNaissance), e.age ?? "",
      e.ageRetraiteApplicable, formatDateFr(e.dateRetraite), e.joursAvantRetraite ?? "", e.palier ?? "",
    ];
    r++;
  }
  autoWidth(ws, cols.map((c) => c.length + 4));
}

function ajouterFeuilleLisezMoi(wb: ExcelJS.Workbook, settings: Settings) {
  const ws = wb.addWorksheet("Lisez-moi");
  ws.getColumn(1).width = 100;
  const lignes = [
    `${settings.etablissementNom} (${settings.etablissementSigle})`,
    `${settings.etablissementDirection} — ${settings.etablissementVille}, ${settings.etablissementPays}`,
    "",
    "Classeur généré automatiquement par le Tableau de bord RH & Masse salariale.",
    `Date de génération : ${formatDateFr(new Date())}`,
    "",
    "Contenu du classeur :",
    "• Tableau de bord : synthèse générale toutes catégories.",
    "• Synthèse RH : répartitions par catégorie, contrat, service, sexe, situation matrimoniale.",
    "• KPI détaillés : indicateurs RH et financiers.",
    "• Masse salariale : détail des cotisations par agent.",
    "• Tous les agents / Salariés / Prestataires / Stagiaires / Vue active : registres détaillés.",
    "• Statistiques mensuelles / annuelles : évolution des effectifs et de la masse salariale par ruban.",
    "• Évolution salaires : historique annuel des salaires et variations.",
    "• Retraite : suivi des départs à la retraite par palier.",
    "",
    "Note méthodologique : les trois catégories (Personnel salarié, Prestataires, Stagiaires) sont",
    "toujours présentées séparément conformément à la règle des rubans exclusifs. Seules les alertes",
    "et les exports globaux consolident les trois catégories.",
    "",
    "Confidentiel — Réservé à un usage interne de la Direction des Ressources Humaines.",
  ];
  lignes.forEach((l, i) => {
    const cell = ws.getCell(i + 1, 1);
    cell.value = l;
    if (i === 0) cell.font = { bold: true, size: 14, color: { argb: "FF144EDE" } };
    if (i === 6) cell.font = { bold: true };
  });
}

export interface ExportOptions {
  categorie?: string; // all | salarie | prestataire | stagiaire
  service?: string;
  sexe?: string;
  typeContrat?: string;
}

export async function buildExcelWorkbook(options: ExportOptions): Promise<ExcelJS.Workbook> {
  const settings = await getSettings();
  const allRows = await db.select().from(employees).orderBy(asc(employees.numeroOrdre));
  const enrichedAll = allRows.map((e) => enrichEmployee(e, settings));

  const parCategorie: Record<string, EnrichedEmployee[]> = {
    salarie: enrichedAll.filter((e) => e.categorie === "salarie"),
    prestataire: enrichedAll.filter((e) => e.categorie === "prestataire"),
    stagiaire: enrichedAll.filter((e) => e.categorie === "stagiaire"),
  };

  const wb = nouveauClasseur();

  ajouterFeuilleTableauDeBord(wb, settings, parCategorie);
  ajouterFeuilleSyntheseRH(wb, settings, parCategorie);
  ajouterFeuilleKpiDetailles(wb, settings, parCategorie);
  ajouterFeuilleMasseSalariale(wb, settings, parCategorie);

  ajouterFeuilleAgents(wb, "Tous les agents", "Registre complet — Tous les agents", enrichedAll, settings);
  ajouterFeuilleAgents(wb, "Salariés", "Registre — Personnel salarié (CDI-CDD)", parCategorie.salarie ?? [], settings);
  ajouterFeuilleAgents(wb, "Prestataires", "Registre — Prestataires de services", parCategorie.prestataire ?? [], settings);
  ajouterFeuilleAgents(wb, "Stagiaires", "Registre — Stagiaires", parCategorie.stagiaire ?? [], settings);

  let vueActive = enrichedAll;
  if (options.categorie && options.categorie !== "all") vueActive = vueActive.filter((e) => e.categorie === options.categorie);
  if (options.service) vueActive = vueActive.filter((e) => e.service === options.service);
  if (options.sexe) vueActive = vueActive.filter((e) => e.sexe === options.sexe);
  if (options.typeContrat) vueActive = vueActive.filter((e) => e.typeContrat === options.typeContrat);
  ajouterFeuilleAgents(wb, "Vue active", `Vue active (${LABEL_CATEGORIE[options.categorie ?? "all"] ?? "Filtrée"})`, vueActive, settings);

  const anneeActuelle = new Date().getFullYear();
  const wsMois = wb.addWorksheet("Statistiques mensuelles");
  styleTitre(wsMois, `Statistiques mensuelles ${anneeActuelle}`, 8);
  let ligneCourante = 4;
  for (const cat of ["salarie", "prestataire", "stagiaire"] as const) {
    const periods = await computeMonthlyStats(anneeActuelle, { categorie: cat }, settings);
    wsMois.getCell(ligneCourante, 1).value = LABEL_CATEGORIE[cat];
    wsMois.getCell(ligneCourante, 1).font = { bold: true, color: { argb: "FF144EDE" } };
    ligneCourante++;
    const cols = ["Mois", "Effectif actif", "Entrées", "Sorties", "Masse brute", "Net à payer", "Coût employeur", "Âge moyen"];
    wsMois.getRow(ligneCourante).values = cols;
    styleEnteteColonnes(wsMois, ligneCourante);
    ligneCourante++;
    for (const p of periods) {
      wsMois.getRow(ligneCourante).values = [p.libelle, p.effectifActif, p.entrees, p.sorties, p.masseBrute, p.netAPayer, p.coutEmployeur, p.ageMoyen ?? ""];
      [5, 6, 7].forEach((c) => (wsMois.getCell(ligneCourante, c).numFmt = FORMAT_MONTANT));
      ligneCourante++;
    }
    ligneCourante += 2;
  }
  autoWidth(wsMois, [22, 14, 10, 10, 16, 16, 16, 10]);

  const wsAnnee = wb.addWorksheet("Statistiques annuelles");
  styleTitre(wsAnnee, "Statistiques annuelles", 8);
  ligneCourante = 4;
  for (const cat of ["salarie", "prestataire", "stagiaire"] as const) {
    const periods = await computeAnnualStats({ categorie: cat }, settings);
    wsAnnee.getCell(ligneCourante, 1).value = LABEL_CATEGORIE[cat];
    wsAnnee.getCell(ligneCourante, 1).font = { bold: true, color: { argb: "FF144EDE" } };
    ligneCourante++;
    const cols = ["Année", "Effectif actif", "Entrées", "Sorties", "Masse brute", "Net à payer", "Coût employeur", "Âge moyen"];
    wsAnnee.getRow(ligneCourante).values = cols;
    styleEnteteColonnes(wsAnnee, ligneCourante);
    ligneCourante++;
    for (const p of periods) {
      wsAnnee.getRow(ligneCourante).values = [p.libelle, p.effectifActif, p.entrees, p.sorties, p.masseBrute, p.netAPayer, p.coutEmployeur, p.ageMoyen ?? ""];
      [5, 6, 7].forEach((c) => (wsAnnee.getCell(ligneCourante, c).numFmt = FORMAT_MONTANT));
      ligneCourante++;
    }
    ligneCourante += 2;
  }
  autoWidth(wsAnnee, [12, 14, 10, 10, 16, 16, 16, 10]);

  await ajouterFeuilleEvolutionSalaires(wb, enrichedAll);

  const wsSources = wb.addWorksheet("Sources graphiques");
  styleTitre(wsSources, "Sources des graphiques (données)", 3);
  let rs = 4;
  const ecrireTable = (titre: string, data: [string, number][]) => {
    wsSources.getCell(rs, 1).value = titre;
    wsSources.getCell(rs, 1).font = { bold: true, color: { argb: "FF144EDE" } };
    rs++;
    for (const [k, v] of data) {
      wsSources.getCell(rs, 1).value = k;
      wsSources.getCell(rs, 2).value = v;
      rs++;
    }
    rs += 1;
  };
  const countBy = (list: EnrichedEmployee[], key: (e: EnrichedEmployee) => string): [string, number][] => {
    const m = new Map<string, number>();
    for (const e of list) {
      const k = key(e) || "Non renseigné";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries());
  };
  ecrireTable("Types de contrat", countBy(enrichedAll, (e) => e.typeContrat));
  ecrireTable("Services", countBy(enrichedAll, (e) => e.service));
  ecrireTable("Sexe", countBy(enrichedAll, (e) => (e.sexe === "F" ? "Femmes" : "Hommes")));
  autoWidth(wsSources, [35, 14]);

  const analyseRetraite = await computeRetirementAnalysis("all");
  ajouterFeuilleRetraite(wb, analyseRetraite);

  ajouterFeuilleLisezMoi(wb, settings);

  return wb;
}
