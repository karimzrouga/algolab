"use client";

import { useReducedMotion } from "motion/react";
import { useSettings } from "@/lib/settings";

/**
 * Vrai si les animations pédagogiques sont autorisées
 * (réglage utilisateur ET préférence système de réduction des mouvements).
 */
export function useAnim(): boolean {
  const { animations } = useSettings();
  const reduced = useReducedMotion();
  return animations && reduced !== true;
}
