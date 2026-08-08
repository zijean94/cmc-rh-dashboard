import { db } from "@/db";
import { employees, salaryHistory, type Employee } from "@/db/schema";
import { categorieFromTypeContrat } from "@/db/schema";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { checkContractRules } from "@/lib/contracts";
import { calculateEndDate } from "@/lib/dates";
import type { EmployeeInput } from "@/lib/validation";

export class ContractRuleError extends Error {
  constructor(public messages: string[]) {
    super(messages.join(" "));
    this.name = "ContractRuleError";
  }
}

export interface EmployeeFilters {
  categorie?: string;
  service?: string;
  sexe?: string;
  typeContrat?: string;
  statut?: string;
  search?: string;
  ageMin?: number;
  ageMax?: number;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

const SORTABLE: Record<string, unknown> = {
  numeroOrdre: employees.numeroOrdre,
  nom: employees.nom,
  prenom: employees.prenom,
  service: employees.service,
  fonction: employees.fonction,
  typeContrat: employees.typeContrat,
  dateDebut: employees.dateDebut,
  dateFin: employees.dateFin,
  salaireBrutMensuel: employees.salaireBrutMensuel,
  dateCreation: employees.dateCreation,
};

export async function listEmployees(filters: EmployeeFilters) {
  const conditions = [];
  if (filters.categorie && filters.categorie !== "all") conditions.push(eq(employees.categorie, filters.categorie));
  if (filters.service) conditions.push(eq(employees.service, filters.service));
  if (filters.sexe) conditions.push(eq(employees.sexe, filters.sexe));
  if (filters.typeContrat) conditions.push(eq(employees.typeContrat, filters.typeContrat));
  if (filters.statut === "actif") conditions.push(eq(employees.estActif, true));
  if (filters.statut === "inactif") conditions.push(eq(employees.estActif, false));
  if (filters.search) {
    const s = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(employees.nom, s),
        ilike(employees.prenom, s),
        ilike(employees.service, s),
        ilike(employees.fonction, s),
        ilike(employees.responsable, s)
      )
    );
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const sortCol = (filters.sortBy && SORTABLE[filters.sortBy]) || employees.numeroOrdre;
  const orderFn = filters.sortDir === "desc" ? desc : asc;

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(500, Math.max(1, filters.pageSize ?? 25));

  const countRes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(employees)
    .where(where);
  const total = countRes[0]?.count ?? 0;

  const rows = await db
    .select()
    .from(employees)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .where(where)
    .orderBy(orderFn(sortCol as any))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { rows, total, page, pageSize };
}

export async function getEmployee(id: string): Promise<Employee | null> {
  const rows = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
  return rows[0] ?? null;
}

function computeDateFin(input: { typeContrat: string; dateDebut?: string | null; dureeContratMois?: number | null }) {
  if (input.typeContrat === "CDI") return null;
  const fin = calculateEndDate(input.dateDebut, input.dureeContratMois);
  return fin ? fin.toISOString().slice(0, 10) : null;
}

export async function createEmployee(input: EmployeeInput): Promise<Employee> {
  const settings = await getSettings();
  const check = checkContractRules(
    { typeContrat: input.typeContrat, dureeContratMois: input.dureeContratMois ?? null, nombreRenouvellements: input.nombreRenouvellements },
    settings
  );
  if (!check.valide) throw new ContractRuleError(check.messages);

  const dateFin = computeDateFin(input);
  const categorie = categorieFromTypeContrat(input.typeContrat);

  const inserted = await db
    .insert(employees)
    .values({
      nom: input.nom,
      prenom: input.prenom,
      sexe: input.sexe,
      dateNaissance: input.dateNaissance || null,
      situationMatrimoniale: input.situationMatrimoniale,
      enfantsCharge: input.enfantsCharge,
      service: input.service,
      fonction: input.fonction,
      typeContrat: input.typeContrat,
      categorie,
      dateDebut: input.dateDebut || null,
      dureeContratMois: input.dureeContratMois ?? null,
      dateFin,
      nombreRenouvellements: input.nombreRenouvellements,
      responsable: input.responsable,
      ageDepartRetraitePersonnalise: input.ageDepartRetraitePersonnalise,
      salaireBrutMensuel: String(input.salaireBrutMensuel),
      iutsMensuel: String(input.iutsMensuel),
      estActif: input.estActif,
      notes: input.notes,
    })
    .returning();

  const row = inserted[0];
  if (!row) throw new Error("Échec de la création de l'employé");
  return row;
}

export async function updateEmployee(id: string, input: EmployeeInput): Promise<Employee> {
  const settings = await getSettings();
  const check = checkContractRules(
    { typeContrat: input.typeContrat, dureeContratMois: input.dureeContratMois ?? null, nombreRenouvellements: input.nombreRenouvellements },
    settings
  );
  if (!check.valide) throw new ContractRuleError(check.messages);

  const dateFin = computeDateFin(input);
  const categorie = categorieFromTypeContrat(input.typeContrat);

  const updated = await db
    .update(employees)
    .set({
      nom: input.nom,
      prenom: input.prenom,
      sexe: input.sexe,
      dateNaissance: input.dateNaissance || null,
      situationMatrimoniale: input.situationMatrimoniale,
      enfantsCharge: input.enfantsCharge,
      service: input.service,
      fonction: input.fonction,
      typeContrat: input.typeContrat,
      categorie,
      dateDebut: input.dateDebut || null,
      dureeContratMois: input.dureeContratMois ?? null,
      dateFin,
      nombreRenouvellements: input.nombreRenouvellements,
      responsable: input.responsable,
      ageDepartRetraitePersonnalise: input.ageDepartRetraitePersonnalise,
      salaireBrutMensuel: String(input.salaireBrutMensuel),
      iutsMensuel: String(input.iutsMensuel),
      estActif: input.estActif,
      notes: input.notes,
      dateModification: new Date(),
    })
    .where(eq(employees.id, id))
    .returning();

  const row = updated[0];
  if (!row) throw new Error("Employé introuvable");
  return row;
}

export async function deleteEmployee(id: string): Promise<void> {
  await db.delete(salaryHistory).where(eq(salaryHistory.employeeId, id));
  await db.delete(employees).where(eq(employees.id, id));
}
