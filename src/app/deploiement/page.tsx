import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Server, Cloud, DatabaseBackup, KeyRound } from "lucide-react";

export default function DeploiementPage() {
  return (
    <div className="min-h-screen">
      <header className="bg-gradient-to-br from-medical-blue-600 to-medical-blue-800 text-white px-6 py-6">
        <div className="mx-auto max-w-3xl flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5"><Logo size={38} /></div>
          <div>
            <h1 className="text-lg font-bold">Guide de déploiement</h1>
            <p className="text-xs text-blue-100">Mise en production de l&apos;application complète</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-6 space-y-5">
        <Link href="/" className="text-xs font-semibold text-medical-blue-600 hover:underline">← Retour au tableau de bord</Link>

        <Bloc icon={<Cloud size={18} />} titre="Option A — Vercel + Neon (recommandé pour le cloud)">
          <ol className="list-decimal list-inside space-y-1.5">
            <li>Créez une base PostgreSQL gratuite sur <strong>neon.tech</strong> et copiez la chaîne de connexion.</li>
            <li>Poussez le code du projet sur un dépôt GitHub.</li>
            <li>Importez le dépôt dans Vercel (vercel.com/new).</li>
            <li>Dans les variables d&apos;environnement du projet Vercel, ajoutez <code>DATABASE_URL</code> avec la chaîne Neon.</li>
            <li>Déployez, puis exécutez <code>npx drizzle-kit push</code> une fois en local pointant vers la base Neon pour créer les tables.</li>
          </ol>
        </Bloc>

        <Bloc icon={<Server size={18} />} titre="Option B — Serveur interne de l'établissement">
          <ol className="list-decimal list-inside space-y-1.5">
            <li>Installez Node.js LTS et PostgreSQL sur le serveur.</li>
            <li>Créez une base de données et un rôle applicatif dédiés (ne jamais utiliser le compte superutilisateur).</li>
            <li>Copiez le projet, exécutez <code>npm install</code> puis <code>npm run build</code>.</li>
            <li>Configurez <code>DATABASE_URL</code> dans un fichier <code>.env</code> (jamais dans le code source).</li>
            <li>Lancez l&apos;application avec <code>npm start</code>, idéalement supervisée par un gestionnaire de processus (pm2, service Windows).</li>
          </ol>
        </Bloc>

        <Bloc icon={<KeyRound size={18} />} titre="Configuration de DATABASE_URL">
          <p>La variable d&apos;environnement <code>DATABASE_URL</code> doit suivre le format :</p>
          <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 text-[11px] overflow-x-auto mt-2">postgresql://utilisateur:motdepasse@hote:5432/nom_de_la_base</pre>
          <p className="mt-2">Ne jamais coder cette valeur en dur dans le code source : elle doit toujours provenir des variables d&apos;environnement.</p>
        </Bloc>

        <Bloc icon={<DatabaseBackup size={18} />} titre="Sauvegarde et restauration">
          <ul className="list-disc list-inside space-y-1.5">
            <li><code>GET /api/sauvegarde</code> — récupère une sauvegarde JSON complète (employés, historique salarial, paramètres).</li>
            <li><code>GET /api/sauvegarde?fichier=1</code> — force le téléchargement du fichier de sauvegarde.</li>
            <li><code>POST /api/sauvegarde</code> avec <code>{`{ "mode": "remplacer" | "ajouter", "data": {...} }`}</code> — restaure les données.</li>
            <li>Le mode « remplacer » réinitialise entièrement la base ; le mode « ajouter » fusionne les données sans écraser l&apos;existant.</li>
          </ul>
        </Bloc>
      </div>
    </div>
  );
}

function Bloc({ icon, titre, children }: { icon: React.ReactNode; titre: string; children: React.ReactNode }) {
  return (
    <div className="surface rounded-xl border shadow-card p-5">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="rounded-lg bg-medical-blue-50 dark:bg-medical-blue-950/40 text-medical-blue-600 dark:text-medical-blue-400 p-2">{icon}</span>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{titre}</h3>
      </div>
      <div className="text-[12.5px] text-slate-500 dark:text-slate-400 leading-relaxed">{children}</div>
    </div>
  );
}
