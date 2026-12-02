"use client";

import { motion } from "motion/react";
import type { CellsFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";
import { Legend, boxClass, cellState } from "./styles";

const BAR_COLORS = {
  default: "#AFC3E0",
  active: "#FF6B1A",
  compared: "#FFB37A",
  swapped: "#F97316",
  visited: "#BBD0F0",
  sorted: "#5BC08A",
  discarded: "#E0DACB",
  found: "#2F9E63",
};

export function CellsVisual({ frame }: { frame: CellsFrame }) {
  const anim = useAnim();

  if (frame.display === "bars") {
    const max = Math.max(...frame.values, 1);
    return (
      <div className="flex w-full flex-col items-center gap-4">
        <div
          className="flex h-56 w-full max-w-2xl items-end gap-2 sm:gap-3"
          role="img"
          aria-label={`Barres représentant les valeurs : ${frame.values.join(", ")}`}
        >
          {frame.values.map((v, i) => {
            const state = cellState(i, frame);
            const fill =
              BAR_COLORS[
                state === "default" ? "default" : state
              ] ?? BAR_COLORS.default;
            return (
              <div
                key={i}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
              >
                <span className="text-xs font-bold text-navy">{v}</span>
                <motion.div
                  className="w-full max-w-11 rounded-t-md border border-black/5"
                  style={{ background: fill }}
                  initial={anim ? { height: 0 } : false}
                  animate={{ height: `${Math.max(6, (v / max) * 78)}%` }}
                  transition={{ duration: anim ? 0.32 : 0, ease: "easeOut" }}
                />
                <span className="text-[11px] font-semibold text-muted">{i}</span>
              </div>
            );
          })}
        </div>
        <Legend />
      </div>
    );
  }

  const bounds = frame.bounds;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {frame.target !== null && (
        <span className="chip chip-accent">
          Valeur recherchée : <strong>{frame.target}</strong>
        </span>
      )}

      <div className="flex flex-wrap items-end justify-center gap-2 sm:gap-2.5">
        {frame.values.map((v, i) => {
          const state = cellState(i, frame);
          const marker =
            bounds && bounds.left === i
              ? "G"
              : bounds && bounds.mid === i
                ? "M"
                : bounds && bounds.right === i
                  ? "D"
                  : null;
          return (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <motion.div
                layout={anim}
                className={boxClass(state)}
                title={`Indice ${i} : ${v}`}
              >
                {v}
              </motion.div>
              <span className="text-[11px] font-semibold text-muted">{i}</span>
              <span
                className={[
                  "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                  marker
                    ? "bg-navy text-white"
                    : "bg-transparent text-transparent",
                ].join(" ")}
                aria-hidden={!marker}
              >
                {marker ?? "·"}
              </span>
            </div>
          );
        })}
      </div>

      {bounds && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-muted">
          <span className="chip">
            G (gauche) = {bounds.left}
          </span>
          <span className="chip chip-accent">
            M (milieu) = {bounds.mid ?? "—"}
          </span>
          <span className="chip">D (droite) = {bounds.right}</span>
        </div>
      )}

      <Legend />

      {frame.status === "found" && frame.found !== null && (
        <p className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-3 py-1.5 text-sm font-bold text-ok-ink">
          ✓ Valeur trouvée à l&apos;indice {frame.found}
        </p>
      )}
      {frame.status === "notfound" && (
        <p className="rounded-lg border border-[#f3c9c9] bg-danger-soft px-3 py-1.5 text-sm font-bold text-danger-ink">
          ✕ Valeur introuvable dans le tableau (résultat : -1)
        </p>
      )}
      {frame.status === "done" && frame.sorted.length === frame.values.length && (
        <p className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-3 py-1.5 text-sm font-bold text-ok-ink">
          ✓ Tableau trié en ordre{" "}
          {frame.ascending === false ? "décroissant" : "croissant"} :{" "}
          {[...frame.values].join(", ")}
        </p>
      )}
    </div>
  );
}
