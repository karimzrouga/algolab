"use client";

import { useSyncExternalStore } from "react";

export interface ProgressState {
  /** identifiant de leçon -> pourcentage complété (0..100) */
  completed: Record<string, number>;
  /** dernière leçon consultée */
  lastLesson: string | null;
}

export const EMPTY_PROGRESS: ProgressState = { completed: {}, lastLesson: null };

const STORAGE_KEY = "algolab.progress.v1";

function read(): ProgressState {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      completed: parsed.completed ?? {},
      lastLesson: parsed.lastLesson ?? null,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

let snapshot: ProgressState = EMPTY_PROGRESS;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  snapshot = read();
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // stockage indisponible (mode privé) : on ignore, l'app reste utilisable
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeProgress(cb: () => void): () => void {
  hydrate();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getProgress(): ProgressState {
  hydrate();
  return snapshot;
}

export function recordVisit(lessonId: string) {
  hydrate();
  if (snapshot.lastLesson === lessonId) return;
  snapshot = { ...snapshot, lastLesson: lessonId };
  persist();
  emit();
}

/** Met à jour le pourcentage d'avancement d'une leçon (le maximum est conservé). */
export function setLessonProgress(lessonId: string, percent: number) {
  hydrate();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const current = snapshot.completed[lessonId] ?? 0;
  if (clamped <= current) return;
  snapshot = {
    ...snapshot,
    completed: { ...snapshot.completed, [lessonId]: clamped },
    lastLesson: lessonId,
  };
  persist();
  emit();
}

export function resetProgress() {
  hydrate();
  snapshot = EMPTY_PROGRESS;
  persist();
  emit();
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    subscribeProgress,
    getProgress,
    () => EMPTY_PROGRESS,
  );
}

export function isCompleted(progress: ProgressState, lessonId: string): boolean {
  return (progress.completed[lessonId] ?? 0) >= 100;
}
