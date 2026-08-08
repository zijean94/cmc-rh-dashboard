import ExcelJS from "exceljs";

export const COULEURS = {
  bleu: "FF144EDE",
  bleuFonce: "FF0F3CB3",
  bleuClair: "FFEEF5FF",
  vert: "FF0D9256",
  vertClair: "FFD5F9E4",
  orange: "FFEE5A07",
  orangeClair: "FFFFEDD4",
  rouge: "FFDC2626",
  rougeClair: "FFFEE2E2",
  violet: "FF7640D8",
  violetClair: "FFEDE9FD",
  gris: "FF6B7280",
  grisClair: "FFF3F4F6",
  blanc: "FFFFFFFF",
};

export const FORMAT_MONTANT = '#,##0 "FCFA"';
export const FORMAT_POURCENTAGE = "0.0%";
export const FORMAT_DATE = "dd/mm/yyyy";

export function styleTitre(ws: ExcelJS.Worksheet, texte: string, colonnes: number, sousTitre?: string) {
  ws.mergeCells(1, 1, 1, colonnes);
  const cell = ws.getCell(1, 1);
  cell.value = texte;
  cell.font = { bold: true, size: 16, color: { argb: COULEURS.blanc } };
  cell.alignment = { vertical: "middle", horizontal: "left" };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COULEURS.bleu } };
  ws.getRow(1).height = 30;

  if (sousTitre) {
    ws.mergeCells(2, 1, 2, colonnes);
    const sc = ws.getCell(2, 1);
    sc.value = sousTitre;
    sc.font = { italic: true, size: 10, color: { argb: COULEURS.gris } };
    ws.getRow(2).height = 18;
  }
}

export function styleEnteteColonnes(ws: ExcelJS.Worksheet, ligne: number) {
  const row = ws.getRow(ligne);
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COULEURS.blanc }, size: 10.5 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COULEURS.bleuFonce } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
  row.height = 26;
}

export function autoWidth(ws: ExcelJS.Worksheet, mins: number[]) {
  ws.columns.forEach((col, i) => {
    let max = mins[i] ?? 12;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = cell.value ? String(cell.value).length : 0;
      if (len + 2 > max) max = len + 2;
    });
    col.width = Math.min(max, 42);
  });
}

export function couleurStatutContrat(statut: string): string {
  switch (statut) {
    case "en_cours": return COULEURS.vertClair;
    case "echeance_proche": return COULEURS.orangeClair;
    case "expire": return COULEURS.rougeClair;
    default: return COULEURS.grisClair;
  }
}

export function zebrer(ws: ExcelJS.Worksheet, startRow: number, endRow: number, startCol: number, endCol: number) {
  for (let r = startRow; r <= endRow; r++) {
    if ((r - startRow) % 2 === 1) {
      for (let c = startCol; c <= endCol; c++) {
        const cell = ws.getCell(r, c);
        if (!cell.fill || (cell.fill as ExcelJS.FillPattern).fgColor === undefined) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
        }
      }
    }
  }
}

export function nouveauClasseur(): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Centre Médico-Chirurgical de Ouagadougou — Direction des Ressources Humaines";
  wb.created = new Date();
  wb.modified = new Date();
  wb.properties.date1904 = false;
  return wb;
}

export const LABEL_CATEGORIE: Record<string, string> = {
  all: "Tous les agents",
  salarie: "Personnel salarié (CDI/CDD)",
  prestataire: "Prestataires de services",
  stagiaire: "Stagiaires",
};

export const LABEL_STATUT_CONTRAT: Record<string, string> = {
  en_cours: "En cours",
  echeance_proche: "Échéance proche",
  expire: "Expiré",
  indetermine: "Indéterminée (CDI)",
};
