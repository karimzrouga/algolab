import type { Metadata } from "next";
import { LessonsList } from "@/components/lessons/LessonsList";
import { JsonLd } from "@/components/seo/JsonLd";
import { CATALOG } from "@/lib/scenarios/catalog";
import {
  SITE_LANG,
  SITE_NAME,
  absoluteUrl,
  metaDescription,
  openGraph,
  twitterCard,
} from "@/lib/site";

const DESCRIPTION = metaDescription(
  "Toutes les leçons d'AlgoLab : variables, boucles, fonctions, récursivité, tableaux, listes, piles, files, arbres, tris, recherches, graphes et diviser pour régner — simulation pas à pas, pseudocode et code.",
);

const PATH = "/lecons";

export const metadata: Metadata = {
  title: "Toutes les leçons",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: openGraph({ path: PATH, title: "Toutes les leçons", description: DESCRIPTION }),
  twitter: twitterCard({ title: "Toutes les leçons", description: DESCRIPTION }),
};

const LESSONS_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Toutes les leçons AlgoLab",
    url: absoluteUrl(PATH),
    inLanguage: SITE_LANG,
    description: DESCRIPTION,
    numberOfItems: CATALOG.length,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: absoluteUrl("/"),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Toutes les leçons", item: absoluteUrl(PATH) },
    ],
  },
];

export default function LessonsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <JsonLd data={LESSONS_JSON_LD} />
      <header className="mb-8">
        <span className="chip">Catalogue</span>
        <h1 className="mt-3 font-title text-3xl font-bold md:text-4xl">
          Toutes les leçons
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          {CATALOG.length} leçons guidées, chacune avec une simulation
          interactive, un pseudocode et des exemples en C, Python, Java,
          TypeScript et JavaScript. Votre progression est enregistrée
          automatiquement dans ce navigateur.
        </p>
      </header>
      <LessonsList />
    </div>
  );
}
