import { db } from "@/db";
import { employees, salaryHistory, settings, services, responsables } from "@/db/schema";
import { sql } from "drizzle-orm";

export interface BackupPayload {
  version: number;
  genereLe: string;
  employees: (typeof employees.$inferSelect)[];
  salaryHistory: (typeof salaryHistory.$inferSelect)[];
  settings: typeof settings.$inferSelect;
  services: string[];
  responsables: string[];
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const [emps, hist, settingsRows, servicesRows, responsablesRows] = await Promise.all([
    db.select().from(employees),
    db.select().from(salaryHistory),
    db.select().from(settings),
    db.select().from(services),
    db.select().from(responsables),
  ]);

  return {
    version: 1,
    genereLe: new Date().toISOString(),
    employees: emps,
    salaryHistory: hist,
    settings: settingsRows[0]!,
    services: servicesRows.map((s) => s.nom),
    responsables: responsablesRows.map((r) => r.nom),
  };
}

export type RestoreMode = "remplacer" | "ajouter";

export async function restoreBackup(payload: BackupPayload, mode: RestoreMode): Promise<{ employesRestaures: number; historiqueRestaure: number }> {
  if (!payload || !Array.isArray(payload.employees) || !Array.isArray(payload.salaryHistory)) {
    throw new Error("Fichier de sauvegarde invalide : structure inattendue.");
  }

  return db.transaction(async (tx) => {
    if (mode === "remplacer") {
      await tx.delete(salaryHistory);
      await tx.delete(employees);
      await tx.delete(services);
      await tx.delete(responsables);

      if (payload.employees.length) {
        await tx.insert(employees).values(
          payload.employees.map((e) => ({
            ...e,
            dateCreation: e.dateCreation ? new Date(e.dateCreation) : new Date(),
            dateModification: e.dateModification ? new Date(e.dateModification) : new Date(),
          }))
        );
      }
      if (payload.salaryHistory.length) {
        await tx.insert(salaryHistory).values(
          payload.salaryHistory.map((h) => ({
            ...h,
            dateCreation: h.dateCreation ? new Date(h.dateCreation) : new Date(),
            dateModification: h.dateModification ? new Date(h.dateModification) : new Date(),
          }))
        );
      }
      if (payload.services?.length) {
        await tx.insert(services).values(payload.services.map((nom) => ({ nom }))).onConflictDoNothing();
      }
      if (payload.responsables?.length) {
        await tx.insert(responsables).values(payload.responsables.map((nom) => ({ nom }))).onConflictDoNothing();
      }
      if (payload.settings) {
        const { id: _id, ...rest } = payload.settings;
        await tx
          .update(settings)
          .set({ ...rest, dateModification: new Date() })
          .where(sql`id = 1`);
      }

      await tx.execute(sql`SELECT setval(pg_get_serial_sequence('employees','numero_ordre'), COALESCE((SELECT MAX(numero_ordre) FROM employees), 0) + 1, false)`);

      return { employesRestaures: payload.employees.length, historiqueRestaure: payload.salaryHistory.length };
    }

    // Mode "ajouter" : les employés sont réinsérés avec de nouveaux identifiants pour éviter tout conflit.
    const idMap = new Map<string, string>();
    let employesRestaures = 0;
    for (const e of payload.employees) {
      const { id, numeroOrdre: _numeroOrdre, ...rest } = e;
      const inserted = await tx
        .insert(employees)
        .values({
          ...rest,
          dateCreation: new Date(),
          dateModification: new Date(),
        })
        .returning({ id: employees.id });
      if (inserted[0]) {
        idMap.set(id, inserted[0].id);
        employesRestaures++;
      }
    }

    let historiqueRestaure = 0;
    for (const h of payload.salaryHistory) {
      const newEmployeeId = idMap.get(h.employeeId);
      if (!newEmployeeId) continue;
      await tx
        .insert(salaryHistory)
        .values({
          employeeId: newEmployeeId,
          annee: h.annee,
          salaireBrutMensuel: h.salaireBrutMensuel,
          iutsMensuel: h.iutsMensuel,
          commentaire: h.commentaire,
        })
        .onConflictDoNothing();
      historiqueRestaure++;
    }

    if (payload.services?.length) {
      await tx.insert(services).values(payload.services.map((nom) => ({ nom }))).onConflictDoNothing();
    }
    if (payload.responsables?.length) {
      await tx.insert(responsables).values(payload.responsables.map((nom) => ({ nom }))).onConflictDoNothing();
    }

    return { employesRestaures, historiqueRestaure };
  });
}
