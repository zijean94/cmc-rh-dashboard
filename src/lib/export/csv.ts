import { db } from "@/db";
import { employees } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { enrichEmployee } from "@/lib/derived";
import { formatDateFr } from "@/lib/dates";

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[";\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export interface CsvOptions {
  categorie?: string;
  service?: string;
  sexe?: string;
  typeContrat?: string;
}

export async function buildEmployeesCsv(options: CsvOptions): Promise<string> {
  const settings = await getSettings();
  const rows = await db.select().from(employees).orderBy(asc(employees.numeroOrdre));
  let enriched = rows.map((e) => enrichEmployee(e, settings));

  if (options.categorie && options.categorie !== "all") enriched = enriched.filter((e) => e.categorie === options.categorie);
  if (options.service) enriched = enriched.filter((e) => e.service === options.service);
  if (options.sexe) enriched = enriched.filter((e) => e.sexe === options.sexe);
  if (options.typeContrat) enriched = enriched.filter((e) => e.typeContrat === options.typeContrat);

  const header = [
    "N°", "Nom", "Prénom", "Sexe", "Date naissance", "Âge", "Situation matrimoniale", "Enfants à charge",
    "Service", "Fonction", "Type contrat", "Date début", "Date fin", "Statut contrat", "Responsable",
    "Salaire brut", "IUTS", "CNSS salarié", "CNAMU salarié", "Effort de paix", "Net à payer",
    "CNSS employeur", "CNAMU employeur", "Coût employeur",
  ];

  const lines = [header.map(csvEscape).join(";")];
  for (const e of enriched) {
    lines.push(
      [
        e.numeroOrdre, e.nom, e.prenom, e.sexe, formatDateFr(e.dateNaissance), e.age ?? "",
        e.situationMatrimoniale, e.enfantsCharge, e.service, e.fonction, e.typeContrat,
        formatDateFr(e.dateDebut), formatDateFr(e.dateFin ?? e.dateFinCalculee), e.statutContrat, e.responsable,
        e.cotisations.salaireBrut, e.cotisations.iuts, e.cotisations.cnssSalarie, e.cotisations.cnamuSalarie,
        e.cotisations.effortPaix, e.cotisations.netAPayer, e.cotisations.cnssEmployeur, e.cotisations.cnamuEmployeur,
        e.cotisations.coutTotalEmployeur,
      ]
        .map(csvEscape)
        .join(";")
    );
  }

  return "﻿" + lines.join("\r\n");
}
