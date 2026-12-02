import type { Metadata } from "next";
import { SettingsPanel } from "@/components/settings/SettingsPanel";

export const metadata: Metadata = {
  title: "Paramètres",
  description:
    "Réglez la vitesse des simulations, les animations et votre progression.",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6 md:py-12">
      <header className="mb-6">
        <span className="chip">Préférences</span>
        <h1 className="mt-3 font-title text-3xl font-bold md:text-4xl">
          Paramètres
        </h1>
        <p className="mt-2 text-muted">
          Tout est stocké localement dans votre navigateur : aucune donnée n&apos;est
          envoyée sur un serveur.
        </p>
      </header>
      <SettingsPanel />
    </div>
  );
}
