"use client";

import { motion } from "motion/react";
import type { RecordFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

/** Affiche une ou plusieurs instances d'un enregistrement, champ par champ. */
export function RecordVisual({ frame }: { frame: RecordFrame }) {
  const anim = useAnim();

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <span className="chip chip-accent font-mono">
        type {frame.typeName}
      </span>

      <div className="flex flex-wrap items-stretch justify-center gap-4">
        {frame.instances.map((inst, idx) => {
          const isActiveInstance = frame.activeInstance === idx;
          return (
            <motion.div
              key={inst.name}
              layout={anim}
              className={[
                "card relative w-56 p-4 text-left transition-colors",
                isActiveInstance ? "border-accent" : "",
              ].join(" ")}
            >
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-line bg-paper px-2 py-0.5 font-mono text-xs font-bold text-navy">
                {inst.name}
              </div>
              <div className="mt-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">
                {frame.typeName}
              </div>

              <ul className="mt-3 space-y-2">
                {inst.fields.map((f) => {
                  const isActiveField =
                    isActiveInstance && frame.activeField === f.name;
                  const change =
                    frame.change &&
                    frame.change.instance === idx &&
                    frame.change.field === f.name
                      ? frame.change
                      : null;
                  return (
                    <li
                      key={f.name}
                      className={[
                        "rounded-lg border px-2.5 py-2 transition-colors",
                        isActiveField
                          ? "border-accent bg-accent-soft"
                          : "border-line bg-white/70",
                      ].join(" ")}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-navy">
                          {f.name}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                          {f.type}
                        </span>
                      </div>
                      <div className="mt-1 font-title text-lg font-bold leading-snug break-words text-navy">
                        {f.initialized ? (
                          typeof f.value === "string" ? (
                            <span>« {f.value} »</span>
                          ) : (
                            <span>{f.value}</span>
                          )
                        ) : (
                          <span className="text-muted/70">∅</span>
                        )}
                      </div>

                      {change && (
                        <motion.div
                          key={`${change.from}->${change.to}`}
                          initial={anim ? { opacity: 0, y: 8 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="mt-2 rounded-lg border border-[#ffd2ae] bg-accent-soft px-2 py-1.5 text-xs font-bold text-accent-ink"
                          aria-label={`Nouvelle valeur : ${change.from} devient ${change.to}`}
                        >
                          <span className="line-through decoration-danger/70">
                            {change.from}
                          </span>
                          <span className="mx-1.5" aria-hidden>
                            →
                          </span>
                          {change.to}
                        </motion.div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
