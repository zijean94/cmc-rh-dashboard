import { NextRequest, NextResponse } from "next/server";
import { addResponsable, listResponsables, removeResponsable } from "@/lib/settings";

export async function GET() {
  return NextResponse.json({ data: await listResponsables() });
}

export async function POST(req: NextRequest) {
  const { nom } = await req.json();
  if (!nom || typeof nom !== "string") return NextResponse.json({ error: "nom requis" }, { status: 400 });
  await addResponsable(nom);
  return NextResponse.json({ data: await listResponsables() }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { nom } = await req.json();
  if (!nom) return NextResponse.json({ error: "nom requis" }, { status: 400 });
  await removeResponsable(nom);
  return NextResponse.json({ data: await listResponsables() });
}
