import { NextRequest, NextResponse } from "next/server";
import { buildRegistrePdf } from "@/lib/export/pdf";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const categorie = sp.get("categorie") || "all";
    const buffer = await buildRegistrePdf({
      categorie,
      service: sp.get("service") || undefined,
      sexe: sp.get("sexe") || undefined,
      typeContrat: sp.get("typeContrat") || undefined,
    });
    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="CMC_RH_Rapport_${categorie}_${date}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Erreur export PDF:", err);
    return NextResponse.json({ error: "Échec de la génération du PDF" }, { status: 500 });
  }
}
