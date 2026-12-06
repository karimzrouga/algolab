"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlgoMark, IconMenu, IconSettings } from "./icons";
import { categoryFromPath } from "./Sidebar";
import { categoryLabel } from "@/lib/scenarios/types";
import { CATALOG } from "@/lib/scenarios/catalog";
import { useProgress } from "@/lib/simulation/progress";

export function Header({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const progress = useProgress();
  const category = categoryFromPath(pathname);

  const chapter = category ? categoryLabel(category) : null;
  const chapterLessons = category
    ? CATALOG.filter((s) => s.category === category)
    : [];
  const doneInChapter = chapterLessons.filter(
    (s) => (progress.completed[s.id] ?? 0) >= 100,
  ).length;
  const totalDone = CATALOG.filter(
    (s) => (progress.completed[s.id] ?? 0) >= 100,
  ).length;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ivory/92 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 md:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Ouvrir le menu de navigation"
          className="btn btn-ghost !px-2 md:hidden"
        >
          <IconMenu />
        </button>

        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 min-w-0 [@media(pointer:fine)]:min-h-0"
        >
          <AlgoMark className="hidden sm:block" />
          <span className="min-w-0">
            <span className="block font-title text-xl font-bold leading-none tracking-tight">
              AlgoLab
            </span>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-muted sm:block">
              Comprendre. Simuler. Programmer.
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {chapter ? (
            <span
              className="chip chip-accent hidden sm:inline-flex"
              title="Chapitre actuel"
            >
              {chapter}
            </span>
          ) : (
            <span className="chip hidden sm:inline-flex">
              Tous les chapitres
            </span>
          )}

          <span
            className="chip whitespace-nowrap"
            title={
              chapter
                ? "Progression dans le chapitre actuel"
                : "Progression générale"
            }
          >
            <span aria-hidden className="text-accent-ink">
              ◆
            </span>
            {chapter ? (
              <>
                <strong className="font-bold">{doneInChapter}</strong>
                <span className="text-muted">/</span>
                {chapterLessons.length} leçons
              </>
            ) : (
              <>
                <strong className="font-bold">{totalDone}</strong>
                <span className="text-muted">/</span>
                {CATALOG.length} leçons
              </>
            )}
          </span>

          <Link
            href="/parametres"
            aria-label="Ouvrir les paramètres"
            className="btn btn-ghost !px-2.5"
            title="Paramètres"
          >
            <IconSettings />
          </Link>

          <a
            href="https://www.linkedin.com/in/karim-zrouga/"
            target="_blank"
            rel="noopener noreferrer"
            title="linkedin.com/in/karim-zrouga"
            aria-label="Conçu par Karim Zrouga — profil LinkedIn (nouvel onglet)"
            className="hidden items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white py-1.5 pl-2.5 pr-3 shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:border-[#0A66C2] hover:shadow-[0_4px_10px_rgba(15,23,42,0.12)] sm:flex"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="currentColor"
              aria-hidden
              className="text-[#0A66C2]"
            >
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
            <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#94A3B8]">
              Conçu par
            </span>
            <span className="text-[11px] font-bold text-[#1E293B]">
              Karim Zrouga
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
