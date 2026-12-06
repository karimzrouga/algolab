"use client";

import Link from "next/link";
import { CATEGORIES, categoryLabel } from "@/lib/scenarios/types";
import { CATALOG } from "@/lib/scenarios/catalog";
import { useProgress } from "@/lib/simulation/progress";

export function LessonsList() {
  const progress = useProgress();

  return (
    <div className="flex flex-col gap-10">
      {CATEGORIES.map((cat) => {
        const list = CATALOG.filter((s) => s.category === cat.id);
        if (list.length === 0) return null;
        return (
          <section key={cat.id} aria-labelledby={`cat-${cat.id}`}>
            <h2
              id={`cat-${cat.id}`}
              className="font-title text-xl font-bold md:text-2xl"
            >
              {cat.label}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              {cat.description}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((lesson) => {
                const pct = progress.completed[lesson.id] ?? 0;
                return (
                  <Link
                    key={lesson.id}
                    href={`/lecons/${lesson.id}`}
                    className="card group flex flex-col gap-2 p-4 transition-transform hover:-translate-y-0.5 hover:border-accent"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white transition-colors group-hover:bg-accent-ink">
                        {lesson.lesson}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {categoryLabel(lesson.category)}
                      </span>
                      {pct >= 100 && (
                        <span className="chip chip-ok ml-auto">Terminée</span>
                      )}
                    </div>
                    <h3 className="font-title text-base font-bold leading-snug group-hover:text-accent-ink">
                      {lesson.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted">
                      {lesson.objective}
                    </p>
                    <div className="mt-auto pt-2">
                      <div className="progress-track" aria-hidden>
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="sr-only">
                        Progression : {pct}%
                      </span>
                      <span className="mt-1 block text-[11px] font-semibold text-muted">
                        {pct > 0 ? `${pct} % complété` : "Non commencée"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
