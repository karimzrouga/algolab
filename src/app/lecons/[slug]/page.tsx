import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { assertCatalogConsistent, getScenario } from "@/lib/scenarios";
import { lessonById, lessons } from "@/lib/scenarios/catalog";
import type { InitialSimulation } from "@/lib/scenarios/types";
import { categoryLabel } from "@/lib/scenarios/types";
import { Workbench } from "@/components/workbench/Workbench";
import { IconPrev, IconNext } from "@/components/layout/icons";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  SITE_LANG,
  SITE_NAME,
  absoluteUrl,
  metaDescription,
  openGraph,
  twitterCard,
} from "@/lib/site";

export function generateStaticParams() {
  assertCatalogConsistent();
  return lessons().map((l) => ({ slug: l.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/lecons/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lesson = lessonById(slug);
  if (!lesson) return { title: "Leçon introuvable" };
  const description = metaDescription(lesson.objective);
  const path = `/lecons/${lesson.id}`;
  return {
    title: lesson.title,
    description,
    alternates: { canonical: path },
    openGraph: openGraph({ path, title: lesson.title, description }),
    twitter: twitterCard({ title: lesson.title, description }),
  };
}

export default async function LessonPage({
  params,
}: PageProps<"/lecons/[slug]">) {
  const { slug } = await params;
  const lesson = lessonById(slug);
  if (!lesson) notFound();

  // Simulation complète : le serveur prépare les images et le code afin que
  // la première étape soit déjà rendue dans le HTML.
  const scenario = getScenario(slug);
  if (!scenario) notFound();

  const { validate, generate, code: buildCode, ...data } = scenario;
  const check = validate(scenario.defaults);
  if (!check.ok) notFound();

  const initial: InitialSimulation = {
    data,
    frames: generate(check.value),
    code: buildCode(check.value),
  };

  const all = lessons();
  const i = all.findIndex((l) => l.id === lesson.id);
  const prev = i > 0 ? all[i - 1] : null;
  const next = i < all.length - 1 ? all[i + 1] : null;

  const path = `/lecons/${lesson.id}`;
  const description = metaDescription(lesson.objective);
  const categoryName = categoryLabel(lesson.category);

  const lessonJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: lesson.title,
      description,
      url: absoluteUrl(path),
      inLanguage: SITE_LANG,
      learningResourceType: "Leçon interactive",
      educationalLevel: "Débutant à intermédiaire",
      isAccessibleForFree: true,
      about: categoryName,
      provider: {
        "@type": "EducationalOrganization",
        name: SITE_NAME,
        url: absoluteUrl("/"),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Toutes les leçons", item: absoluteUrl("/lecons") },
        { "@type": "ListItem", position: 3, name: lesson.title, item: absoluteUrl(path) },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <JsonLd data={lessonJsonLd} />
      <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-3 px-3 pt-4 md:px-6">
        <nav
          aria-label="Fil d'ariane"
          className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted"
        >
          <Link
            href="/lecons"
            className="py-1.5 hover:text-accent-ink"
          >
            Leçons
          </Link>
          <span aria-hidden>›</span>
          <span>{categoryLabel(lesson.category)}</span>
          <span aria-hidden>›</span>
          <span className="text-navy">{lesson.title}</span>
        </nav>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="chip chip-accent">
              Leçon {lesson.lesson} · {categoryLabel(lesson.category)}
            </span>
            <h1 className="mt-2 font-title text-2xl font-bold leading-tight md:text-3xl">
              {lesson.title}
            </h1>
          </div>
          <div className="flex gap-2">
            {prev ? (
              <Link
                href={`/lecons/${prev.id}`}
                className="btn btn-outline"
                title={`Leçon précédente : ${prev.title}`}
              >
                <IconPrev width={15} height={15} />
                <span className="hidden sm:inline">Précédente</span>
              </Link>
            ) : (
              <span className="btn btn-outline cursor-not-allowed opacity-40">
                <IconPrev width={15} height={15} />
                <span className="hidden sm:inline">Précédente</span>
              </span>
            )}
            {next ? (
              <Link
                href={`/lecons/${next.id}`}
                className="btn btn-outline"
                title={`Leçon suivante : ${next.title}`}
              >
                <span className="hidden sm:inline">Suivante</span>
                <IconNext width={15} height={15} />
              </Link>
            ) : (
              <span className="btn btn-outline cursor-not-allowed opacity-40">
                <span className="hidden sm:inline">Suivante</span>
                <IconNext width={15} height={15} />
              </span>
            )}
          </div>
        </header>
      </div>

      <Workbench key={lesson.id} scenarioId={lesson.id} initial={initial} />
    </div>
  );
}
