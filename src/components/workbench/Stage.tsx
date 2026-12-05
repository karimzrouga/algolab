"use client";

import { COUNTER_LABELS } from "@/lib/simulation/types";
import type { Frame } from "@/lib/simulation/types";
import type { AnyScenario } from "@/lib/scenarios";
import { IconAlert } from "@/components/layout/icons";
import { VariablesVisual } from "./visuals/VariablesVisual";
import { CellsVisual } from "./visuals/CellsVisual";
import { MatrixVisual } from "./visuals/MatrixVisual";
import { RecordVisual } from "./visuals/RecordVisual";
import { StringVisual } from "./visuals/StringVisual";
import { ListVisual } from "./visuals/ListVisual";
import { PileFileVisual } from "./visuals/PileFileVisual";
import { TreeVisual } from "./visuals/TreeVisual";
import { GraphVisual } from "./visuals/GraphVisual";

export function Stage({
  scenario,
  frame,
  index,
  total,
  className = "",
}: {
  scenario: AnyScenario;
  frame: Frame | null;
  index: number;
  total: number;
  className?: string;
}) {
  return (
    <section
      aria-label="Zone de simulation"
      className={["card relative overflow-hidden", className].join(" ")}
    >
      <div
        aria-hidden
        className="pattern-dots pointer-events-none absolute inset-x-0 top-0 h-20 opacity-35"
      />
      <div
        aria-hidden
        className="pattern-grid pointer-events-none absolute inset-y-0 right-0 w-40 opacity-30"
      />

      <div className="relative flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-5">
        <span className="chip chip-accent">Leçon {scenario.lesson}</span>
        <h2 className="font-title text-lg font-bold leading-tight md:text-xl">
          {scenario.title}
        </h2>
        <span className="chip ml-auto tabular-nums">
          {total > 0 ? `Étape ${index + 1} / ${total}` : "Aucune étape"}
        </span>
      </div>

      <div className="relative flex min-h-[300px] flex-col items-center justify-center px-4 py-6 [@media(max-height:560px)]:min-h-[220px] md:px-6">
        {!frame ? (
          <div className="flex max-w-md flex-col items-center gap-3 text-center">
            <IconAlert width={30} height={30} className="text-accent-ink" />
            <p className="font-title text-lg font-bold">
              Aucune simulation à afficher
            </p>
            <p className="text-sm text-muted">
              Vérifiez les données saisies dans le formulaire « Données de la
              simulation » : elles doivent être valides pour générer les étapes.
            </p>
          </div>
        ) : frame.kind === "variables" ? (
          <VariablesVisual frame={frame} />
        ) : frame.kind === "cells" ? (
          <CellsVisual frame={frame} />
        ) : frame.kind === "matrix" ? (
          <MatrixVisual frame={frame} />
        ) : frame.kind === "record" ? (
          <RecordVisual frame={frame} />
        ) : frame.kind === "linked" ? (
          <ListVisual frame={frame} />
        ) : frame.kind === "stack" || frame.kind === "queue" ? (
          <PileFileVisual frame={frame} />
        ) : frame.kind === "tree" ? (
          <TreeVisual frame={frame} />
        ) : frame.kind === "graph" ? (
          <GraphVisual frame={frame} />
        ) : (
          <StringVisual frame={frame} />
        )}
      </div>

      {frame && frame.kind !== "variables" && frame.kind !== "string" && (
        <div className="relative flex flex-wrap items-center justify-center gap-2 border-t border-line px-4 py-3">
          {frame.aux.map((a) => (
            <span key={a.name} className="chip">
              <span className="font-mono">{a.name}</span>
              <span className="text-muted">=</span>
              <strong className="font-mono text-navy">{a.value}</strong>
            </span>
          ))}
          {frame.aux.length === 0 && (
            <span className="text-[11px] text-muted">
              Variables de travail affichées ici au fil des étapes
            </span>
          )}
        </div>
      )}

      {frame && (
        <div className="relative flex flex-wrap items-center justify-center gap-2 border-t border-line bg-ivory/60 px-4 py-3">
          {scenario.counters.map((key) => (
            <span key={key} className="chip" title={COUNTER_LABELS[key]}>
              {COUNTER_LABELS[key]}
              <strong className="ml-1 font-bold tabular-nums text-accent-ink">
                {frame.counters[key]}
              </strong>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
