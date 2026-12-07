"use client";

import { motion } from "motion/react";
import { varValueText, type VariablesFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

export function VariablesVisual({ frame }: { frame: VariablesFrame }) {
  const anim = useAnim();

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex flex-wrap items-stretch justify-center gap-4">
        {frame.vars.map((v) => {
          const change = frame.change?.name === v.name ? frame.change : null;
          return (
            <motion.div
              key={v.name}
              layout={anim}
              className="card relative w-44 p-4 text-center"
            >
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-line bg-paper px-2 py-0.5 font-mono text-xs font-bold text-navy">
                {v.name}
              </div>
              <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                type : {v.type}
              </div>
              <div className="mt-2 flex h-12 items-center justify-center">
                {v.initialized ? (
                  <motion.span
                    key={varValueText(v)}
                    initial={anim ? { opacity: 0, y: -10 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28 }}
                    className="font-title text-4xl font-bold text-navy"
                  >
                    {varValueText(v)}
                  </motion.span>
                ) : (
                  <span className="font-title text-4xl font-bold text-muted/70">
                    ∅
                  </span>
                )}
              </div>
              <span
                className={[
                  "mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                  v.initialized
                    ? "bg-ok-soft text-ok-ink"
                    : "bg-danger-soft text-danger-ink",
                ].join(" ")}
              >
                {v.initialized ? "initialisée" : "non initialisée"}
              </span>

              {change && (
                <motion.div
                  key={`${change.from}->${change.to}`}
                  initial={anim ? { opacity: 0, y: 8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-3 rounded-lg border border-[#ffd2ae] bg-accent-soft px-2 py-1.5 text-xs font-bold text-accent-ink"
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
            </motion.div>
          );
        })}
      </div>

      {frame.expr && frame.expr.tokens.length > 0 && (
        <div className="w-full max-w-xl rounded-xl border border-line bg-white/70 p-4">
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Expression
            </span>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {frame.expr.tokens.map((t, idx) => (
                <motion.span
                  key={`${t.text}-${idx}`}
                  layout={anim}
                  className={[
                    "rounded-md px-2.5 py-1 font-mono text-lg font-bold",
                    t.role === "operator"
                      ? "text-muted"
                      : t.state === "active"
                        ? "bg-accent text-navy"
                        : t.state === "done"
                          ? "bg-ok-soft text-ok-ink"
                          : "bg-white text-navy border border-line",
                  ].join(" ")}
                >
                  {t.text}
                  {t.value !== undefined && (
                    <span className="ml-1.5 text-xs font-semibold text-muted">
                      = {t.value}
                    </span>
                  )}
                </motion.span>
              ))}
            </div>
            {frame.expr.sub && (
              <p className="mt-3 font-mono text-sm font-semibold text-accent-ink">
                {frame.expr.sub}
              </p>
            )}
            {frame.expr.note && (
              <p className="mt-1 text-xs text-muted">{frame.expr.note}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
