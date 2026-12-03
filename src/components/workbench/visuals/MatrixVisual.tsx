"use client";

import { motion } from "motion/react";
import type { MatrixFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";
import { Legend, boxClass } from "./styles";

export function MatrixVisual({ frame }: { frame: MatrixFrame }) {
  const anim = useAnim();

  const pairHas = (
    pair: MatrixFrame["compared"],
    i: number,
    j: number,
  ): boolean =>
    !!pair &&
    ((pair[0][0] === i && pair[0][1] === j) ||
      (pair[1][0] === i && pair[1][1] === j));

  const state = (i: number, j: number) => {
    if (frame.active && frame.active[0] === i && frame.active[1] === j)
      return "active" as const;
    if (pairHas(frame.swapped, i, j)) return "swapped" as const;
    if (pairHas(frame.compared, i, j)) return "compared" as const;
    if (frame.visited.includes(`${i},${j}`)) return "visited" as const;
    if (frame.sorted?.includes(`${i},${j}`)) return "sorted" as const;
    return "default" as const;
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="scroll-area inline-flex max-w-full flex-col gap-1.5 overflow-x-auto">
        <div className="flex gap-1.5 pl-7">
          {Array.from({ length: frame.cols }, (_, j) => (
            <span
              key={j}
              className="w-14 text-center text-xs font-bold text-muted"
            >
              {j}
            </span>
          ))}
        </div>

        {frame.values.map((row, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="w-5 text-center text-xs font-bold text-muted">
              {i}
            </span>
            {row.map((v, j) => (
              <motion.div
                key={j}
                layout={anim}
                className={boxClass(state(i, j))}
                title={`M[${i}][${j}] = ${v}`}
              >
                {v}
              </motion.div>
            ))}
          </div>
        ))}
      </div>

      <p className="text-[11px] font-semibold text-muted">
        Indices : ligne (i) à gauche, colonne (j) en haut — cellule repérée par
        (i, j)
      </p>
      <Legend />

      {frame.status === "done" && (
        <p className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-3 py-1.5 text-sm font-bold text-ok-ink">
          {frame.visited.length > 0
            ? `✓ Terminé : ${frame.visited.length} cellule(s) visitée(s)`
            : "✓ Terminé"}
        </p>
      )}
      {frame.status === "found" && (
        <p className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-3 py-1.5 text-sm font-bold text-ok-ink">
          ✓ Valeur trouvée
        </p>
      )}
      {frame.status === "notfound" && (
        <p className="rounded-lg border border-[#f3c9c9] bg-danger-soft px-3 py-1.5 text-sm font-bold text-danger-ink">
          ✕ Valeur introuvable
        </p>
      )}
    </div>
  );
}
