"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { SalaryHistorySection } from "@/components/SalaryHistorySection";
import { createEmployeeApi, updateEmployeeApi, fetchEmployee, addServiceApi, addResponsableApi } from "@/lib/api-client";
import { useAppState, type Ruban } from "@/lib/app-state";
import { calculerCotisations, calculerPartsFiscales } from "@/lib/payroll";
import { formatMontant } from "@/lib/dates";
import { AlertCircle } from "lucide-react";

const TYPE_PAR_RUBAN: Record<Ruban, string> = { salarie: "CDI", prestataire: "Prestation", stagiaire: "Stage" };

interface FormState {
  nom: string; prenom: string; sexe: "M" | "F"; dateNaissance: string;
  situationMatrimoniale: string; enfantsCharge: number;
  service: string; fonction: string; typeContrat: string;
  dateDebut: string; dureeContratMois: number | null; nombreRenouvellements: number;
  responsable: string; ageDepartRetraitePersonnalise: number;
  salaireBrutMensuel: number; iutsMensuel: number; estActif: boolean; notes: string;
}

const VIDE: FormState = {
  nom: "", prenom: "", sexe: "M", dateNaissance: "",
  situationMatrimoniale: "Célibataire", enfantsCharge: 0,
  service: "", fonction: "", typeContrat: "CDI",
  dateDebut: "", dureeContratMois: 12, nombreRenouvellements: 0,
  responsable: "", ageDepartRetraitePersonnalise: 0,
  salaireBrutMensuel: 0, iutsMensuel: 0, estActif: true, notes: "",
};

