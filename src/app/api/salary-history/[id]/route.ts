import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { salaryHistory } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const patchSchema = z.object({
  salaireBrutMensuel: z.coerce.number().min(0).optional(),
  iutsMensuel: z.coerce.number().min(0).optional(),
  commentaire: z.string().optional(),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const input = patchSchema.parse(body);
  const patch: Record<string, unknown> = { dateModification: new Date() };
  if (input.salaireBrutMensuel !== undefined) patch.salaireBrutMensuel = String(input.salaireBrutMensuel);
  if (input.iutsMensuel !== undefined) patch.iutsMensuel = String(input.iutsMensuel);
  if (input.commentaire !== undefined) patch.commentaire = input.commentaire;

  const updated = await db.update(salaryHistory).set(patch).where(eq(salaryHistory.id, id)).returning();
  if (!updated[0]) return NextResponse.json({ error: "Entrée introuvable" }, { status: 404 });
  return NextResponse.json({ data: updated[0] });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db.delete(salaryHistory).where(eq(salaryHistory.id, id));
  return NextResponse.json({ success: true });
}
