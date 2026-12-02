"use client";

import { motion } from "motion/react";
import type { StringFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";
import { boxClass } from "./styles";

export function StringVisual({ frame }: { frame: StringFrame }) {
  const anim = useAnim();

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex flex-wrap items-end justify-center gap-1.5">
        {frame.chars.map((c, i) => {
          const isActive = frame.index === i;
          const isVisited = frame.visited.includes(i);
          const cls = boxClass(
            isActive ? "active" : isVisited ? "visited" : "default",
          )
            .replace("h-12 w-14", "h-14 w-14")
            .replace("text-base sm:text-lg", "text-xl sm:text-2xl");
          return (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <motion.div layout={anim} className={cls} title={`Indice ${i}`}>
                {c === " " ? "␣" : c}
              </motion.div>
              <span className="text-[11px] font-semibold text-muted">{i}</span>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] font-semibold text-muted">
        Longueur : {frame.chars.length} caractère(s) — indices de 0 à{" "}
        {Math.max(0, frame.chars.length - 1)}
      </p>

      {frame.aux.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {frame.aux.map((a) => (
            <span key={a.name} className="chip">
              <span className="font-mono">{a.name}</span>
              <span className="text-muted">=</span>
              <strong className="font-mono text-navy">{a.value}</strong>
            </span>
          ))}
        </div>
      )}

      {frame.results.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {frame.results.map((res) => (
            <span key={res.label} className="chip chip-ok">
              {res.label} = <strong className="font-mono">« {res.value} »</strong>
            </span>
          ))}
        </div>
      )}

      <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-muted">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-3 rounded border border-accent-ink bg-accent"
          />
          caractère en cours
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-3 rounded border border-[#c7d8f2] bg-info-soft"
          />
          déjà parcouru
        </li>
      </ul>

      {frame.status === "done" && (
        <p className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-3 py-1.5 text-sm font-bold text-ok-ink">
          ✓ Opération terminée sur « {frame.chars.join("")} »
        </p>
      )}
    </div>
  );
}
