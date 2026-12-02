"use client";

import { useEffect, useMemo, useState } from "react";
import { useAnim } from "@/lib/useAnim";

const START = [5, 2, 8, 1, 9, 3, 6];

interface DemoStep {
  values: number[];
  compared: [number, number] | null;
}

function buildSteps(start: number[]): DemoStep[] {
  const t = [...start];
  const steps: DemoStep[] = [{ values: [...t], compared: null }];
  const n = t.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      steps.push({ values: [...t], compared: [j, j + 1] });
      if (t[j] > t[j + 1]) {
        [t[j], t[j + 1]] = [t[j + 1], t[j]];
        steps.push({ values: [...t], compared: [j, j + 1] });
      }
    }
  }
  steps.push({ values: [...t], compared: null });
  return steps;
}

/** Petite démonstration discrète : un tableau qui se trie (tri à bulles). */
export function SortDemo() {
  const anim = useAnim();
  const steps = useMemo(() => buildSteps(START), []);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!anim) return;
    const id = window.setInterval(() => {
      setI((prev) => (prev + 1) % steps.length);
    }, 750);
    return () => window.clearInterval(id);
  }, [anim, steps.length]);

  // animations désactivées → on affiche directement le résultat trié
  const step = anim ? steps[i] : steps[steps.length - 1];
  const shownIndex = anim ? i : steps.length - 1;
  const max = Math.max(...step.values);

  return (
    <div
      className="card pattern-circuit p-4 sm:p-5"
      aria-label="Démonstration : un tableau de valeurs se trie avec le tri à bulles"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="chip chip-accent">Démo · tri à bulles</span>
        <span className="text-[11px] font-semibold text-muted">
          {shownIndex === steps.length - 1
            ? "Tableau trié ✓"
            : "Comparaison des voisins…"}
        </span>
      </div>
      <div className="flex h-40 items-end gap-2 sm:gap-3">
        {step.values.map((v, idx) => {
          const isCompared = step.compared?.includes(idx) ?? false;
          const isSorted =
            shownIndex === steps.length - 1 ||
            step.values.every((x, k) => k === 0 || step.values[k - 1] <= x);
          return (
            <div
              key={idx}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-[11px] font-bold text-navy">{v}</span>
              <div
                className="w-full max-w-9 rounded-t-md border border-black/5 transition-all duration-500"
                style={{
                  height: `${Math.max(8, (v / max) * 72)}%`,
                  background: isCompared
                    ? "#FF6B1A"
                    : isSorted
                      ? "#5BC08A"
                      : "#AFC3E0",
                }}
              />
              <span className="text-[10px] font-semibold text-muted">{idx}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">
        Les barres orange sont en comparaison, les barres vertes sont déjà en
        place.
      </p>
    </div>
  );
}
