import type { Metadata, Viewport } from "next";
import { Barlow_Semi_Condensed, Inter } from "next/font/google";
import "./globals.css";
import { SettingsProvider } from "@/lib/settings";
import { AppShell } from "@/components/layout/AppShell";

const titleFont = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
});

const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AlgoLab — Comprendre. Simuler. Programmer.",
    template: "%s · AlgoLab",
  },
  description:
    "AlgoLab : site pédagogique interactif pour visualiser l'exécution des algorithmes étape par étape — variables, conditions, boucles, procédures, fonctions, récursivité, pointeurs, tableaux, matrices, chaînes, enregistrements, listes chaînées, piles et files, arbres binaires, tris et recherches.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8f4ea",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${titleFont.variable} ${bodyFont.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <SettingsProvider>
          <AppShell>{children}</AppShell>
        </SettingsProvider>
      </body>
    </html>
  );
}
