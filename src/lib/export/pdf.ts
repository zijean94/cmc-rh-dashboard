import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { enrichEmployee, type EnrichedEmployee } from "@/lib/derived";
import { formatDateFr, formatMontant } from "@/lib/dates";
import { LABEL_CATEGORIE, LABEL_STATUT_CONTRAT } from "@/lib/export/excel-helpers";

const BLEU: [number, number, number] = [20, 78, 222];
const BLEU_FONCE: [number, number, number] = [15, 60, 179];
const VERT: [number, number, number] = [13, 146, 86];
const BLANC: [number, number, number] = [255, 255, 255];

function drawLogo(doc: jsPDF, cx: number, cy: number, taille: number) {
  const s = taille;
  doc.setFillColor(...BLANC);
  doc.setDrawColor(...BLANC);
  const shieldPoints: [number, number][] = [
    [cx, cy - s * 0.55],
    [cx + s * 0.5, cy - s * 0.35],
    [cx + s * 0.5, cy + s * 0.15],
    [cx, cy + s * 0.6],
    [cx - s * 0.5, cy + s * 0.15],
    [cx - s * 0.5, cy - s * 0.35],
  ];
  doc.setFillColor(255, 255, 255);
  doc.lines(
    shieldPoints.slice(1).map((p, i) => {
      const prev = i === 0 ? shieldPoints[0]! : shieldPoints[i]!;
      return [p[0] - prev[0], p[1] - prev[1]];
    }),
    shieldPoints[0]![0],
    shieldPoints[0]![1],
    [1, 1],
    "F",
    true
  );

  doc.setFillColor(...BLEU);
  const crossW = s * 0.16;
  const crossLen = s * 0.55;
  doc.rect(cx - crossW / 2, cy - crossLen / 2, crossW, crossLen, "F");
  doc.rect(cx - crossLen / 2, cy - crossW / 2, crossLen, crossW, "F");

  doc.setDrawColor(...VERT);
  doc.setLineWidth(1.1);
  doc.line(cx - s * 0.42, cy + s * 0.32, cx - s * 0.2, cy + s * 0.32);
  doc.line(cx - s * 0.2, cy + s * 0.32, cx - s * 0.1, cy + s * 0.1);
  doc.line(cx - s * 0.1, cy + s * 0.1, cx + s * 0.05, cy + s * 0.45);
  doc.line(cx + s * 0.05, cy + s * 0.45, cx + s * 0.18, cy + s * 0.32);
  doc.line(cx + s * 0.18, cy + s * 0.32, cx + s * 0.42, cy + s * 0.32);
}

function drawHeader(doc: jsPDF, titre: string, sousTitre: string, settings: Awaited<ReturnType<typeof getSettings>>) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BLEU);
  doc.rect(0, 0, pageWidth, 26, "F");
  doc.setFillColor(...BLEU_FONCE);
  doc.rect(0, 26, pageWidth, 1.2, "F");

  drawLogo(doc, 15, 13, 12);

  doc.setTextColor(...BLANC);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(settings.etablissementNom, 27, 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`${settings.etablissementDirection} — ${settings.etablissementVille}, ${settings.etablissementPays}`, 27, 16.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(titre, 27, 22.5);

  doc.setTextColor(60, 60, 60);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.text(sousTitre, 15, 32);
}

function drawFooter(doc: jsPDF, settings: Awaited<ReturnType<typeof getSettings>>) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 220, 220);
    doc.line(15, pageHeight - 14, pageWidth - 15, pageHeight - 14);
    doc.setFontSize(7.5);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "normal");
    doc.text(`${settings.etablissementSigle} — Document confidentiel — Direction des Ressources Humaines`, 15, pageHeight - 9);
    doc.text(`Page ${i} / ${pageCount}`, pageWidth - 15, pageHeight - 9, { align: "right" });
  }
}

const STATUT_COULEUR: Record<string, [number, number, number]> = {
  en_cours: [213, 249, 228],
  echeance_proche: [255, 237, 212],
  expire: [254, 226, 226],
  indetermine: [243, 244, 246],
};

export interface PdfOptions {
  categorie?: string;
  service?: string;
  sexe?: string;
  typeContrat?: string;
}

export async function buildRegistrePdf(options: PdfOptions): Promise<Buffer> {
  const settings = await getSettings();
  const rows = await db.select().from(employees).orderBy(asc(employees.numeroOrdre));
  let enriched = rows.map((e) => enrichEmployee(e, settings));

  if (options.categorie && options.categorie !== "all") enriched = enriched.filter((e) => e.categorie === options.categorie);
  if (options.service) enriched = enriched.filter((e) => e.service === options.service);
  if (options.sexe) enriched = enriched.filter((e) => e.sexe === options.sexe);
  if (options.typeContrat) enriched = enriched.filter((e) => e.typeContrat === options.typeContrat);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const categorieLabel = LABEL_CATEGORIE[options.categorie ?? "all"] ?? "Vue filtrée";

  drawHeader(doc, "Rapport RH & Masse salariale", `${categorieLabel} · ${enriched.length} agent(s) · Généré le ${formatDateFr(new Date())}`, settings);

  const totalBrut = enriched.reduce((s, e) => s + e.cotisations.salaireBrut, 0);
  const totalNet = enriched.reduce((s, e) => s + e.cotisations.netAPayer, 0);
  const totalCoutEmployeur = enriched.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0);

  let y = 38;
  const kpiBoxes: [string, string][] = [
    ["Effectif", String(enriched.length)],
    ["Masse brute", formatMontant(totalBrut, settings.etablissementDevise)],
    ["Net à payer", formatMontant(totalNet, settings.etablissementDevise)],
    ["Coût employeur", formatMontant(totalCoutEmployeur, settings.etablissementDevise)],
  ];
  const boxW = 65;
  kpiBoxes.forEach(([label, val], i) => {
    const x = 15 + i * (boxW + 4);
    doc.setFillColor(238, 245, 255);
    doc.roundedRect(x, y, boxW, 15, 2, 2, "F");
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text(label, x + 3, y + 5.5);
    doc.setTextColor(...BLEU_FONCE);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(val, x + 3, y + 11.5);
  });
  y += 22;

  const body: EnrichedEmployee[] = enriched;
  autoTable(doc, {
    startY: y,
    head: [["N°", "Nom", "Prénom", "Service", "Fonction", "Contrat", "Début", "Fin", "Statut", "Brut", "Net", "Coût employeur"]],
    body: body.map((e) => [
      e.numeroOrdre,
      e.nom,
      e.prenom,
      e.service,
      e.fonction,
      e.typeContrat,
      formatDateFr(e.dateDebut),
      e.typeContrat === "CDI" ? "—" : formatDateFr(e.dateFin ?? e.dateFinCalculee),
      LABEL_STATUT_CONTRAT[e.statutContrat] ?? e.statutContrat,
      formatMontant(e.cotisations.salaireBrut, ""),
      formatMontant(e.cotisations.netAPayer, ""),
      formatMontant(e.cotisations.coutTotalEmployeur, ""),
    ]),
    styles: { fontSize: 7.5, cellPadding: 1.6 },
    headStyles: { fillColor: BLEU_FONCE, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      9: { halign: "right" },
      10: { halign: "right" },
      11: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "body" && data.column.index === 8) {
        const statutKey = body[data.row.index]?.statutContrat ?? "indetermine";
        const c = STATUT_COULEUR[statutKey] ?? STATUT_COULEUR.indetermine!;
        data.cell.styles.fillColor = c;
      }
    },
    margin: { top: 38, left: 15, right: 15, bottom: 18 },
  });

  drawFooter(doc, settings);

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
