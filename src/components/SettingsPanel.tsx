"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/Modal";
import { useAppState } from "@/lib/app-state";
import { updateSettingsApi, addServiceApi, removeServiceApi, addResponsableApi, removeResponsableApi } from "@/lib/api-client";
import { X } from "lucide-react";
import type { Settings } from "@/db/schema";

const SOUS_ONGLETS = ["Établissement", "Taux", "Règles", "Alertes", "Retraite", "Listes", "Affichage"] as const;
type SousOnglet = (typeof SOUS_ONGLETS)[number];

export function SettingsPanel({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const { settings, services, responsables, refreshSettings } = useAppState();
  const [onglet, setOnglet] = useState<SousOnglet>("Établissement");
  const [local, setLocal] = useState<Settings | null>(settings);
  const [enregistrement, setEnregistrement] = useState(false);
  const [nouveauService, setNouveauService] = useState("");
  const [nouveauResponsable, setNouveauResponsable] = useState("");

  useEffect(() => {
    if (ouvert) setLocal(settings);
  }, [ouvert, settings]);

  if (!local) return null;

  function set<K extends keyof Settings>(k: K, v: Settings[K]) {
    setLocal((l) => (l ? { ...l, [k]: v } : l));
  }

  async function enregistrer() {
    if (!local) return;
    setEnregistrement(true);
    try {
      await updateSettingsApi(local);
      await refreshSettings();
      onFermer();
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <Modal ouvert={ouvert} onFermer={onFermer} titre="Paramètres généraux" taille="xl">
      <div className="flex gap-1.5 flex-wrap mb-5 border-b pb-3">
        {SOUS_ONGLETS.map((o) => (
          <button
            key={o}
            onClick={() => setOnglet(o)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${onglet === o ? "bg-medical-blue-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`}
          >
            {o}
          </button>
        ))}
      </div>

      {onglet === "Établissement" && (
        <Grid>
          <Champ label="Nom"><input className="input" value={local.etablissementNom} onChange={(e) => set("etablissementNom", e.target.value)} /></Champ>
          <Champ label="Sigle"><input className="input" value={local.etablissementSigle} onChange={(e) => set("etablissementSigle", e.target.value)} /></Champ>
          <Champ label="Ville"><input className="input" value={local.etablissementVille} onChange={(e) => set("etablissementVille", e.target.value)} /></Champ>
          <Champ label="Pays"><input className="input" value={local.etablissementPays} onChange={(e) => set("etablissementPays", e.target.value)} /></Champ>
          <Champ label="Direction"><input className="input" value={local.etablissementDirection} onChange={(e) => set("etablissementDirection", e.target.value)} /></Champ>
          <Champ label="Devise"><input className="input" value={local.etablissementDevise} onChange={(e) => set("etablissementDevise", e.target.value)} /></Champ>
          <Champ label="Téléphone"><input className="input" value={local.etablissementTelephone} onChange={(e) => set("etablissementTelephone", e.target.value)} /></Champ>
          <Champ label="E-mail"><input className="input" value={local.etablissementEmail} onChange={(e) => set("etablissementEmail", e.target.value)} /></Champ>
        </Grid>
      )}

      {onglet === "Taux" && (
        <Grid>
          <Champ label="CNSS salarié (%)"><input type="number" step="0.1" className="input" value={local.tauxCnssSalarie} onChange={(e) => set("tauxCnssSalarie", e.target.value)} /></Champ>
          <Champ label="CNSS employeur (%)"><input type="number" step="0.1" className="input" value={local.tauxCnssEmployeur} onChange={(e) => set("tauxCnssEmployeur", e.target.value)} /></Champ>
          <Champ label="CNAMU salarié (%)"><input type="number" step="0.1" className="input" value={local.tauxCnamuSalarie} onChange={(e) => set("tauxCnamuSalarie", e.target.value)} /></Champ>
          <Champ label="CNAMU employeur (%)"><input type="number" step="0.1" className="input" value={local.tauxCnamuEmployeur} onChange={(e) => set("tauxCnamuEmployeur", e.target.value)} /></Champ>
          <Champ label="Taux effort de paix (%)"><input type="number" step="0.1" className="input" value={local.tauxEffortPaix} onChange={(e) => set("tauxEffortPaix", e.target.value)} /></Champ>
          <Champ label="Seuil effort de paix (FCFA)"><input type="number" className="input" value={local.seuilEffortPaix} onChange={(e) => set("seuilEffortPaix", e.target.value)} /></Champ>
          <Champ label="Assujettir les prestations">
            <select className="input" value={local.assujettirPrestations ? "1" : "0"} onChange={(e) => set("assujettirPrestations", e.target.value === "1")}>
              <option value="0">Non</option><option value="1">Oui</option>
            </select>
          </Champ>
          <Champ label="Assujettir les stages">
            <select className="input" value={local.assujettirStages ? "1" : "0"} onChange={(e) => set("assujettirStages", e.target.value === "1")}>
              <option value="0">Non</option><option value="1">Oui</option>
            </select>
          </Champ>
        </Grid>
      )}

      {onglet === "Règles" && (
        <Grid>
          <Champ label="Renouvellements CDD max"><input type="number" className="input" value={local.cddRenouvellementsMax} onChange={(e) => set("cddRenouvellementsMax", Number(e.target.value))} /></Champ>
          <Champ label="Durée maximale CDD (mois)"><input type="number" className="input" value={local.cddDureeMaxMois} onChange={(e) => set("cddDureeMaxMois", Number(e.target.value))} /></Champ>
          <Champ label="Durée maximale stage (mois)"><input type="number" className="input" value={local.stageDureeMaxMois} onChange={(e) => set("stageDureeMaxMois", Number(e.target.value))} /></Champ>
          <Champ label="Renouvellements prestation max (0 = illimité)"><input type="number" className="input" value={local.prestationRenouvellementsMax} onChange={(e) => set("prestationRenouvellementsMax", Number(e.target.value))} /></Champ>
          <Champ label="Âge minimum d'embauche"><input type="number" className="input" value={local.ageMinEmbauche} onChange={(e) => set("ageMinEmbauche", Number(e.target.value))} /></Champ>
          <Champ label="Âge général de retraite"><input type="number" className="input" value={local.ageRetraiteGeneral} onChange={(e) => set("ageRetraiteGeneral", Number(e.target.value))} /></Champ>
          <Champ label="Durée par défaut CDD (mois)"><input type="number" className="input" value={local.dureeDefautCddMois} onChange={(e) => set("dureeDefautCddMois", Number(e.target.value))} /></Champ>
          <Champ label="Durée par défaut prestation (mois)"><input type="number" className="input" value={local.dureeDefautPrestationMois} onChange={(e) => set("dureeDefautPrestationMois", Number(e.target.value))} /></Champ>
          <Champ label="Durée par défaut stage (mois)"><input type="number" className="input" value={local.dureeDefautStageMois} onChange={(e) => set("dureeDefautStageMois", Number(e.target.value))} /></Champ>
        </Grid>
      )}

      {onglet === "Alertes" && (
        <Grid>
          <Champ label="Seuil alerte CDD (mois avant échéance)"><input type="number" className="input" value={local.seuilAlerteCddMois} onChange={(e) => set("seuilAlerteCddMois", Number(e.target.value))} /></Champ>
          <Champ label="Seuil alerte prestation (mois)"><input type="number" className="input" value={local.seuilAlertePrestationMois} onChange={(e) => set("seuilAlertePrestationMois", Number(e.target.value))} /></Champ>
          <Champ label="Seuil alerte stage (mois)"><input type="number" className="input" value={local.seuilAlerteStageMois} onChange={(e) => set("seuilAlerteStageMois", Number(e.target.value))} /></Champ>
          <Champ label="Horizon de veille (mois)"><input type="number" className="input" value={local.horizonVeilleMois} onChange={(e) => set("horizonVeilleMois", Number(e.target.value))} /></Champ>
          <Champ label="Son activé par défaut">
            <select className="input" value={local.sonActifDefaut ? "1" : "0"} onChange={(e) => set("sonActifDefaut", e.target.value === "1")}>
              <option value="1">Oui</option><option value="0">Non</option>
            </select>
          </Champ>
        </Grid>
      )}

      {onglet === "Retraite" && (
        <Grid>
          <Champ label="Seuil 12 mois"><input type="number" className="input" value={local.retraiteSeuil12Mois} onChange={(e) => set("retraiteSeuil12Mois", Number(e.target.value))} /></Champ>
          <Champ label="Seuil 6 mois"><input type="number" className="input" value={local.retraiteSeuil6Mois} onChange={(e) => set("retraiteSeuil6Mois", Number(e.target.value))} /></Champ>
          <Champ label="Seuil 3 mois"><input type="number" className="input" value={local.retraiteSeuil3Mois} onChange={(e) => set("retraiteSeuil3Mois", Number(e.target.value))} /></Champ>
          <Champ label="Seuil 1 mois"><input type="number" className="input" value={local.retraiteSeuil1Mois} onChange={(e) => set("retraiteSeuil1Mois", Number(e.target.value))} /></Champ>
          <Champ label="Préavis (mois)"><input type="number" className="input" value={local.retraitePreavisMois} onChange={(e) => set("retraitePreavisMois", Number(e.target.value))} /></Champ>
          <Champ label="Alerte sonore retraite">
            <select className="input" value={local.retraiteAlerteSonore ? "1" : "0"} onChange={(e) => set("retraiteAlerteSonore", e.target.value === "1")}>
              <option value="1">Oui</option><option value="0">Non</option>
            </select>
          </Champ>
          <Champ label="Conserver les retraités dans les effectifs">
            <select className="input" value={local.conserverRetraitesDansEffectifs ? "1" : "0"} onChange={(e) => set("conserverRetraitesDansEffectifs", e.target.value === "1")}>
              <option value="0">Non</option><option value="1">Oui</option>
            </select>
          </Champ>
        </Grid>
      )}

      {onglet === "Listes" && (
        <div className="space-y-5">
          <ListeEditable
            titre="Services"
            items={services}
            nouveau={nouveauService}
            onNouveauChange={setNouveauService}
            onAjouter={async () => { if (!nouveauService.trim()) return; await addServiceApi(nouveauService.trim()); setNouveauService(""); refreshSettings(); }}
            onSupprimer={async (n) => { await removeServiceApi(n); refreshSettings(); }}
          />
          <ListeEditable
            titre="Responsables"
            items={responsables}
            nouveau={nouveauResponsable}
            onNouveauChange={setNouveauResponsable}
            onAjouter={async () => { if (!nouveauResponsable.trim()) return; await addResponsableApi(nouveauResponsable.trim()); setNouveauResponsable(""); refreshSettings(); }}
            onSupprimer={async (n) => { await removeResponsableApi(n); refreshSettings(); }}
          />
        </div>
      )}

      {onglet === "Affichage" && (
        <Grid>
          <Champ label="Thème">
            <select className="input" value={local.theme} onChange={(e) => set("theme", e.target.value)}>
              <option value="clair">Clair</option><option value="sombre">Sombre</option><option value="systeme">Système</option>
            </select>
          </Champ>
          <Champ label="Ruban par défaut">
            <select className="input" value={local.rubanParDefaut} onChange={(e) => set("rubanParDefaut", e.target.value)}>
              <option value="salarie">Personnel salarié</option><option value="prestataire">Prestataires</option><option value="stagiaire">Stagiaires</option>
            </select>
          </Champ>
          <Champ label="Lignes par page"><input type="number" className="input" value={local.lignesParPage} onChange={(e) => set("lignesParPage", Number(e.target.value))} /></Champ>
          <Champ label="Présentation à l'ouverture">
            <select className="input" value={local.introAOuverture ? "1" : "0"} onChange={(e) => set("introAOuverture", e.target.value === "1")}>
              <option value="1">Oui</option><option value="0">Non</option>
            </select>
          </Champ>
          <Champ label="Historique des graphiques">
            <select className="input" value={local.historiqueGraphiques ? "1" : "0"} onChange={(e) => set("historiqueGraphiques", e.target.value === "1")}>
              <option value="1">Oui</option><option value="0">Non</option>
            </select>
          </Champ>
        </Grid>
      )}

      <div className="flex justify-end gap-2 pt-5 mt-5 border-t">
        <button onClick={onFermer} className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">Annuler</button>
        <button onClick={enregistrer} disabled={enregistrement} className="rounded-lg bg-medical-blue-600 hover:bg-medical-blue-700 text-white px-5 py-2 text-xs font-semibold disabled:opacity-50">
          {enregistrement ? "Enregistrement…" : "Enregistrer les paramètres"}
        </button>
      </div>

      <style jsx global>{`
        .input { width: 100%; border-radius: 0.5rem; border: 1px solid rgb(226 232 240); padding: 0.5rem 0.65rem; font-size: 0.78rem; background: white; }
        .dark .input { border-color: rgb(51 65 85); background: rgb(15 23 42); color: rgb(226 232 240); }
        .input:focus { outline: none; box-shadow: 0 0 0 2px rgba(20, 78, 222, 0.35); }
      `}</style>
    </Modal>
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

function ListeEditable({
  titre, items, nouveau, onNouveauChange, onAjouter, onSupprimer,
}: {
  titre: string; items: string[]; nouveau: string; onNouveauChange: (v: string) => void; onAjouter: () => void; onSupprimer: (n: string) => void;
}) {
  return (
    <div>
      <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">{titre}</h4>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {items.map((i) => (
          <span key={i} className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px]">
            {i}
            <button onClick={() => onSupprimer(i)} className="text-slate-400 hover:text-red-500"><X size={11} /></button>
          </span>
        ))}
        {items.length === 0 && <span className="text-[11px] text-slate-400">Aucun élément.</span>}
      </div>
      <div className="flex gap-1.5">
        <input className="input flex-1" placeholder={`Nouveau : ${titre.toLowerCase()}`} value={nouveau} onChange={(e) => onNouveauChange(e.target.value)} />
        <button onClick={onAjouter} className="rounded-lg bg-medical-blue-600 text-white px-3 text-xs font-semibold">Ajouter</button>
      </div>
    </div>
  );
}
