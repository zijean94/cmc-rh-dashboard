import { db } from "@/db";
import { employees } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getSettings } from "@/lib/settings";
import { enrichEmployee } from "@/lib/derived";
import { formatDateFr, formatMontant } from "@/lib/dates";
import { LABEL_CATEGORIE, LABEL_STATUT_CONTRAT } from "@/lib/export/excel-helpers";

const LOGO_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
<path d="M50 6 L88 22 L88 48 C88 72 72 90 50 96 C28 90 12 72 12 48 L12 22 Z" fill="#144EDE"/>
<rect x="42" y="26" width="16" height="48" rx="3" fill="#ffffff"/>
<rect x="26" y="42" width="48" height="16" rx="3" fill="#ffffff"/>
<polyline points="18,66 30,66 36,54 44,78 50,60 56,72 62,66 82,66" fill="none" stroke="#18B56B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export async function buildStandaloneTableauHtml(): Promise<string> {
  const settings = await getSettings();
  const rows = await db.select().from(employees).orderBy(asc(employees.numeroOrdre));
  const enriched = rows.map((e) => enrichEmployee(e, settings));

  const categories = ["salarie", "prestataire", "stagiaire"] as const;

  const sectionsHtml = categories
    .map((cat) => {
      const liste = enriched.filter((e) => e.categorie === cat);
      const totalBrut = liste.reduce((s, e) => s + e.cotisations.salaireBrut, 0);
      const totalNet = liste.reduce((s, e) => s + e.cotisations.netAPayer, 0);
      const totalCout = liste.reduce((s, e) => s + e.cotisations.coutTotalEmployeur, 0);

      const lignes = liste
        .map(
          (e) => `<tr>
        <td>${e.numeroOrdre}</td><td>${esc(e.nom)}</td><td>${esc(e.prenom)}</td><td>${esc(e.service)}</td>
        <td>${esc(e.fonction)}</td><td>${esc(e.typeContrat)}</td><td>${formatDateFr(e.dateDebut)}</td>
        <td>${e.typeContrat === "CDI" ? "—" : formatDateFr(e.dateFin ?? e.dateFinCalculee)}</td>
        <td><span class="badge badge-${e.statutContrat}">${esc(LABEL_STATUT_CONTRAT[e.statutContrat] ?? e.statutContrat)}</span></td>
        <td class="num">${formatMontant(e.cotisations.salaireBrut, settings.etablissementDevise)}</td>
        <td class="num">${formatMontant(e.cotisations.netAPayer, settings.etablissementDevise)}</td>
        <td class="num">${formatMontant(e.cotisations.coutTotalEmployeur, settings.etablissementDevise)}</td>
      </tr>`
        )
        .join("\n");

      return `<section class="ruban" id="ruban-${cat}">
      <div class="kpis">
        <div class="kpi"><span>Effectif</span><strong>${liste.length}</strong></div>
        <div class="kpi"><span>Masse brute</span><strong>${formatMontant(totalBrut, settings.etablissementDevise)}</strong></div>
        <div class="kpi"><span>Net à payer</span><strong>${formatMontant(totalNet, settings.etablissementDevise)}</strong></div>
        <div class="kpi"><span>Coût employeur</span><strong>${formatMontant(totalCout, settings.etablissementDevise)}</strong></div>
      </div>
      <div class="table-wrap">
      <table>
        <thead><tr><th>N°</th><th>Nom</th><th>Prénom</th><th>Service</th><th>Fonction</th><th>Contrat</th><th>Début</th><th>Fin</th><th>Statut</th><th>Brut</th><th>Net</th><th>Coût employeur</th></tr></thead>
        <tbody>${lignes || `<tr><td colspan="12" class="vide">Aucun agent enregistré dans cette catégorie</td></tr>`}</tbody>
      </table>
      </div>
    </section>`;
    })
    .join("\n");

  const tabsHtml = categories
    .map((cat, i) => `<button class="tab ${i === 0 ? "active" : ""}" data-tab="${cat}">${esc(LABEL_CATEGORIE[cat])}</button>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(settings.etablissementSigle)} — Tableau de bord RH (hors ligne)</title>
<style>
  :root{--bleu:#144EDE;--bleu-fonce:#0F3CB3;--vert:#0D9256;--orange:#EE5A07;--rouge:#DC2626;--violet:#7640D8;--gris:#64748b;}
  *{box-sizing:border-box;}
  body{font-family:Segoe UI, Arial, sans-serif;margin:0;background:#f4f7fb;color:#1e293b;}
  header{background:linear-gradient(135deg,var(--bleu),var(--bleu-fonce));color:#fff;padding:20px 28px;display:flex;align-items:center;gap:16px;}
  header .logo{width:44px;height:44px;flex-shrink:0;}
  header h1{margin:0;font-size:19px;}
  header p{margin:2px 0 0;font-size:12.5px;opacity:.9;}
  .meta{padding:10px 28px;font-size:12px;color:var(--gris);background:#fff;border-bottom:1px solid #e2e8f0;}
  .tabs{display:flex;gap:6px;padding:14px 28px 0;background:#fff;}
  .tab{border:none;background:#eef5ff;color:var(--bleu-fonce);padding:9px 18px;border-radius:8px 8px 0 0;cursor:pointer;font-weight:600;font-size:13px;}
  .tab.active{background:var(--bleu);color:#fff;}
  .ruban{display:none;padding:20px 28px 40px;background:#fff;}
  .ruban.active{display:block;}
  .kpis{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:18px;}
  .kpi{background:#eef5ff;border-radius:10px;padding:12px 18px;min-width:150px;}
  .kpi span{display:block;font-size:11px;color:var(--gris);margin-bottom:4px;}
  .kpi strong{font-size:16px;color:var(--bleu-fonce);}
  .table-wrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:10px;}
  table{border-collapse:collapse;width:100%;font-size:12.5px;min-width:900px;}
  th{background:var(--bleu-fonce);color:#fff;padding:9px 10px;text-align:left;position:sticky;top:0;}
  td{padding:8px 10px;border-bottom:1px solid #eef2f7;}
  tr:nth-child(even) td{background:#f8fafc;}
  td.num{text-align:right;font-variant-numeric:tabular-nums;}
  td.vide{text-align:center;color:var(--gris);padding:24px;}
  .badge{padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;}
  .badge-en_cours{background:#d5f9e4;color:var(--vert);}
  .badge-echeance_proche{background:#ffedd4;color:var(--orange);}
  .badge-expire{background:#fee2e2;color:var(--rouge);}
  .badge-indetermine{background:#f3f4f6;color:var(--gris);}
  footer{padding:16px 28px;font-size:11px;color:var(--gris);text-align:center;}
  @media print{ .tabs{display:none;} .ruban{display:block !important;page-break-after:always;} }
</style>
</head>
<body>
<header>
  <div class="logo">${LOGO_SVG}</div>
  <div>
    <h1>${esc(settings.etablissementNom)}</h1>
    <p>${esc(settings.etablissementDirection)} — ${esc(settings.etablissementVille)}, ${esc(settings.etablissementPays)}</p>
  </div>
</header>
<div class="meta">Document autonome généré le ${formatDateFr(new Date())} — fonctionne hors connexion, aucune dépendance externe. Rubans indépendants : les statistiques ne sont jamais mélangées entre catégories.</div>
<div class="tabs">${tabsHtml}</div>
${sectionsHtml}
<footer>${esc(settings.etablissementSigle)} — Tableau de bord RH &amp; Masse salariale — Document confidentiel, usage interne uniquement.</footer>
<script>
document.querySelectorAll('.tab').forEach(function(btn){
  btn.addEventListener('click', function(){
    document.querySelectorAll('.tab').forEach(function(b){ b.classList.remove('active'); });
    document.querySelectorAll('.ruban').forEach(function(r){ r.classList.remove('active'); });
    btn.classList.add('active');
    document.getElementById('ruban-' + btn.dataset.tab).classList.add('active');
  });
});
document.getElementById('ruban-salarie').classList.add('active');
</script>
</body>
</html>`;
}
