"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Speed } from "@/lib/simulation/types";

export interface Settings {
  /** vitesse de lecture choisie dans les paramètres */
  speed: Speed;
  /** animations pédagogiques activées */
  animations: boolean;
}

export const DEFAULT_SETTINGS: Settings = { speed: "normale", animations: true };

const STORAGE_KEY = "algolab.settings.v1";

interface SettingsContextValue extends Settings {
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function readSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      speed: parsed.speed ?? DEFAULT_SETTINGS.speed,
      animations: parsed.animations ?? DEFAULT_SETTINGS.animations,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    // lecture asynchrone du stockage : évite tout setState synchrone
    const id = window.setTimeout(() => setSettings(readSettings()), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = settings.animations ? "on" : "off";
  }, [settings.animations]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // stockage indisponible : on garde les valeurs en mémoire
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ ...settings, update }),
    [settings, update],
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) return { ...DEFAULT_SETTINGS, update: () => undefined };
  return ctx;
}