export function EmployeeFormModal({
  ouvert,
  onFermer,
  employeeId,
  ruban,
  onSaved,
}: {
  ouvert: boolean;
  onFermer: () => void;
  employeeId: string | null;
  ruban: Ruban;
  onSaved: () => void;
}) {
  const { settings, services, responsables, refreshSettings } = useAppState();
  const [form, setForm] = useState<FormState>({ ...VIDE, typeContrat: TYPE_PAR_RUBAN[ruban] });
  const [chargement, setChargement] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [nouveauService, setNouveauService] = useState("");
  const [nouveauResponsable, setNouveauResponsable] = useState("");

  useEffect(() => {
    if (!ouvert) return;
    setErreurs([]);
    if (employeeId) {
      setChargement(true);
      fetchEmployee(employeeId)
        .then((res) => {
          const e = res.data;
          setForm({
            nom: e.nom, prenom: e.prenom, sexe: e.sexe as "M" | "F",
            dateNaissance: e.dateNaissance ?? "", situationMatrimoniale: e.situationMatrimoniale,
            enfantsCharge: e.enfantsCharge, service: e.service, fonction: e.fonction,
            typeContrat: e.typeContrat, dateDebut: e.dateDebut ?? "",
            dureeContratMois: e.dureeContratMois, nombreRenouvellements: e.nombreRenouvellements,
            responsable: e.responsable, ageDepartRetraitePersonnalise: e.ageDepartRetraitePersonnalise,
            salaireBrutMensuel: parseFloat(e.salaireBrutMensuel), iutsMensuel: parseFloat(e.iutsMensuel),
            estActif: e.estActif, notes: e.notes,
          });
        })
        .finally(() => setChargement(false));
    } else {
      setForm({ ...VIDE, typeContrat: TYPE_PAR_RUBAN[ruban] });
    }
  }, [ouvert, employeeId, ruban]);

  const cotisationsPreview = useMemo(() => {
    if (!settings) return null;
    return calculerCotisations(form.salaireBrutMensuel, form.iutsMensuel, form.typeContrat, settings);
  }, [settings, form.salaireBrutMensuel, form.iutsMensuel, form.typeContrat]);

  const partsFiscales = useMemo(() => calculerPartsFiscales(form.situationMatrimoniale, form.enfantsCharge), [form.situationMatrimoniale, form.enfantsCharge]);

  async function soumettre() {
    setEnregistrement(true);
    setErreurs([]);
    try {
      if (employeeId) {
        await updateEmployeeApi(employeeId, form);
      } else {
        await createEmployeeApi(form);
      }
      onSaved();
      if (!employeeId) onFermer();
    } catch (err) {
      setErreurs([err instanceof Error ? err.message : "Erreur lors de l'enregistrement"]);
    } finally {
      setEnregistrement(false);
    }
  }

  async function ajouterServiceRapide() {
    if (!nouveauService.trim()) return;
    await addServiceApi(nouveauService.trim());
    setForm((f) => ({ ...f, service: nouveauService.trim() }));
    setNouveauService("");
    refreshSettings();
  }
  async function ajouterResponsableRapide() {
    if (!nouveauResponsable.trim()) return;
    await addResponsableApi(nouveauResponsable.trim());
    setForm((f) => ({ ...f, responsable: nouveauResponsable.trim() }));
    setNouveauResponsable("");
    refreshSettings();
  }

  const devise = settings?.etablissementDevise ?? "FCFA";
  const estCdi = form.typeContrat === "CDI";

  return (
    <Modal ouvert={ouvert} onFermer={onFermer} titre={employeeId ? "Modifier l'employé" : "Ajouter un employé"} taille="xl">
      {chargement ? (
        <p className="text-sm text-slate-400">Chargement…</p>
      ) : (
        <div className="space-y-6">
          {erreurs.length > 0 && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 flex gap-2">
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <div className="text-xs text-red-600 dark:text-red-400 space-y-1">
                {erreurs.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            </div>
          )}

          <Section titre="Identité">
            <Grid>
              <Champ label="Nom *"><input className="input" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} /></Champ>
              <Champ label="Prénom *"><input className="input" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} /></Champ>
              <Champ label="Sexe">
                <select className="input" value={form.sexe} onChange={(e) => setForm({ ...form, sexe: e.target.value as "M" | "F" })}>
                  <option value="M">Masculin</option><option value="F">Féminin</option>
                </select>
              </Champ>
              <Champ label="Date de naissance"><input type="date" className="input" value={form.dateNaissance} onChange={(e) => setForm({ ...form, dateNaissance: e.target.value })} /></Champ>
              <Champ label="Situation matrimoniale">
                <select className="input" value={form.situationMatrimoniale} onChange={(e) => setForm({ ...form, situationMatrimoniale: e.target.value })}>
                  <option>Célibataire</option><option>Marié(e)</option><option>Divorcé(e)</option><option>Veuf/Veuve</option>
                </select>
              </Champ>
              <Champ label="Enfants à charge"><input type="number" min={0} className="input" value={form.enfantsCharge} onChange={(e) => setForm({ ...form, enfantsCharge: Number(e.target.value) })} /></Champ>
              <Champ label="Parts fiscales (indicatif)"><input disabled className="input bg-slate-50 dark:bg-slate-800" value={partsFiscales} /></Champ>
            </Grid>
          </Section>

          <Section titre="Poste">
            <Grid>
              <Champ label="Service">
                <div className="flex gap-1.5">
                  <select className="input" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
                    <option value="">—</option>
                    {services.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="flex gap-1.5 mt-1.5">
                  <input className="input flex-1" placeholder="Nouveau service…" value={nouveauService} onChange={(e) => setNouveauService(e.target.value)} />
                  <button type="button" onClick={ajouterServiceRapide} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-xs font-medium">+</button>
                </div>
              </Champ>
              <Champ label="Fonction"><input className="input" value={form.fonction} onChange={(e) => setForm({ ...form, fonction: e.target.value })} /></Champ>
              <Champ label="Responsable hiérarchique">
                <select className="input" value={form.responsable} onChange={(e) => setForm({ ...form, responsable: e.target.value })}>
                  <option value="">—</option>
                  {responsables.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <div className="flex gap-1.5 mt-1.5">
                  <input className="input flex-1" placeholder="Nouveau responsable…" value={nouveauResponsable} onChange={(e) => setNouveauResponsable(e.target.value)} />
                  <button type="button" onClick={ajouterResponsableRapide} className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 text-xs font-medium">+</button>
                </div>
              </Champ>
              <Champ label="Statut">
                <select className="input" value={form.estActif ? "1" : "0"} onChange={(e) => setForm({ ...form, estActif: e.target.value === "1" })}>
                  <option value="1">Actif</option><option value="0">Inactif</option>
                </select>
              </Champ>
            </Grid>
          </Section>

          <Section titre="Contrat">
            <Grid>
              <Champ label="Type de contrat">
                <select className="input" value={form.typeContrat} onChange={(e) => setForm({ ...form, typeContrat: e.target.value })}>
                  <option value="CDI">CDI</option><option value="CDD">CDD</option><option value="Prestation">Prestation</option><option value="Stage">Stage</option>
                </select>
              </Champ>
              <Champ label="Date de début"><input type="date" className="input" value={form.dateDebut} onChange={(e) => setForm({ ...form, dateDebut: e.target.value })} /></Champ>
              {!estCdi && (
                <>
                  <Champ label="Durée du contrat (mois)"><input type="number" min={0} className="input" value={form.dureeContratMois ?? ""} onChange={(e) => setForm({ ...form, dureeContratMois: e.target.value ? Number(e.target.value) : null })} /></Champ>
                  <Champ label="Renouvellements"><input type="number" min={0} className="input" value={form.nombreRenouvellements} onChange={(e) => setForm({ ...form, nombreRenouvellements: Number(e.target.value) })} /></Champ>
                </>
              )}
              <Champ label="Âge de départ à la retraite personnalisé (0 = âge général)"><input type="number" min={0} className="input" value={form.ageDepartRetraitePersonnalise} onChange={(e) => setForm({ ...form, ageDepartRetraitePersonnalise: Number(e.target.value) })} /></Champ>
            </Grid>
          </Section>

          <Section titre="Rémunération">
            <Grid>
              <Champ label="Salaire brut mensuel"><input type="number" min={0} className="input" value={form.salaireBrutMensuel} onChange={(e) => setForm({ ...form, salaireBrutMensuel: Number(e.target.value) })} /></Champ>
              <Champ label="IUTS mensuel"><input type="number" min={0} className="input" value={form.iutsMensuel} onChange={(e) => setForm({ ...form, iutsMensuel: Number(e.target.value) })} /></Champ>
            </Grid>
            {cotisationsPreview && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-[11px]">
                <MiniStat label="CNSS employeur" val={formatMontant(cotisationsPreview.cnssEmployeur, devise)} />
                <MiniStat label="CNAMU employeur" val={formatMontant(cotisationsPreview.cnamuEmployeur, devise)} />
                <MiniStat label="Coût employeur" val={formatMontant(cotisationsPreview.coutTotalEmployeur, devise)} accent />
                <MiniStat label="Net à payer" val={formatMontant(cotisationsPreview.netAPayer, devise)} accent />
              </div>
            )}
          </Section>

          <Section titre="Notes">
            <textarea className="input min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Section>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <button onClick={onFermer} className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">Annuler</button>
            <button
              onClick={soumettre}
              disabled={enregistrement || !form.nom || !form.prenom}
              className="rounded-lg bg-medical-blue-600 hover:bg-medical-blue-700 text-white px-5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {enregistrement ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>

          {employeeId && (
            <SalaryHistorySection employeeId={employeeId} typeContrat={form.typeContrat} salaireActuel={form.salaireBrutMensuel} iutsActuel={form.iutsMensuel} />
          )}
        </div>
      )}

      <style jsx global>{`
        .input {
          width: 100%;
          border-radius: 0.5rem;
          border: 1px solid rgb(226 232 240);
          padding: 0.5rem 0.65rem;
          font-size: 0.78rem;
          background: white;
        }
        .dark .input {
          border-color: rgb(51 65 85);
          background: rgb(15 23 42);
          color: rgb(226 232 240);
        }
        .input:focus {
          outline: none;
          box-shadow: 0 0 0 2px rgba(20, 78, 222, 0.35);
        }
      `}</style>
    </Modal>
  );
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-[11px] font-bold uppercase tracking-wide text-medical-blue-600 dark:text-medical-blue-400 mb-2.5">{titre}</h4>
      {children}
    </div>
  );
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{children}</div>;
}
function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">{label}</span>
      {children}
    </label>
  );
}
function MiniStat({ label, val, accent }: { label: string; val: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg p-2 ${accent ? "bg-medical-blue-50 dark:bg-medical-blue-950/40" : "bg-slate-50 dark:bg-slate-800/50"}`}>
      <p className="text-slate-400 mb-0.5">{label}</p>
      <p className={`font-semibold ${accent ? "text-medical-blue-600 dark:text-medical-blue-400" : "text-slate-700 dark:text-slate-200"}`}>{val}</p>
    </div>
  );
}
