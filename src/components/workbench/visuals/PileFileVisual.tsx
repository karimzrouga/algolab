"use client";

import { motion } from "motion/react";
import type { QueueFrame, StackCell, StackFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

/** État visuel d'une case de pile / file. */
function cellBox(
  filled: boolean,
  active: boolean,
  freed: boolean,
): string {
  const base =
    "flex h-12 w-14 items-center justify-center rounded-lg border-2 font-mono text-base font-semibold transition-colors sm:text-lg";
  if (active)
    return `${base} border-accent-ink bg-accent text-navy shadow-[0_0_0_4px_rgba(255,107,26,0.22)]`;
  if (freed)
    return `${base} border-line bg-[#efece2] text-muted/70 line-through`;
  if (filled) return `${base} border-line bg-white text-navy`;
  return `${base} border-dashed border-line bg-white/50 text-muted/50`;
}

function cellLabel(cell: StackCell): string {
  return cell === null ? "∅" : String(cell);
}

/** Pile : colonne verticale, index 0 en bas, sommet en haut. */
function StackView({ frame }: { frame: StackFrame }) {
  const anim = useAnim();
  const cap = frame.cells.length;
  const order: number[] = [];
  for (let i = cap - 1; i >= 0; i--) order.push(i);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip chip-accent font-mono">
          sommet = {frame.top}{" "}
          {frame.top >= 0 ? `(${cellLabel(frame.cells[frame.top])})` : "(pile vide)"}
        </span>
        <span className="chip font-mono">taille = {frame.top + 1}</span>
        {frame.status === "done" && (
          <span className="chip font-semibold text-ok-ink">✓ terminé</span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        {order.map((i) => {
          const cell = frame.cells[i];
          const filled = i <= frame.top && cell !== null;
          const active = frame.change?.index === i || frame.active === i;
          return (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 text-right font-mono text-[10px] text-muted">
                {i}
              </span>
              <motion.div
                layout={anim}
                className={cellBox(filled && cell !== null, active, false)}
                aria-label={`case ${i} : ${cellLabel(cell)}`}
              >
                {cellLabel(cell)}
              </motion.div>
              {frame.top === i && (
                <span
                  className="chip chip-accent font-mono text-[11px]"
                  aria-label="Sommet de la pile"
                >
                  sommet →
                </span>
              )}
              {frame.change?.index === i && (
                <motion.span
                  key={`${frame.change.op}:${cellLabel(cell)}`}
                  initial={anim ? { opacity: 0, x: -6 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3 }}
                  className="chip border-[#ffd2ae] bg-accent-soft font-semibold text-accent-ink"
                >
                  {frame.change.op === "empiler" ? "↑" : "↓"} {frame.change.op}{" "}
                  {frame.change.value}
                </motion.span>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-center text-[11px] text-muted">
        Pile (LIFO) : on empile et on dépile toujours par le sommet, le bas
        (index 0) ne bouge jamais.
      </p>
    </div>
  );
}

/** File : ligne horizontale, lecture à gauche (tête), écriture à droite (queue). */
function QueueView({ frame }: { frame: QueueFrame }) {
  const anim = useAnim();
  const empty = frame.tail < 0;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip chip-accent font-mono">tête = {frame.head}</span>
        <span className="chip font-mono">queue = {frame.tail}</span>
        <span className="chip font-mono">
          taille = {Math.max(0, frame.tail - frame.head + 1)}
        </span>
        {frame.status === "done" && (
          <span className="chip font-semibold text-ok-ink">✓ terminé</span>
        )}
      </div>

      {empty ? (
        <span className="chip border-dashed text-muted">∅ (file vide)</span>
      ) : (
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 px-1">
          {frame.cells.map((cell, i) => {
            const filled = i <= frame.tail && cell !== null;
            const freed = i < frame.head;
            const active = frame.change?.index === i || frame.active === i;
            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <span
                  className={[
                    "font-mono text-[10px] font-bold",
                    frame.tail === i ? "text-accent-ink" : "text-transparent",
                  ].join(" ")}
                  aria-hidden={frame.tail !== i}
                >
                  ← queue
                </span>
                <motion.div
                  layout={anim}
                  className={cellBox(filled && cell !== null, active, freed)}
                  aria-label={`case ${i} : ${cellLabel(cell)}${freed ? " (libérée)" : ""}`}
                >
                  {cellLabel(cell)}
                </motion.div>
                <span
                  className={[
                    "font-mono text-[10px] font-bold",
                    frame.head === i ? "text-accent-ink" : "text-transparent",
                  ].join(" ")}
                  aria-hidden={frame.head !== i}
                >
                  tête →
                </span>
                {frame.change?.index === i && (
                  <motion.span
                    key={`${frame.change.op}:${cellLabel(cell)}`}
                    initial={anim ? { opacity: 0, y: 4 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="chip border-[#ffd2ae] bg-accent-soft font-semibold text-accent-ink"
                  >
                    {frame.change.op === "enfiler" ? "→" : "←"} {frame.change.op}{" "}
                    {frame.change.value}
                  </motion.span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-[11px] text-muted">
        File (FIFO) : on enfile à droite (queue) et on défile à gauche (tête) ;
        les cases grises sont déjà libérées.
      </p>
    </div>
  );
}

/** Pile ou file : colonne LIFO ou ligne FIFO selon le type d'image. */
export function PileFileVisual({ frame }: { frame: StackFrame | QueueFrame }) {
  const sr =
    frame.kind === "stack"
      ? `Pile de ${frame.top + 1} valeurs, sommet en ${frame.top}.`
      : `File de ${Math.max(0, frame.tail - frame.head + 1)} valeurs, tête ${frame.head}, queue ${frame.tail}.`;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <span className="sr-only">{sr}</span>
      {frame.kind === "stack" ? <StackView frame={frame} /> : <QueueView frame={frame} />}
    </div>
  );
}
