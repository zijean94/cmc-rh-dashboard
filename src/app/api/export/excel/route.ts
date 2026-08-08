import { NextRequest, NextResponse } from "next/server";
import { buildExcelWorkbook } from "@/lib/export/excel";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const categorie = sp.get("categorie") || "all";
    const wb = await buildExcelWorkbook({
      categorie,
      service: sp.get("service") || undefined,
      sexe: sp.get("sexe") || undefined,
      typeContrat: sp.get("typeContrat") || undefined,
    });

    const buffer = await wb.xlsx.writeBuffer();
    const date = new Date().toISOString().slice(0, 10);
    const filename = `CMC_RH_MasseSalariale_${categorie}_${date}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Erreur export Excel:", err);
    return NextResponse.json({ error: "Échec de la génération du fichier Excel" }, { status: 500 });
  }
}
