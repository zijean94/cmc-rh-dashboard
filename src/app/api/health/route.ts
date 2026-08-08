import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const start = Date.now();
    await db.execute(sql`SELECT 1`);
    const latenceMs = Date.now() - start;
    return NextResponse.json({
      statut: "ok",
      base: "connectée",
      latenceMs,
      horodatage: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        statut: "erreur",
        base: "déconnectée",
        message: err instanceof Error ? err.message : "Erreur inconnue",
        horodatage: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
