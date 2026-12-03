"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Header } from "./Header";
import { SidebarNav } from "./Sidebar";
import { IconClose } from "./icons";

const SIDEBAR_KEY = "algolab.sidebar.collapsed.v1";

/** Store externe : la sidebar est réduite par défaut, choix mémorisé. */
let sidebarCollapsed = true;
let sidebarHydrated = false;
const sidebarListeners = new Set<() => void>();

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_KEY);
    return raw === null ? true : raw !== "0";
  } catch {
    return true;
  }
}

function hydrateSidebar() {
  if (sidebarHydrated || typeof window === "undefined") return;
  sidebarHydrated = true;
  sidebarCollapsed = readSidebarCollapsed();
}

function subscribeSidebar(cb: () => void): () => void {
  hydrateSidebar();
  sidebarListeners.add(cb);
  return () => sidebarListeners.delete(cb);
}

function getSidebarCollapsed(): boolean {
  hydrateSidebar();
  return sidebarCollapsed;
}

function toggleSidebarCollapsed() {
  hydrateSidebar();
  sidebarCollapsed = !sidebarCollapsed;
  try {
    window.localStorage.setItem(SIDEBAR_KEY, sidebarCollapsed ? "1" : "0");
  } catch {
    // stockage indisponible (mode privé) : on ignore
  }
  sidebarListeners.forEach((l) => l());
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarCollapsed,
    () => true,
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-screen bg-ivory">
      <aside
        className={[
          "sticky top-0 hidden h-screen shrink-0 overflow-y-auto border-r border-line bg-paper/70 transition-all duration-200 md:block",
          collapsed ? "w-16" : "w-60",
        ].join(" ")}
      >
        <SidebarNav
          collapsed={collapsed}
          onToggleCollapse={toggleSidebarCollapsed}
        />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-navy/35"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Menu de navigation"
            className="absolute inset-y-0 left-0 flex w-64 flex-col bg-paper shadow-pop"
          >
            <div className="flex justify-end p-2">
              <button
                type="button"
                aria-label="Fermer le menu"
                className="btn btn-ghost !px-2.5"
                onClick={() => setOpen(false)}
              >
                <IconClose />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarNav withBrand onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenu={() => setOpen(true)} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
