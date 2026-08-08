import { NextRequest, NextResponse } from "next/server";
import { computeAnnualStats, computeMonthlyStats, buildAutoComment } from "@/lib/stats";
import { getSettings } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const categorie = sp.get("categorie") || "salarie";
  const mode = sp.get("mode") === "annee" ? "annee" : "mois";
  const annee = sp.get("annee") ? Number(sp.get("annee")) : new Date().getFullYear();
  const filters = {
    categorie,
    service: sp.get("service") || undefined,
    sexe: sp.get("sexe") || undefined,
    typeContrat: sp.get("typeContrat") || undefined,
  };

  const settings = await getSettings();
  const periods = mode === "annee" ? await computeAnnualStats(filters, settings) : await computeMonthlyStats(annee, filters, settings);
  const commentaire = buildAutoComment(periods);

  return NextResponse.json({ mode, annee, periods, commentaire });
}
