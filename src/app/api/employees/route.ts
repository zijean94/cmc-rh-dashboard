import { NextRequest, NextResponse } from "next/server";
import { listEmployees, createEmployee, ContractRuleError } from "@/lib/employee-service";
import { employeeSchema } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import { enrichEmployee } from "@/lib/derived";
import { ZodError } from "zod";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const filters = {
    categorie: sp.get("categorie") || undefined,
    service: sp.get("service") || undefined,
    sexe: sp.get("sexe") || undefined,
    typeContrat: sp.get("typeContrat") || undefined,
    statut: sp.get("statut") || undefined,
    search: sp.get("search") || undefined,
    page: sp.get("page") ? Number(sp.get("page")) : undefined,
    pageSize: sp.get("pageSize") ? Number(sp.get("pageSize")) : undefined,
    sortBy: sp.get("sortBy") || undefined,
    sortDir: (sp.get("sortDir") as "asc" | "desc" | null) || undefined,
  };

  const { rows, total, page, pageSize } = await listEmployees(filters);
  const settings = await getSettings();
  const enriched = rows.map((r) => enrichEmployee(r, settings));

  return NextResponse.json({ data: enriched, total, page, pageSize });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = employeeSchema.parse(body);
    const created = await createEmployee(input);
    const settings = await getSettings();
    return NextResponse.json({ data: enrichEmployee(created, settings) }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: "Données invalides", details: err.flatten() }, { status: 400 });
    }
    if (err instanceof ContractRuleError) {
      return NextResponse.json({ error: "Règle contractuelle violée", details: err.messages }, { status: 422 });
    }
    console.error(err);
    return NextResponse.json({ error: "Erreur serveur lors de la création de l'employé" }, { status: 500 });
  }
}
