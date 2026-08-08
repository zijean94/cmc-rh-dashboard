import { NextRequest, NextResponse } from "next/server";
import { getSettings, updateSettings, listServices, listResponsables } from "@/lib/settings";

export async function GET() {
  const [settings, servicesList, responsablesList] = await Promise.all([
    getSettings(),
    listServices(),
    listResponsables(),
  ]);
  return NextResponse.json({ data: settings, services: servicesList, responsables: responsablesList });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const updated = await updateSettings(body);
  return NextResponse.json({ data: updated });
}
