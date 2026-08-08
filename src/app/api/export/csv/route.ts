import { NextRequest, NextResponse } from "next/server";
import { buildEmployeesCsv } from "@/lib/export/csv";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const categorie = sp.get("categorie") || "all";
  const csv = await buildEmployeesCsv({
    categorie,
    service: sp.get("service") || undefined,
    sexe: sp.get("sexe") || undefined,
    typeContrat: sp.get("typeContrat") || undefined,
  });
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="CMC_RH_${categorie}_${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
