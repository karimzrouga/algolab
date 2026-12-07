import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES } from "@/lib/scenarios/types";
import { CATALOG } from "@/lib/scenarios/catalog";
import { AlgoDemo } from "@/components/home/AlgoDemo";
import { ResumeSection } from "@/components/home/ResumeSection";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  SITE_DESCRIPTION,
  SITE_LANG,
  SITE_NAME,
  SITE_URL,
  openGraph,
  twitterCard,
} from "@/lib/site";
import {
  IconArray,
  IconCondition,
  IconDivide,
  IconFunction,
  IconGraph,
  IconList,
  IconLoop,
  IconMatrix,
  IconPointer,
  IconProcedure,
  IconRecord,
  IconRecursion,
  IconSearch,
  IconSort,
  IconStack,
  IconText,
  IconTree,
  IconVariable,
} from "@/components/layout/icons";

const CATEGORY_ICONS = {
  variables: IconVariable,
  conditions: IconCondition,
  boucles: IconLoop,
  procedures: IconProcedure,
  fonctions: IconFunction,
  recursivite: IconRecursion,
  pointeurs: IconPointer,
  tableaux: IconArray,
  matrices: IconMatrix,
  chaines: IconText,
  enregistrements: IconRecord,
  listes: IconList,
  piles: IconStack,
  arbres: IconTree,
  tri: IconSort,
  recherche: IconSearch,
  graphes: IconGraph,
  diviser: IconDivide,
} as const;

const STEPS = [
  {
    n: "1",
    title: "Choisissez une donnée",
    text: "Saisissez vos propres valeurs : tableau, matrice, chaîne ou variables.",
  },
  {
    n: "2",
    title: "Lancez la simulation",
    text: "Démarrer, pause, étape suivante ou précédente : vous pilotez le rythme.",
  },
  {
    n: "3",
    title: "Observez les variables",
    text: "Chaque comparaison, échange et affectation est expliqué en français simple.",
  },
];

const HOME_DESCRIPTION =
  "Apprenez les algorithmes en visualisant leur exécution : saisissez vos données, lancez la simulation et laissez chaque étape s'expliquer en français.";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: openGraph({
    path: "/",
    title: `${SITE_NAME} — Comprendre. Simuler. Programmer.`,
    description: HOME_DESCRIPTION,
  }),
  twitter: twitterCard({
    title: `${SITE_NAME} — Comprendre. Simuler. Programmer.`,
    description: HOME_DESCRIPTION,
  }),
};

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: `${SITE_NAME} — Comprendre. Simuler. Programmer.`,
  url: SITE_URL,
  inLanguage: SITE_LANG,
  description: SITE_DESCRIPTION,
};

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <JsonLd data={HOME_JSON_LD} />

      {/* Hero */}
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="chip chip-accent">
            Apprentissage interactif · Français
          </span>
          <h1 className="mt-4 font-title text-4xl font-bold leading-[1.05] tracking-tight text-navy sm:text-5xl md:text-6xl">
            Visualisez les algorithmes,{" "}
            <span className="text-accent-ink">étape par étape</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted md:text-lg">
            Modifiez les données, lancez la simulation et observez l&apos;évolution
            des variables et des structures de données en temps réel. Une
            explication courte accompagne chaque étape, avec le pseudocode et le
            code associés.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/lecons/comprendre-une-variable"
              className="btn btn-primary px-5 py-3 text-base"
            >
              Commencer à apprendre
            </Link>
            <Link
              href="/lecons"
              className="btn btn-outline px-5 py-3 text-base"
            >
              Explorer les simulations
            </Link>
          </div>
          <dl className="mt-8 flex flex-wrap gap-6">
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                Leçons
              </dt>
              <dd className="font-title text-3xl font-bold text-navy">
                {CATALOG.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                Algorithmes simulés
              </dt>
              <dd className="font-title text-3xl font-bold text-navy">
                {CATALOG.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                Chapitres
              </dt>
              <dd className="font-title text-3xl font-bold text-navy">
                {CATEGORIES.length}
              </dd>
            </div>
          </dl>
        </div>

        <AlgoDemo />
      </section>

      {/* Comment ça marche */}
      <section className="mt-14" aria-labelledby="comment">
        <h2
          id="comment"
          className="font-title text-xl font-bold md:text-2xl"
        >
          Comment ça marche ?
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="card p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-ink font-title text-sm font-bold text-white">
                {s.n}
              </span>
              <h3 className="mt-3 font-title text-base font-bold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Catégories */}
      <section className="mt-14" aria-labelledby="categories">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="categories" className="font-title text-xl font-bold md:text-2xl">
            Explorer par catégorie
          </h2>
          <Link
            href="/lecons"
            className="text-sm font-bold text-accent-ink underline-offset-4 hover:underline"
          >
            Voir toutes les leçons →
          </Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const count = CATALOG.filter((s) => s.category === cat.id).length;
            return (
              <Link
                key={cat.id}
                href={cat.href}
                className="card group flex flex-col gap-2 p-5 transition-transform hover:-translate-y-0.5 hover:border-accent"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-accent-soft text-accent-ink">
                  <Icon width={20} height={20} />
                </span>
                <h3 className="font-title text-lg font-bold group-hover:text-accent-ink">
                  {cat.label}
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {cat.tagline}
                </p>
                <p className="text-sm leading-relaxed text-muted">
                  {cat.description}
                </p>
                <span className="mt-1 text-xs font-bold text-accent-ink">
                  {count} leçon{count > 1 ? "s" : ""} →
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Progression */}
      <div className="mt-14">
        <ResumeSection />
      </div>
    </div>
  );
}
