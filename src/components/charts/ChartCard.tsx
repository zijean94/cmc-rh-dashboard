"use client";

import { useRef, useState } from "react";
import { Download, Table2, Printer, ChevronDown, ChevronUp } from "lucide-react";

export interface ChartCardProps {
  titre: string;
  commentaire?: string;
  hauteur?: number;
  enfant: React.ReactNode;
  donneesTable?: { colonnes: string[]; lignes: (string | number)[][] };
}

export function ChartCard({ titre, commentaire, hauteur = 280, enfant, donneesTable }: ChartCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [detailsOuverts, setDetailsOuverts] = useState(false);

  function exporterSvg() {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(clone);
    const blob = new Blob([`<?xml version="1.0" standalone="no"?>\r\n${source}`], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${titre.replace(/[^a-z0-9]+/gi, "_")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function imprimerGraphique() {
    window.print();
  }

  return (
    <div className="surface rounded-xl border shadow-card p-4 animate-fade-in">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">{titre}</h3>
        <div className="flex items-center gap-1 shrink-0">
          {donneesTable && (
            <button
              onClick={() => setDetailsOuverts((v) => !v)}
              className="rounded-md p-1.5 text-slate-400 hover:text-medical-blue-600 hover:bg-medical-blue-50 dark:hover:bg-medical-blue-950/40 transition-colors"
              title="Détails"
            >
              <Table2 size={14} />
            </button>
          )}
          <button
            onClick={exporterSvg}
            className="rounded-md p-1.5 text-slate-400 hover:text-medical-blue-600 hover:bg-medical-blue-50 dark:hover:bg-medical-blue-950/40 transition-colors"
            title="Exporter en SVG"
          >
            <Download size={14} />
          </button>
          <button
            onClick={imprimerGraphique}
            className="rounded-md p-1.5 text-slate-400 hover:text-medical-blue-600 hover:bg-medical-blue-50 dark:hover:bg-medical-blue-950/40 transition-colors no-print"
            title="Imprimer"
          >
            <Printer size={14} />
          </button>
        </div>
      </div>
      <div ref={ref} style={{ width: "100%", height: hauteur }}>
        {enfant}
      </div>
      {commentaire && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 italic leading-snug">{commentaire}</p>}
      {donneesTable && (
        <div className="mt-2">
          <button
            onClick={() => setDetailsOuverts((v) => !v)}
            className="flex items-center gap-1 text-[11px] font-medium text-medical-blue-600 dark:text-medical-blue-400"
          >
            {detailsOuverts ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {detailsOuverts ? "Masquer le détail" : "Afficher le détail"}
          </button>
          {detailsOuverts && (
            <div className="mt-2 overflow-x-auto rounded-lg border">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60">
                    {donneesTable.colonnes.map((c) => (
                      <th key={c} className="px-2 py-1.5 text-left font-semibold text-slate-500 dark:text-slate-400">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {donneesTable.lignes.map((l, i) => (
                    <tr key={i} className="border-t">
                      {l.map((v, j) => (
                        <td key={j} className="px-2 py-1.5 text-slate-600 dark:text-slate-300">{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
