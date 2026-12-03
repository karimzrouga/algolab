"use client";

import { motion } from "motion/react";
import type { TreeFrame, TreeNode } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

interface Pos {
  c: number;
  r: number;
}

/**
 * Positionnement : colonne = rang infixe (gauche → droite donc trié pour un
 * arbre binaire de recherche), ligne = profondeur.
 */
function layoutTree(root: number | null, nodes: TreeNode[]): Map<number, Pos> {
  const pos = new Map<number, Pos>();
  let col = 0;
  const walk = (i: number | null, depth: number): void => {
    if (i === null || nodes[i] === undefined) return;
    walk(nodes[i].left, depth + 1);
    pos.set(i, { c: col, r: depth });
    col++;
    walk(nodes[i].right, depth + 1);
  };
  walk(root, 0);
  return pos;
}

const CARD_W = 56;
const CARD_H = 52;
const CELL_W = 84;
const CELL_H = 96;
const PAD = 24;

/** Nœud de l'arbre : valeur + badge d'emplacement, ✓ si déjà traité. */
function TreeNodeCard({
  index,
  node,
  active,
  visited,
  fresh,
  anim,
  x,
  y,
}: {
  index: number;
  node: TreeNode;
  active: boolean;
  visited: boolean;
  fresh: boolean;
  anim: boolean;
  x: number;
  y: number;
}) {
  return (
    <motion.div
      initial={anim && fresh ? { opacity: 0, scale: 0.6 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      style={{ left: x, top: y }}
      className={[
        "absolute flex flex-col items-center",
        active ? "z-10" : "",
      ].join(" ")}
    >
      <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-line bg-paper px-1.5 font-mono text-[10px] font-bold text-navy">
        #{index}
      </span>
      <div
        className={[
          "flex items-center justify-center rounded-xl border-2 font-title text-lg font-bold",
          active
            ? "border-accent-ink bg-accent text-navy shadow-[0_0_0_4px_rgba(255,107,26,0.22)]"
            : visited
              ? "border-ok bg-ok-soft text-ok-ink"
              : "border-line bg-white text-navy",
        ].join(" ")}
        style={{ width: CARD_W, height: CARD_H }}
        aria-label={`nœud ${index}, valeur ${node.value}`}
      >
        {node.value}
      </div>
      {visited && !active && (
        <span
          className="absolute -top-2.5 -right-2.5 rounded-full border border-line bg-paper px-1 text-[10px] font-bold text-ok-ink"
          title="Nœud déjà traité"
        >
          ✓
        </span>
      )}
    </motion.div>
  );
}

/** Arbre binaire : nœuds reliés par des flèches, position infixe × profondeur. */
export function TreeVisual({ frame }: { frame: TreeFrame }) {
  const anim = useAnim();
  const pos = layoutTree(frame.root, frame.nodes);
  const visited = new Set(frame.visited);

  const cols = pos.size > 0 ? Math.max(...[...pos.values()].map((p) => p.c)) + 1 : 0;
  const rows = pos.size > 0 ? Math.max(...[...pos.values()].map((p) => p.r)) + 1 : 1;
  const width = cols * CELL_W + PAD * 2;
  const height = rows * CELL_H + PAD * 2;

  const center = (p: Pos): [number, number] => [
    PAD + p.c * CELL_W + CELL_W / 2,
    PAD + p.r * CELL_H + CARD_H / 2,
  ];

  const edges: { from: [number, number]; to: [number, number] }[] = [];
  for (const [i, p] of pos) {
    const node = frame.nodes[i];
    for (const child of [node.left, node.right]) {
      if (child !== null && pos.has(child)) {
        edges.push({ from: center(p), to: center(pos.get(child)!) });
      }
    }
  }

  const rootLabel =
    frame.root === null ? "∅ (arbre vide)" : `#${frame.root}`;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <span className="sr-only">
        Arbre binaire de {frame.nodes.length} nœud(s), racine {rootLabel}.
      </span>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip chip-accent font-mono">racine → {rootLabel}</span>
        <span className="chip font-mono">nœuds = {frame.nodes.length}</span>
        {frame.status === "found" && (
          <span className="chip font-semibold text-ok-ink">✓ valeur trouvée</span>
        )}
        {frame.status === "notfound" && (
          <span className="chip font-semibold text-danger-ink">✕ valeur absente</span>
        )}
        {frame.status === "done" && (
          <span className="chip font-semibold text-ok-ink">✓ terminé</span>
        )}
      </div>

      {frame.root === null ? (
        <span className="chip border-dashed text-muted">∅ (arbre vide)</span>
      ) : (
        <div className="max-w-full overflow-x-auto pb-1">
          <div className="relative" style={{ width, height }}>
            <svg
              className="pointer-events-none absolute inset-0"
              width={width}
              height={height}
              aria-hidden
            >
              <defs>
                <marker
                  id="tree-arrow"
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M0 0 8 4 0 8z" fill="#b9a06a" />
                </marker>
              </defs>
              {edges.map((e, k) => (
                <line
                  key={k}
                  x1={e.from[0]}
                  y1={e.from[1] + CARD_H / 2 - 2}
                  x2={e.to[0]}
                  y2={e.to[1] - CARD_H / 2 - 6}
                  stroke="#b9a06a"
                  strokeWidth={2}
                  markerEnd="url(#tree-arrow)"
                />
              ))}
            </svg>
            {[...pos.entries()].map(([i, p]) => (
              <TreeNodeCard
                key={i}
                index={i}
                node={frame.nodes[i]}
                active={frame.active === i}
                visited={visited.has(i)}
                fresh={frame.change?.node === i}
                anim={anim}
                x={PAD + p.c * CELL_W}
                y={PAD + p.r * CELL_H}
              />
            ))}
          </div>
        </div>
      )}

      {frame.change && (
        <motion.div
          key={`${frame.change.node}:${frame.change.link}:${frame.change.to}`}
          initial={anim ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-lg border border-[#ffd2ae] bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink"
          aria-label={`${frame.change.link} : ${frame.change.from} devient ${frame.change.to}`}
        >
          <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted">
            {frame.change.link}
          </span>
          <span className="line-through decoration-danger/70">
            {frame.change.from}
          </span>
          <span className="mx-1" aria-hidden>
            →
          </span>
          {frame.change.to}
        </motion.div>
      )}

      <p className="text-center text-[11px] text-muted">
        Arbre binaire : chaque nœud a au plus deux enfants — gauche à gauche,
        droite à droite ; les nœuds sont rangés de la plus petite à la plus
        grande valeur.
      </p>
    </div>
  );
}
