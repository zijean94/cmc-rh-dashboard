import { db } from "@/db";
import { employees } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { enrichEmployee } from "@/lib/derived";
import { formatDateFr, formatMontant } from "@/lib/dates";
import { LABEL_CATEGORIE, LABEL_STATUT_CONTRAT } from "@/lib/export/excel-helpers";
import { Logo } from "@/components/Logo";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function RapportPage() {
  const settings = await getSettings();
  const rows = await db.select().from(employees).orderBy(asc(employees.numeroOrdre));
  const enriched = rows.map((e) => enrichEmployee(e, settings));

  const categories = ["salarie", "prestataire", "stagiaire"] as const;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 print-area">
      <header className="bg-gradient-to-br from-medical-blue-600 to-medical-blue-800 text-white px-6 py-6">
        <div className="mx-auto max-w-5xl flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5"><Logo size={40} /></div>
          <div>
            <h1 className="text-lg font-bold">{settings.etablissementNom}</h1>
            <p className="text-xs text-blue-100">{settings.etablissementDirection} — {settings.etablissementVille}, {settings.etablissementPays}</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-6">
        <div className="flex items-center justify-between mb-6 no-print">
          <p className="text-xs text-slate-500">Rapport RH — lecture seule — généré le {formatDateFr(new Date())}</p>
          <Link href="/" className="text-xs font-semibold text-medical-blue-600 hover:underline">← Retour au tableau de bord</Link>
        </div>

        {categories.map((cat) => {
          const liste = enriched.filter((e) => e.categorie === cat);
          const totalBrut = liste.reduce((s, e) => s + e.cotisations.salaireBrut, 0);
          const totalNet = liste.reduce((s, e) => s + e.cotisations.netAPayer, 0);
          const totalCout = liste.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0);

          return (
            <section key={cat} className="mb-10 break-inside-avoid">
              <h2 className="text-base font-bold text-medical-blue-700 dark:text-medical-blue-300 mb-3">{LABEL_CATEGORIE[cat]}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                <StatBox label="Effectif" valeur={String(liste.length)} />
                <StatBox label="Masse brute" valeur={formatMontant(totalBrut, settings.etablissementDevise)} />
                <StatBox label="Net à payer" valeur={formatMontant(totalNet, settings.etablissementDevise)} />
                <StatBox label="Coût employeur" valeur={formatMontant(totalCout, settings.etablissementDevise)} />
              </div>
              <div className="overflow-x-auto rounded-lg border bg-white dark:bg-slate-900">
                <table className="w-full text-[11.5px] min-w-[760px]">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800">
                      {["N°", "Nom", "Prénom", "Service", "Fonction", "Contrat", "Début", "Fin", "Statut", "Brut"].map((h) => (
                        <th key={h} className="px-2.5 py-2 text-left font-semibold text-slate-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {liste.length === 0 ? (
                      <tr><td colSpan={10} className="text-center py-6 text-slate-400">Aucun agent enregistré</td></tr>
                    ) : (
                      liste.map((e) => (
                        <tr key={e.id} className="border-t">
                          <td className="px-2.5 py-1.5">{e.numeroOrdre}</td>
                          <td className="px-2.5 py-1.5 font-medium">{e.nom}</td>
                          <td className="px-2.5 py-1.5">{e.prenom}</td>
                          <td className="px-2.5 py-1.5">{e.service}</td>
                          <td className="px-2.5 py-1.5">{e.fonction}</td>
                          <td className="px-2.5 py-1.5">{e.typeContrat}</td>
                          <td className="px-2.5 py-1.5">{formatDateFr(e.dateDebut)}</td>
                          <td className="px-2.5 py-1.5">{e.typeContrat === "CDI" ? "—" : formatDateFr(e.dateFin ?? e.dateFinCalculee)}</td>
                          <td className="px-2.5 py-1.5">{LABEL_STATUT_CONTRAT[e.statutContrat] ?? e.statutContrat}</td>
                          <td className="px-2.5 py-1.5">{formatMontant(e.cotisations.salaireBrut, settings.etablissementDevise)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}

        <p className="text-[10.5px] text-slate-400 text-center mt-8">
          {settings.etablissementSigle} — Document confidentiel — Direction des Ressources Humaines
        </p>
      </div>
    </div>
  );
}

function StatBox({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div className="rounded-lg bg-white dark:bg-slate-900 border p-3">
      <p className="text-[10.5px] text-slate-400 mb-1">{label}</p>
      <p className="text-sm font-bold text-medical-blue-600 dark:text-medical-blue-400">{valeur}</p>
    </div>
  );
}
