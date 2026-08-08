import { z } from "zod";

export const employeeSchema = z.object({
  nom: z.string().trim().min(1, "Le nom est obligatoire"),
  prenom: z.string().trim().min(1, "Le prénom est obligatoire"),
  sexe: z.enum(["M", "F"]),
  dateNaissance: z.string().nullable().optional(),
  situationMatrimoniale: z.enum(["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf/Veuve"]),
  enfantsCharge: z.coerce.number().int().min(0).max(30),
  service: z.string().trim().default(""),
  fonction: z.string().trim().default(""),
  typeContrat: z.enum(["CDI", "CDD", "Prestation", "Stage"]),
  dateDebut: z.string().nullable().optional(),
  dureeContratMois: z.coerce.number().int().min(0).max(600).nullable().optional(),
  nombreRenouvellements: z.coerce.number().int().min(0).max(50).default(0),
  responsable: z.string().trim().default(""),
  ageDepartRetraitePersonnalise: z.coerce.number().int().min(0).max(100).default(0),
  salaireBrutMensuel: z.coerce.number().min(0).default(0),
  iutsMensuel: z.coerce.number().min(0).default(0),
  estActif: z.boolean().default(true),
  notes: z.string().default(""),
});

export type EmployeeInput = z.infer<typeof employeeSchema>;

export const salaryHistorySchema = z.object({
  employeeId: z.string().uuid(),
  annee: z.coerce.number().int().min(1990).max(2100),
  salaireBrutMensuel: z.coerce.number().min(0),
  iutsMensuel: z.coerce.number().min(0).default(0),
  commentaire: z.string().default(""),
});

export type SalaryHistoryInput = z.infer<typeof salaryHistorySchema>;

export const settingsPatchSchema = z.record(z.string(), z.any());
