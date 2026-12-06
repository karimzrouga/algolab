"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/scenarios/types";
import {
  categoryProgress,
  lessonById,
  lessonsOfCategory,
} from "@/lib/scenarios/catalog";
import { useProgress } from "@/lib/simulation/progress";
import {
  AlgoMark,
  IconArray,
  IconBook,
  IconCondition,
  IconDivide,
  IconFunction,
  IconGraph,
  IconHome,
  IconList,
  IconLoop,
  IconMatrix,
  IconProcedure,
  IconRecursion,
  IconRecord,
  IconReference,
  IconSearch,
  IconSettings,
  IconSort,
  IconStack,
  IconText,
  IconTree,
  IconVariable,
  IconPointer,
} from "./icons";

const CATEGORY_ICONS: Record<CategoryId, typeof IconHome> = {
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
};

export interface NavItem {
  href: string;
  label: string;
  icon: typeof IconHome;
  category?: CategoryId;
}

const TOP_ITEMS: NavItem[] = [
  { href: "/", label: "Accueil", icon: IconHome },
  { href: "/lecons", label: "Toutes les leçons", icon: IconBook },
];

const BOTTOM_ITEMS: NavItem[] = [
  { href: "/reference", label: "Référence", icon: IconReference },
  { href: "/parametres", label: "Paramètres", icon: IconSettings },
];

/** Liste complète (pour compatibilité) : entrées + catégories. */
export const NAV_ITEMS: NavItem[] = [
  ...TOP_ITEMS,
  ...CATEGORIES.map((c) => ({
    href: c.href,
    label: c.label,
    icon: CATEGORY_ICONS[c.id],
    category: c.id,
  })),
  ...BOTTOM_ITEMS,
];

