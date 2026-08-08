import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Download, Globe, Github, CloudUpload, MessageCircle } from "lucide-react";

const ETAPES = [
  {
    icon: <Download size={18} />,
    titre: "1. Télécharger la page autonome",
    texte: "Ouvrez /api/tableau depuis le tableau de bord, puis enregistrez la page (Ctrl+S) sous index.html. Ce fichier est totalement autonome : aucune dépendance externe, il fonctionne même hors connexion.",
  },
  {
    icon: <MessageCircle size={18} />,
    titre: "2. Partager par WhatsApp",
    texte: "Le fichier index.html peut être envoyé tel quel en pièce jointe sur WhatsApp. Le destinataire l'ouvre directement dans son navigateur, sans installation.",
  },
  {
    icon: <CloudUpload size={18} />,
    titre: "3. Héberger sur Netlify Drop",
    texte: "Rendez-vous sur app.netlify.com/drop et glissez-déposez le fichier index.html (ou un dossier contenant plusieurs exports). Un lien public est généré instantanément.",
  },
  {
    icon: <Globe size={18} />,
    titre: "4. Héberger sur Cloudflare Pages",
    texte: "Créez un projet Cloudflare Pages, choisissez le déploiement direct (« Upload assets ») et déposez le fichier index.html. Le site est publié sur un sous-domaine pages.dev.",
  },
  {
    icon: <Github size={18} />,
    titre: "5. Héberger sur GitHub Pages",
    texte: "Créez un dépôt GitHub, ajoutez le fichier index.html à la racine, activez GitHub Pages dans les paramètres du dépôt (branche main, dossier /). Le rapport devient accessible via une URL github.io.",
  },
];

export default function PublierPage() {
  return (
    <div className="min-h-screen">
      <header className="bg-gradient-to-br from-medical-blue-600 to-medical-blue-800 text-white px-6 py-6">
        <div className="mx-auto max-w-3xl flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5"><Logo size={38} /></div>
          <div>
            <h1 className="text-lg font-bold">Publier le rapport hors ligne</h1>
            <p className="text-xs text-blue-100">Guide simple de partage et d&apos;hébergement statique</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-6 space-y-4">
        <Link href="/" className="text-xs font-semibold text-medical-blue-600 hover:underline">← Retour au tableau de bord</Link>

        {ETAPES.map((e, i) => (
          <div key={i} className="surface rounded-xl border shadow-card p-5 flex gap-3">
            <span className="rounded-lg bg-medical-blue-50 dark:bg-medical-blue-950/40 text-medical-blue-600 dark:text-medical-blue-400 p-2.5 h-fit">{e.icon}</span>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">{e.titre}</h3>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 leading-relaxed">{e.texte}</p>
            </div>
          </div>
        ))}

        <a href="/api/tableau" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-medical-blue-600 hover:bg-medical-blue-700 text-white text-xs font-semibold px-4 py-2.5">
          <Download size={14} /> Ouvrir la page autonome (/api/tableau)
        </a>
      </div>
    </div>
  );
}
