import { NextRequest, NextResponse } from "next/server";
import { computeRetirementAnalysis } from "@/lib/retirement";

export async function GET(req: NextRequest) {
  const categorie = req.nextUrl.searchParams.get("categorie") || undefined;
  const data = await computeRetirementAnalysis(categorie);
  return NextResponse.json(data);
}
