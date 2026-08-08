import { NextRequest, NextResponse } from "next/server";
import { buildBackupPayload, restoreBackup, type RestoreMode } from "@/lib/backup";

export async function GET(req: NextRequest) {
  const payload = await buildBackupPayload();
  const telechargement = req.nextUrl.searchParams.get("fichier") === "1";

  if (!telechargement) {
    return NextResponse.json(payload);
  }

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="CMC_RH_Sauvegarde_${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode: RestoreMode = body.mode === "ajouter" ? "ajouter" : "remplacer";
    const payload = body.data ?? body;
    const result = await restoreBackup(payload, mode);
    return NextResponse.json({ success: true, mode, ...result });
  } catch (err) {
    console.error("Erreur restauration:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Échec de la restauration" }, { status: 400 });
  }
}
