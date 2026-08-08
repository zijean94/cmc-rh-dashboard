import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { salaryHistory } from "@/db/schema";
import { salaryHistorySchema } from "@/lib/validation";
import { and, eq, asc } from "drizzle-orm";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  const employeeId = req.nextUrl.searchParams.get("employeeId");
  if (!employeeId) return NextResponse.json({ error: "employeeId requis" }, { status: 400 });
  const rows = await db
    .select()
    .from(salaryHistory)
    .where(eq(salaryHistory.employeeId, employeeId))
    .orderBy(asc(salaryHistory.annee));
  return NextResponse.json({ data: rows });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = salaryHistorySchema.parse(body);

    const existing = await db
      .select()
      .from(salaryHistory)
      .where(and(eq(salaryHistory.employeeId, input.employeeId), eq(salaryHistory.annee, input.annee)))
      .limit(1);

    if (existing[0]) {
      const updated = await db
        .update(salaryHistory)
        .set({
          salaireBrutMensuel: String(input.salaireBrutMensuel),
          iutsMensuel: String(input.iutsMensuel),
          commentaire: input.commentaire,
          dateModification: new Date(),
        })
        .where(eq(salaryHistory.id, existing[0].id))
        .returning();
      return NextResponse.json({ data: updated[0], misAJour: true });
    }

    const inserted = await db
      .insert(salaryHistory)
      .values({
        employeeId: input.employeeId,
        annee: input.annee,
        salaireBrutMensuel: String(input.salaireBrutMensuel),
        iutsMensuel: String(input.iutsMensuel),
        commentaire: input.commentaire,
      })
      .returning();
    return NextResponse.json({ data: inserted[0], misAJour: false }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: "Données invalides", details: err.flatten() }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
