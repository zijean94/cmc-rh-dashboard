import { NextResponse } from "next/server";
import { computeContractAlerts, computeRetirementAlerts } from "@/lib/alerts";

export async function GET() {
  const [contrats, retraite] = await Promise.all([computeContractAlerts(), computeRetirementAlerts()]);
  return NextResponse.json({ contrats, retraite });
}
