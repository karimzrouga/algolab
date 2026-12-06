"use client";

import { useEffect, useMemo, useState } from "react";
import type { AnyScenario } from "@/lib/scenarios";
import { loadScenario } from "@/lib/scenarios/loaders";
import type { InitialSimulation } from "@/lib/scenarios/types";
import {
  recordVisit,
  setLessonProgress,
} from "@/lib/simulation/progress";
import { usePlayer } from "@/lib/simulation/player";
import { useSettings } from "@/lib/settings";
import { Controls } from "./Controls";
import { DataEditor } from "./DataEditor";
import { InfoPanel } from "./InfoPanel";
import { LessonCarousel } from "./LessonCarousel";
import { Stage } from "./Stage";

function FailureState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="font-title text-2xl font-bold">Simulation indisponible</h1>
      <p className="mt-2 text-muted">
        La simulation n&apos;a pas pu être téléchargée. Vérifiez votre
        connexion puis réessayez.
      </p>
      <button type="button" className="btn btn-primary mt-4" onClick={onRetry}>
        Réessayer
      </button>
    </div>
  );
}

/**
 * Charge la simulation en arrière-plan.
 *
 * Le contenu est déjà rendu par le serveur (`initial`) : aucun écran de
 * chargement. Le module n'est nécessaire que pour valider et régénérer les
 * images après édition des données.
 */
export function Workbench({
  scenarioId,
  initial,
}: {
  scenarioId: string;
  initial: InitialSimulation;
}) {
  const [mod, setMod] = useState<AnyScenario | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    loadScenario(scenarioId)
      .then((scenario) => {
        if (!alive) return;
        if (scenario) setMod(scenario);
        else setFailed(true);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [scenarioId, attempt]);

  if (failed) return <FailureState onRetry={() => setAttempt((a) => a + 1)} />;

  return (
    <WorkbenchBody
      key={scenarioId}
      scenarioId={scenarioId}
      initial={initial}
      mod={mod}
    />
  );
}

function WorkbenchBody({
  scenarioId,
  initial,
  mod,
}: {
  scenarioId: string;
  initial: InitialSimulation;
  mod: AnyScenario | null;
}) {
  const { speed } = useSettings();

  const [draft, setDraft] = useState<Record<string, string>>(
    initial.data.defaults,
  );
  const [applied, setApplied] = useState<Record<string, string>>(
    initial.data.defaults,
  );

  // Tant que le module n'est pas chargé, les fonctions de repli renvoient
  // l'état calculé par le serveur.
  const scenario: AnyScenario = useMemo<AnyScenario>(() => {
    if (mod) return mod;
    return {
      ...initial.data,
      validate: () => ({ ok: false, errors: [] }),
      generate: () => initial.frames,
      code: () => initial.code,
    };
  }, [mod, initial]);

  const draftCheck = useMemo(
    () => (mod ? mod.validate(draft) : null),
    [mod, draft],
  );
  const appliedCheck = useMemo(
    () => (mod ? mod.validate(applied) : null),
    [mod, applied],
  );

  const frames = useMemo(() => {
    if (!appliedCheck) return initial.frames;
    if (!appliedCheck.ok) return [];
    return scenario.generate(appliedCheck.value);
  }, [scenario, appliedCheck, initial.frames]);

  const code = useMemo(() => {
    if (!appliedCheck) return initial.code;
    if (!appliedCheck.ok) return null;
    return scenario.code(appliedCheck.value);
  }, [scenario, appliedCheck, initial.code]);

  const [player, dispatch] = usePlayer(frames.length, speed);
  const frame = frames[player.index] ?? null;
  const lastFrame = frames[frames.length - 1] ?? null;

  // Mémorise la leçon consultée + la progression (max conservé)
  useEffect(() => {
    recordVisit(scenarioId);
  }, [scenarioId]);

  useEffect(() => {
    if (frames.length === 0) return;
    const pct = Math.round(((player.index + 1) / frames.length) * 100);
    setLessonProgress(scenarioId, pct);
  }, [scenarioId, frames.length, player.index]);

  // Raccourcis clavier de la simulation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        dispatch({ type: player.status === "playing" ? "pause" : "play" });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        dispatch({ type: "next" });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        dispatch({ type: "prev" });
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        dispatch({ type: "reset" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, player.status]);

  const errors = draftCheck && !draftCheck.ok ? draftCheck.errors : [];
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied);

  const apply = () => {
    if (!draftCheck || !draftCheck.ok) return;
    setApplied(draft);
    dispatch({ type: "reset" });
  };

  const useExample = () => {
    setDraft(initial.data.defaults);
    setApplied(initial.data.defaults);
    dispatch({ type: "reset" });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-4 px-3 py-4 md:px-6 md:py-6">
      <div className="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]">
        <Stage
          scenario={scenario}
          frame={frame}
          index={player.index}
          total={player.total}
          className="min-w-0 lg:col-start-1 lg:row-start-1"
        />
        <Controls
          state={player}
          dispatch={dispatch}
          disabled={frames.length === 0}
          className="min-w-0 lg:col-start-1 lg:row-start-2"
        />
        <InfoPanel
          scenario={scenario}
          frame={frame}
          code={code}
          index={player.index}
          total={player.total}
          lastFrame={lastFrame}
          className="min-w-0 lg:col-start-2 lg:row-span-3 lg:row-start-1"
        />
        <DataEditor
          scenario={scenario}
          draft={draft}
          errors={errors}
          dirty={dirty}
          pending={!mod}
          onChange={(key, value) =>
            setDraft((prev) => ({ ...prev, [key]: value }))
          }
          onApply={apply}
          onExample={useExample}
          className="min-w-0 lg:col-start-1 lg:row-start-3"
        />
      </div>

      <LessonCarousel activeId={scenarioId} />
    </div>
  );
}
