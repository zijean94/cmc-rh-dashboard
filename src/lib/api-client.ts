import type { Settings } from "@/db/schema";
import type { EnrichedEmployee } from "@/lib/derived";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
      if (data?.details) message += ` — ${JSON.stringify(data.details)}`;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export interface EmployeesQuery {
  categorie?: string;
  service?: string;
  sexe?: string;
  typeContrat?: string;
  statut?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

function toQS(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function fetchEmployees(query: EmployeesQuery): Promise<{ data: EnrichedEmployee[]; total: number; page: number; pageSize: number }> {
  const res = await fetch(`/api/employees${toQS(query as Record<string, string | number | undefined>)}`, { cache: "no-store" });
  return handle(res);
}

export async function fetchEmployee(id: string): Promise<{ data: EnrichedEmployee }> {
  const res = await fetch(`/api/employees/${id}`, { cache: "no-store" });
  return handle(res);
}

export async function createEmployeeApi(payload: object) {
  const res = await fetch(`/api/employees`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return handle<{ data: EnrichedEmployee }>(res);
}

export async function updateEmployeeApi(id: string, payload: object) {
  const res = await fetch(`/api/employees/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return handle<{ data: EnrichedEmployee }>(res);
}

export async function deleteEmployeeApi(id: string) {
  const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
  return handle<{ success: boolean }>(res);
}

export async function fetchSettings(): Promise<{ data: Settings; services: string[]; responsables: string[] }> {
  const res = await fetch(`/api/settings`, { cache: "no-store" });
  return handle(res);
}

export async function updateSettingsApi(patch: Partial<Settings>) {
  const res = await fetch(`/api/settings`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
  return handle<{ data: Settings }>(res);
}

export async function addServiceApi(nom: string) {
  const res = await fetch(`/api/settings/services`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom }) });
  return handle<{ data: string[] }>(res);
}
export async function removeServiceApi(nom: string) {
  const res = await fetch(`/api/settings/services`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom }) });
  return handle<{ data: string[] }>(res);
}
export async function addResponsableApi(nom: string) {
  const res = await fetch(`/api/settings/responsables`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom }) });
  return handle<{ data: string[] }>(res);
}
export async function removeResponsableApi(nom: string) {
  const res = await fetch(`/api/settings/responsables`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom }) });
  return handle<{ data: string[] }>(res);
}

export interface PeriodStat {
  cle: string;
  libelle: string;
  effectifActif: number;
  entrees: number;
  sorties: number;
  finsContrat: number;
  echeances: number;
  masseBrute: number;
  netAPayer: number;
  coutEmployeur: number;
  ageMoyen: number | null;
  ancienneteMoyenneMois: number | null;
}

export async function fetchStats(params: { categorie: string; mode: "mois" | "annee"; annee?: number; service?: string; sexe?: string; typeContrat?: string }) {
  const res = await fetch(`/api/stats${toQS(params as Record<string, string | number | undefined>)}`, { cache: "no-store" });
  return handle<{ mode: string; annee: number; periods: PeriodStat[]; commentaire: string }>(res);
}

export async function fetchAlerts() {
  const res = await fetch(`/api/alerts`, { cache: "no-store" });
  return handle<{
    contrats: { total: number; expires: number; echeanceProche: number; items: Array<Record<string, unknown>> };
    retraite: { total: number; preavisANotifier: number; items: Array<Record<string, unknown>> };
  }>(res);
}

export async function fetchRetirement(categorie?: string) {
  const res = await fetch(`/api/retirement${toQS({ categorie })}`, { cache: "no-store" });
  return handle<Record<string, unknown>>(res);
}

export async function fetchSalaryHistory(employeeId: string) {
  const res = await fetch(`/api/salary-history?employeeId=${employeeId}`, { cache: "no-store" });
  return handle<{ data: Array<{ id: string; annee: number; salaireBrutMensuel: string; iutsMensuel: string; commentaire: string }> }>(res);
}

export async function saveSalaryHistoryEntry(payload: { employeeId: string; annee: number; salaireBrutMensuel: number; iutsMensuel: number; commentaire?: string }) {
  const res = await fetch(`/api/salary-history`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return handle<{ data: unknown; misAJour: boolean }>(res);
}

export async function deleteSalaryHistoryEntry(id: string) {
  const res = await fetch(`/api/salary-history/${id}`, { method: "DELETE" });
  return handle<{ success: boolean }>(res);
}

export function exportUrl(kind: "excel" | "csv" | "pdf", params: EmployeesQuery = {}) {
  return `/api/export/${kind}${toQS(params as Record<string, string | number | undefined>)}`;
}
