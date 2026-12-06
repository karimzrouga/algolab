"use client";

import Link from "next/link";
import { lessonById } from "@/lib/scenarios/catalog";
import { categoryLabel } from "@/lib/scenarios/types";
import { useProgress } from "@/lib/simulation/progress";
import { IconPlay } from "@/components/layout/icons";

export function ResumeSection() {
  const progress = useProgress();
  const lastId = progress.lastLesson;
  const scenario = lastId ? lessonById(lastId) : undefined;
  const pct = lastId ? (progress.completed[lastId] ?? 0) : 0;

  return (
    <section aria-label="Reprendre mon apprentissage">
      <h2 className="font-title text-xl font-bold md:text-2xl">
        Reprendre mon apprentissage
      </h2>

      {!scenario ? (
        <div className="card mt-3 flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
          <p className="text-sm text-muted">
            Aucune leçon commencée pour l&apos;instant. Votre progression sera
            enregistrée automatiquement dans ce navigateur.
          </p>
          <Link
            href="/lecons/comprendre-une-variable"
            className="btn btn-primary sm:ml-auto"
          >
            <IconPlay width={15} height={15} />
            Commencer
          </Link>
        </div>
      ) : (
        <div className="card mt-3 flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="chip chip-accent">
              Leçon {scenario.lesson} · {categoryLabel(scenario.category)}
            </span>
            <p className="mt-2 font-title text-lg font-bold leading-snug">
              {scenario.title}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="progress-track w-40" aria-hidden>
                <div
                  className="progress-fill"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-muted">{pct} %</span>
            </div>
          </div>
          <Link
            href={`/lecons/${scenario.id}`}
            className="btn btn-primary sm:ml-auto"
          >
            <IconPlay width={15} height={15} />
            {pct > 0 && pct < 100 ? "Continuer la leçon" : "Revoir la leçon"}
          </Link>
        </div>
      )}
    </section>
  );
}
