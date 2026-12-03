import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getScenario, lessons } from "@/lib/scenarios";
import { categoryLabel } from "@/lib/scenarios/types";
import { Workbench } from "@/components/workbench/Workbench";
import { IconPrev, IconNext } from "@/components/layout/icons";

export function generateStaticParams() {
  return lessons().map((l) => ({ slug: l.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/lecons/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const scenario = getScenario(slug);
  if (!scenario) return { title: "Leçon introuvable" };
  return {
    title: scenario.title,
    description: scenario.objective,
  };
}

export default async function LessonPage({
  params,
}: PageProps<"/lecons/[slug]">) {
  const { slug } = await params;
  const scenario = getScenario(slug);
  if (!scenario) notFound();

  const all = lessons();
  const i = all.findIndex((l) => l.id === scenario.id);
  const prev = i > 0 ? all[i - 1] : null;
  const next = i < all.length - 1 ? all[i + 1] : null;

  return (
    <div className="flex flex-col gap-4">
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
          <span>{categoryLabel(scenario.category)}</span>
          <span aria-hidden>›</span>
          <span className="text-navy">{scenario.title}</span>
        </nav>

        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="chip chip-accent">
              Leçon {scenario.lesson} · {categoryLabel(scenario.category)}
            </span>
            <h1 className="mt-2 font-title text-2xl font-bold leading-tight md:text-3xl">
              {scenario.title}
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

      <Workbench key={scenario.id} scenarioId={scenario.id} />
    </div>
  );
}
