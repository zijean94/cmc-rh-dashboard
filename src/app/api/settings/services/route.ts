import { NextRequest, NextResponse } from "next/server";
import { addService, listServices, removeService } from "@/lib/settings";

export async function GET() {
  return NextResponse.json({ data: await listServices() });
}

export async function POST(req: NextRequest) {
  const { nom } = await req.json();
  if (!nom || typeof nom !== "string") return NextResponse.json({ error: "nom requis" }, { status: 400 });
  await addService(nom);
  return NextResponse.json({ data: await listServices() }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { nom } = await req.json();
  if (!nom) return NextResponse.json({ error: "nom requis" }, { status: 400 });
  await removeService(nom);
  return NextResponse.json({ data: await listServices() });
}