/** Catégorie de la leçon actuelle (null sur les autres pages). */
export function categoryFromPath(pathname: string): CategoryId | null {
  const match = /^\/lecons\/([^/?#]+)/.exec(pathname);
  if (!match) return null;
  return lessonById(match[1])?.category ?? null;
}

function simpleActive(item: NavItem, pathname: string) {
  if (item.href === "/") return pathname === "/";
  if (item.href === "/lecons") return pathname === "/lecons";
  if (item.href === "/reference") return pathname.startsWith("/reference");
  if (item.href === "/parametres") return pathname.startsWith("/parametres");
  return pathname === item.href;
}

function TopLink({
  item,
  pathname,
  onNavigate,
  collapsed = false,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const active = simpleActive(item, pathname);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={[
        "group relative flex items-center rounded-xl text-sm font-semibold transition-colors",
        collapsed ? "justify-center px-0 py-2.5" : "gap-2.5 px-3 py-2.5",
        active
          ? "bg-accent-soft text-accent-ink"
          : "text-navy-soft hover:bg-accent-soft/60 hover:text-accent-ink",
      ].join(" ")}
    >
      <span
        aria-hidden
        className={[
          "absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-opacity",
          active ? "opacity-100" : "opacity-0",
        ].join(" ")}
      />
      <Icon className="shrink-0 opacity-80" />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span>{item.label}</span>
      )}
    </Link>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      width="10"
      height="10"
      aria-hidden
      className={[
        "shrink-0 transition-transform duration-200",
        open ? "rotate-90" : "rotate-0",
      ].join(" ")}
    >
      <path
        d="M4 2l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SidebarNav({
  onNavigate,
  withBrand = false,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  withBrand?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const current = categoryFromPath(pathname);
  const progress = useProgress();
  /** état explicite du pliage par catégorie (null = suit la leçon active) */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isOpen = (id: CategoryId) => toggled[id] ?? current === id;
  const toggleCat = (id: CategoryId) =>
    setToggled((t) => ({ ...t, [id]: !(t[id] ?? current === id) }));

  return (
    <nav
      aria-label="Navigation principale"
      className={[
        "flex flex-col gap-1 py-4",
        collapsed ? "px-2" : "px-3",
      ].join(" ")}
    >
      {withBrand && (
        <Link
          href="/"
          onClick={onNavigate}
          className={[
            "mb-4 flex items-center px-2",
            collapsed ? "justify-center" : "gap-2",
          ].join(" ")}
        >
          <AlgoMark />
          {!collapsed && (
            <span className="font-title text-xl font-bold tracking-tight">
              AlgoLab
            </span>
          )}
        </Link>
      )}

      {TOP_ITEMS.map((item) => (
        <TopLink
          key={item.href}
          item={item}
          pathname={pathname}
          onNavigate={onNavigate}
          collapsed={collapsed}
        />
      ))}

      {CATEGORIES.map((cat) => {
        const Icon = CATEGORY_ICONS[cat.id];
        const list = lessonsOfCategory(cat.id);
        const { done, total } = categoryProgress(
          cat.id,
          progress.completed,
        );
        const catActive = current === cat.id;
        const open = isOpen(cat.id);
        return (
          <section key={cat.id} className="mt-2">
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  setToggled((t) => ({ ...t, [cat.id]: true }));
                  onToggleCollapse?.();
                } else {
                  toggleCat(cat.id);
                }
              }}
              aria-expanded={collapsed ? false : open}
              aria-controls={collapsed ? undefined : `cat-lessons-${cat.id}`}
              title={collapsed ? `${cat.label} — ${done}/${total}` : undefined}
              className={[
                "group relative flex w-full items-center rounded-xl text-left text-sm font-semibold transition-colors",
                collapsed ? "justify-center px-0 py-2" : "gap-2.5 px-3 py-2",
                catActive
                  ? "bg-accent-soft text-accent-ink"
                  : "text-navy-soft hover:bg-accent-soft/60 hover:text-accent-ink",
              ].join(" ")}
            >
              <span
                aria-hidden
                className={[
                  "absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-opacity",
                  catActive ? "opacity-100" : "opacity-0",
                ].join(" ")}
              />
              {!collapsed && <Chevron open={open} />}
              <Icon className="shrink-0 opacity-80" />
              {collapsed ? (
                <span className="sr-only">{cat.label}</span>
              ) : (
                <>
                  <span className="flex-1">{cat.label}</span>
                  <span
                    className={[
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      done >= total
                        ? "border border-[#bfe7d2] bg-ok-soft text-ok-ink"
                        : "border border-line bg-white/70 text-muted",
                    ].join(" ")}
                  >
                    {done}/{total}
                  </span>
                </>
              )}
            </button>

            {open && !collapsed && (
              <ul
                id={`cat-lessons-${cat.id}`}
                role="list"
                aria-label={`Leçons — ${cat.label}`}
                className="ml-[22px] mt-1 flex flex-col gap-0.5 border-l border-line pl-2"
              >
              {list.map((lesson) => {
                const active = pathname === `/lecons/${lesson.id}`;
                const pct = progress.completed[lesson.id] ?? 0;
                const state =
                  pct >= 100
                    ? "Terminée"
                    : pct > 0
                      ? `en cours, ${pct} %`
                      : "non commencée";
                return (
                  <li key={lesson.id}>
                    <Link
                      href={`/lecons/${lesson.id}`}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={[
                        "flex items-center gap-2 rounded-lg py-1.5 pl-2.5 pr-2 text-[13px] leading-tight transition-colors",
                        active
                          ? "bg-accent-soft font-bold text-accent-ink"
                          : "text-muted hover:bg-accent-soft/50 hover:text-navy",
                      ].join(" ")}
                    >
                      <span
                        aria-hidden
                        className={[
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          pct >= 100
                            ? "bg-ok"
                            : pct > 0
                              ? "bg-accent"
                              : "bg-line",
                        ].join(" ")}
                      />
                      <span className="flex-1">{lesson.title}</span>
                      <span className="sr-only"> — {state}</span>
                    </Link>
                  </li>
                );
              })}
              </ul>
            )}
          </section>
        );
      })}

      {BOTTOM_ITEMS.map((item) => (
        <TopLink
          key={item.href}
          item={item}
          pathname={pathname}
          onNavigate={onNavigate}
          collapsed={collapsed}
        />
      ))}

      {onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Déployer le menu latéral" : "Réduire le menu latéral"}
          title={collapsed ? "Déployer le menu" : "Réduire le menu"}
          className={[
            "mt-4 flex items-center rounded-xl border border-line/70 bg-white/60 text-sm font-semibold text-muted transition-colors hover:bg-accent-soft/60 hover:text-accent-ink",
            collapsed ? "justify-center px-0 py-2.5" : "gap-2.5 px-3 py-2.5",
          ].join(" ")}
        >
          <svg
            viewBox="0 0 12 12"
            width="10"
            height="10"
            aria-hidden
            className={[
              "shrink-0 transition-transform duration-200",
              collapsed ? "rotate-0" : "rotate-180",
            ].join(" ")}
          >
            <path
              d="M4 2l4 4-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {collapsed ? (
            <span className="sr-only">Déployer le menu</span>
          ) : (
            <span>Réduire le menu</span>
          )}
        </button>
      )}
    </nav>
  );
}
