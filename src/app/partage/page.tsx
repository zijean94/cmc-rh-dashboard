"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Link from "next/link";
import { MessageCircle, Mail, MessageSquare, Copy, Check } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAppState } from "@/lib/app-state";

function LienCard({ titre, url, description }: { titre: string; url: string; description: string }) {
  const [qr, setQr] = useState("");
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 160, color: { dark: "#0F3CB3", light: "#FFFFFF" } }).then(setQr);
  }, [url]);

  function copier() {
    navigator.clipboard.writeText(url).then(() => {
      setCopie(true);
      setTimeout(() => setCopie(false), 1500);
    });
  }

  return (
    <div className="surface rounded-xl border shadow-card p-5">
      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">{titre}</h3>
      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mb-3">{description}</p>
      <div className="flex items-center gap-4">
        {qr && <img src={qr} alt={`QR code ${titre}`} width={110} height={110} className="rounded-lg border shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-mono break-all text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-lg p-2 mb-2">{url}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={copier} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold">
              {copie ? <Check size={12} /> : <Copy size={12} />} {copie ? "Copié" : "Copier"}
            </button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${titre} — ${url}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-medical-green-600 text-white px-2.5 py-1.5 text-[11px] font-semibold">
              <MessageCircle size={12} /> WhatsApp
            </a>
            <a href={`mailto:?subject=${encodeURIComponent(titre)}&body=${encodeURIComponent(url)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-medical-blue-600 text-white px-2.5 py-1.5 text-[11px] font-semibold">
              <Mail size={12} /> E-mail
            </a>
            <a href={`sms:?body=${encodeURIComponent(`${titre} — ${url}`)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-medical-violet-600 text-white px-2.5 py-1.5 text-[11px] font-semibold">
              <MessageSquare size={12} /> SMS
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PartagePage() {
  const { settings } = useAppState();
  const [origine, setOrigine] = useState("");

  useEffect(() => setOrigine(window.location.origin), []);

  if (!origine) return null;

  return (
    <div className="min-h-screen">
      <header className="bg-gradient-to-br from-medical-blue-600 to-medical-blue-800 text-white px-6 py-6">
        <div className="mx-auto max-w-4xl flex items-center gap-3">
          <div className="bg-white rounded-xl p-1.5"><Logo size={38} /></div>
          <div>
            <h1 className="text-lg font-bold">Partage du tableau de bord</h1>
            <p className="text-xs text-blue-100">{settings?.etablissementNom}</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 py-6 space-y-4">
        <Link href="/" className="text-xs font-semibold text-medical-blue-600 hover:underline">← Retour au tableau de bord</Link>

        <LienCard titre="Tableau de bord (accès complet)" url={origine} description="Lien vers l'application complète avec gestion des employés et des paramètres." />
        <LienCard titre="Rapport RH (lecture seule)" url={`${origine}/rapport`} description="Rapport consultable sans possibilité de modification, idéal pour la Direction." />
        <LienCard titre="Export Excel direct" url={`${origine}/api/export/excel`} description="Télécharge directement le classeur Excel complet de la masse salariale." />
        <LienCard titre="Tableau autonome hors-ligne" url={`${origine}/api/tableau`} description="Page HTML indépendante, sans dépendance externe, consultable hors connexion." />
      </div>
    </div>
  );
}
