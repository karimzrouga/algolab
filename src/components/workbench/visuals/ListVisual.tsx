"use client";

import { Fragment } from "react";
import { motion } from "motion/react";
import type { LinkedFrame, LinkedNode } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

/** Ordre de parcours de la liste : suit les pointeurs « suivant » depuis la tête. */
function chainOrder(frame: LinkedFrame): number[] {
  const order: number[] = [];
  let cur: number | null = frame.head;
  let guard = 0;
  while (cur !== null && guard <= frame.nodes.length) {
    order.push(cur);
    cur = frame.nodes[cur]?.next ?? null;
    guard++;
  }
  return order;
}

const pointeur = (target: number | null): string =>
  target === null ? "∅" : `#${target}`;

/** Une carte nœud : [préc. | valeur | suiv.] (préc. seulement si double). */
function NodeCard({
  index,
  node,
  doubly,
  active,
  visited,
  change,
  ghost,
  anim,
}: {
  index: number;
  node: LinkedNode;
  doubly: boolean;
  active: boolean;
  visited: boolean;
  change: LinkedFrame["change"];
  ghost: boolean;
  anim: boolean;
}) {
  return (
    <motion.div
      layout={anim}
      className={[
        "card relative px-1.5 pt-3 pb-2 text-center transition-colors",
        active && !ghost ? "border-accent bg-accent-soft" : "",
        ghost ? "border-dashed opacity-75" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-line bg-paper px-2 py-0.5 font-mono text-xs font-bold text-navy">
        #{index}
      </div>
      {visited && !ghost && (
        <span
          className="absolute -top-2 -right-2 rounded-full border border-line bg-paper px-1.5 text-[10px] font-bold text-ok-ink"
          title="Nœud déjà visité"
        >
          ✓
        </span>
      )}

      <div className="flex items-stretch justify-center overflow-hidden rounded-lg border border-line bg-white/70">
        {doubly && (
          <span className="w-9 border-r border-line px-1 py-2 font-mono text-[11px] text-muted">
            {pointeur(node.prev)}
          </span>
        )}
        <span className="min-w-10 px-2 py-2 font-title text-lg font-bold leading-none text-navy">
          {node.value}
        </span>
        <span className="w-9 border-l border-line px-1 py-2 font-mono text-[11px] text-muted">
          {pointeur(node.next)}
        </span>
      </div>

      {ghost && (
        <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
          détaché
        </div>
      )}

      {change && (
        <motion.div
          key={`${change.link}:${change.from}->${change.to}`}
          initial={anim ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-1.5 rounded-lg border border-[#ffd2ae] bg-accent-soft px-1.5 py-1 text-[11px] font-bold text-accent-ink"
          aria-label={`${change.link} : ${change.from} devient ${change.to}`}
        >
          <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted">
            {change.link}
          </span>
          <span className="line-through decoration-danger/70">{change.from}</span>
          <span className="mx-1" aria-hidden>
            →
          </span>
          {change.to}
        </motion.div>
      )}
    </motion.div>
  );
}

/** Chaîne de nœuds : liste simple ou doublement chaînée, emplacement #k par nœud. */
export function ListVisual({ frame }: { frame: LinkedFrame }) {
  const anim = useAnim();
  const order = chainOrder(frame);
  const inChain = new Set(order);
  const ghosts = frame.nodes
    .map((_, i) => i)
    .filter((i) => !inChain.has(i));
  const visited = new Set(frame.visited);
  const chainText =
    order.map((i) => frame.nodes[i].value).join(" → ") + (order.length > 0 ? " → ∅" : "∅");

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <span className="sr-only">Liste : {chainText}</span>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip chip-accent font-mono">
          tête → {pointeur(frame.head)}
        </span>
        {frame.status === "found" && (
          <span className="chip font-semibold text-ok-ink">✓ valeur trouvée</span>
        )}
        {frame.status === "notfound" && (
          <span className="chip font-semibold text-danger-ink">
            ✕ valeur absente
          </span>
        )}
      </div>

      {order.length === 0 ? (
        <span className="chip border-dashed text-muted">∅ (liste vide)</span>
      ) : (
        <div className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-5 px-1">
          {order.map((idx, pos) => (
            <Fragment key={idx}>
              {pos > 0 && (
                <span className="flex flex-col items-center leading-none" aria-hidden>
                  <span className="text-xl font-bold text-navy">→</span>
                  {frame.doubly && (
                    <span className="text-base font-bold text-muted">←</span>
                  )}
                </span>
              )}
              <NodeCard
                index={idx}
                node={frame.nodes[idx]}
                doubly={frame.doubly}
                active={frame.active === idx}
                visited={visited.has(idx)}
                change={frame.change && frame.change.node === idx ? frame.change : null}
                ghost={false}
                anim={anim}
              />
            </Fragment>
          ))}
          <span className="chip border-dashed text-muted" aria-label="Fin de liste">
            ∅
          </span>
        </div>
      )}

      {ghosts.length > 0 && (
        <div className="flex flex-col items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Hors liste (nœud retiré)
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {ghosts.map((idx) => (
              <NodeCard
                key={idx}
                index={idx}
                node={frame.nodes[idx]}
                doubly={frame.doubly}
                active={false}
                visited={false}
                change={null}
                ghost
                anim={anim}
              />
            ))}
          </div>
        </div>
      )}

      <p className="text-center text-[11px] text-muted">
        {frame.doubly
          ? "Cases : préc. · valeur · suiv. — ∅ = pointeur vide, # = emplacement du nœud."
          : "Cases : valeur · suiv. — ∅ = pointeur vide, # = emplacement du nœud."}
      </p>
    </div>
  );
}
