"use client";

import { useEffect, useMemo, useState } from "react";
import { getScenario } from "@/lib/scenarios";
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

export function Workbench({ scenarioId }: { scenarioId: string }) {
  const scenario = getScenario(scenarioId);
  const { speed } = useSettings();

  const [draft, setDraft] = useState<Record<string, string>>(
    scenario?.defaults ?? {},
  );
  const [applied, setApplied] = useState<Record<string, string>>(
    scenario?.defaults ?? {},
  );

  const draftCheck = useMemo(
    () => (scenario ? scenario.validate(draft) : null),
    [scenario, draft],
  );
  const appliedCheck = useMemo(
    () => (scenario ? scenario.validate(applied) : null),
    [scenario, applied],
  );

  const frames = useMemo(() => {
    if (!scenario || !appliedCheck || !appliedCheck.ok) return [];
    return scenario.generate(appliedCheck.value);
  }, [scenario, appliedCheck]);

  const code = useMemo(() => {
    if (!scenario || !appliedCheck || !appliedCheck.ok) return null;
    return scenario.code(appliedCheck.value);
  }, [scenario, appliedCheck]);

  const [player, dispatch] = usePlayer(frames.length, speed);
  const frame = frames[player.index] ?? null;
  const lastFrame = frames[frames.length - 1] ?? null;

  // Mémorise la leçon consultée + la progression (max conservé)
  useEffect(() => {
    if (!scenario) return;
    recordVisit(scenario.id);
  }, [scenario]);

  useEffect(() => {
    if (!scenario || frames.length === 0) return;
    const pct = Math.round(((player.index + 1) / frames.length) * 100);
    setLessonProgress(scenario.id, pct);
  }, [scenario, frames.length, player.index]);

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

  if (!scenario) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-title text-2xl font-bold">Leçon introuvable</h1>
        <p className="mt-2 text-muted">
          Cette leçon n&apos;existe pas encore. Revenez à la liste des leçons.
        </p>
      </div>
    );
  }

  const errors = draftCheck && !draftCheck.ok ? draftCheck.errors : [];
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(applied);

  const apply = () => {
    if (!draftCheck || !draftCheck.ok) return;
    setApplied(draft);
    dispatch({ type: "reset" });
  };

  const useExample = () => {
    setDraft(scenario.defaults);
    setApplied(scenario.defaults);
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
          onChange={(key, value) =>
            setDraft((prev) => ({ ...prev, [key]: value }))
          }
          onApply={apply}
          onExample={useExample}
          className="min-w-0 lg:col-start-1 lg:row-start-3"
        />
      </div>

      <LessonCarousel activeId={scenario.id} />
    </div>
  );
}
