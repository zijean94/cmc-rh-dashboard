import { NextRequest, NextResponse } from "next/server";
import { getEmployee, updateEmployee, deleteEmployee, ContractRuleError } from "@/lib/employee-service";
import { employeeSchema } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import { enrichEmployee } from "@/lib/derived";
import { ZodError } from "zod";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const emp = await getEmployee(id);
  if (!emp) return NextResponse.json({ error: "Employé introuvable" }, { status: 404 });
  const settings = await getSettings();
  return NextResponse.json({ data: enrichEmployee(emp, settings) });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const input = employeeSchema.parse(body);
    const updated = await updateEmployee(id, input);
    const settings = await getSettings();
    return NextResponse.json({ data: enrichEmployee(updated, settings) });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: "Données invalides", details: err.flatten() }, { status: 400 });
    }
    if (err instanceof ContractRuleError) {
      return NextResponse.json({ error: "Règle contractuelle violée", details: err.messages }, { status: 422 });
    }
    console.error(err);
    return NextResponse.json({ error: "Erreur serveur lors de la mise à jour" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const emp = await getEmployee(id);
  if (!emp) return NextResponse.json({ error: "Employé introuvable" }, { status: 404 });
  await deleteEmployee(id);
  return NextResponse.json({ success: true });
}
