"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { lessons } from "@/lib/scenarios/catalog";
import { categoryLabel } from "@/lib/scenarios/types";
import { useProgress } from "@/lib/simulation/progress";
import { IconNext, IconPrev } from "@/components/layout/icons";

const ALL_LESSONS = lessons();

export function LessonCarousel({ activeId }: { activeId: string }) {
  const progress = useProgress();
  const scroller = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: 1 | -1) => {
    scroller.current?.scrollBy({ left: dir * 264, behavior: "smooth" });
  };

  const activeIndex = ALL_LESSONS.findIndex((l) => l.id === activeId);
  const activeCardRef = useRef<HTMLAnchorElement>(null);

  // Au montage, centre la leçon active plutôt que de rester au début.
  useEffect(() => {
    const el = activeCardRef.current;
    const box = scroller.current;
    if (!el || !box) return;
    const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: "auto" });
  }, [activeId]);

  return (
    <section
      aria-label="Leçons"
      className="card overflow-hidden"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <h2 className="font-title text-base font-bold md:text-lg">Leçons</h2>
        <span className="chip">
          {activeIndex >= 0 ? activeIndex + 1 : 0} / {ALL_LESSONS.length}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            className="btn btn-outline !px-2.5"
            onClick={() => scrollByCards(-1)}
            aria-label="Faire défiler vers la leçon précédente"
            title="Leçons précédentes"
          >
            <IconPrev width={15} height={15} />
          </button>
          <button
            type="button"
            className="btn btn-outline !px-2.5"
            onClick={() => scrollByCards(1)}
            aria-label="Faire défiler vers la leçon suivante"
            title="Leçons suivantes"
          >
            <IconNext width={15} height={15} />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        tabIndex={0}
        role="list"
        aria-label="Liste des leçons"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            scrollByCards(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            scrollByCards(-1);
          }
        }}
        className="scroll-area flex snap-x gap-3 overflow-x-auto scroll-pl-[calc((100%_-_14rem)/2)] px-4 py-4"
      >
        {ALL_LESSONS.map((lesson) => {
          const pct = progress.completed[lesson.id] ?? 0;
          const active = lesson.id === activeId;
          return (
            <Link
              key={lesson.id}
              href={`/lecons/${lesson.id}`}
              ref={active ? activeCardRef : undefined}
              role="listitem"
              aria-current={active ? "true" : undefined}
              className={[
                "relative flex w-56 shrink-0 snap-start flex-col gap-2 rounded-xl border-2 p-3 transition-colors",
                active
                  ? "border-accent bg-accent-soft"
                  : "border-line bg-white hover:border-accent/60 hover:bg-accent-soft/40",
              ].join(" ")}
            >
              <div className="flex items-center gap-2">
                <span
                  className={[
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                    active ? "bg-accent-ink text-white" : "bg-navy text-white",
                  ].join(" ")}
                  aria-hidden
                >
                  {lesson.lesson}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {categoryLabel(lesson.category)}
                </span>
              </div>
              <span className="line-clamp-2 text-sm font-semibold leading-snug text-navy">
                {lesson.title}
              </span>
              <div className="mt-auto">
                <div className="progress-track" aria-hidden>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="mt-1 block text-[11px] font-semibold text-muted">
                  {pct >= 100 ? "Terminée" : `${pct} %`}
                  {pct > 0 && pct < 100 ? " (en cours)" : ""}
                </span>
                <span className="sr-only">
                  Progression de la leçon : {pct}%
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
