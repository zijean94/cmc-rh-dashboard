import type { Metadata } from "next";
import "./globals.css";
import { AppStateProvider } from "@/lib/app-state";

export const metadata: Metadata = {
  title: "Tableau de bord RH & Masse salariale — CMC Ouagadougou",
  description: "Centre Médico-Chirurgical de Ouagadougou — Direction des Ressources Humaines",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var theme = 'systeme';
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var effectiveDark = theme === 'sombre' || (theme === 'systeme' && systemDark);
    if (effectiveDark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen">
        <AppStateProvider>{children}</AppStateProvider>
      </body>
    </html>
  );
}
