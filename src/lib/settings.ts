import { db } from "@/db";
import { settings, services, responsables } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { Settings } from "@/db/schema";

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (rows[0]) return rows[0];
  const inserted = await db.insert(settings).values({ id: 1 }).returning();
  const row = inserted[0];
  if (!row) throw new Error("Impossible d'initialiser les paramètres");
  return row;
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  await getSettings();
  const { id: _ignoreId, dateModification: _ignoreDate, ...rest } = patch;
  const updated = await db
    .update(settings)
    .set({ ...rest, dateModification: new Date() })
    .where(eq(settings.id, 1))
    .returning();
  const row = updated[0];
  if (!row) throw new Error("Échec de mise à jour des paramètres");
  return row;
}

export async function listServices(): Promise<string[]> {
  const rows = await db.select().from(services).orderBy(services.nom);
  return rows.map((r) => r.nom);
}

export async function listResponsables(): Promise<string[]> {
  const rows = await db.select().from(responsables).orderBy(responsables.nom);
  return rows.map((r) => r.nom);
}

export async function addService(nom: string): Promise<void> {
  const trimmed = nom.trim();
  if (!trimmed) return;
  await db.insert(services).values({ nom: trimmed }).onConflictDoNothing();
}

export async function removeService(nom: string): Promise<void> {
  await db.delete(services).where(eq(services.nom, nom));
}

export async function addResponsable(nom: string): Promise<void> {
  const trimmed = nom.trim();
  if (!trimmed) return;
  await db.insert(responsables).values({ nom: trimmed }).onConflictDoNothing();
}

export async function removeResponsable(nom: string): Promise<void> {
  await db.delete(responsables).where(eq(responsables.nom, nom));
}
