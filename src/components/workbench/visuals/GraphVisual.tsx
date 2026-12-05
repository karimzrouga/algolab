"use client";

import { motion } from "motion/react";
import type { GraphFrame } from "@/lib/simulation/types";
import { useAnim } from "@/lib/useAnim";

const NODE_R = 22;
const RADIUS = 96;
const CENTER_X = 170;
const CENTER_Y = 132;

/** Position circulaire : nœud i réparti sur un cercle (i = 0 en haut). */
function position(n: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    pts.push({
      x: CENTER_X + RADIUS * Math.cos(angle),
      y: CENTER_Y + RADIUS * Math.sin(angle),
    });
  }
  return pts;
}

/** Segment entre deux nœuds, raccourci pour ne pas passer sous les cercles. */
function edgeSegment(
  a: { x: number; y: number },
  b: { x: number; y: number },
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: a.x + ux * (NODE_R + 2),
    y1: a.y + uy * (NODE_R + 2),
    x2: b.x - ux * (NODE_R + 2),
    y2: b.y - uy * (NODE_R + 2),
  };
}

const distText = (d: number | null): string => (d === null ? "∞" : String(d));

/** Graphe non orienté : nœuds circulaires, arêtes avec poids, chemin surligné. */
export function GraphVisual({ frame }: { frame: GraphFrame }) {
  const anim = useAnim();
  const pts = position(frame.n);
  const visited = new Set(frame.visited);
  const queued = new Set(frame.queue);
  const marked = new Set(
    frame.marked.map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`)),
  );
  const hasWeights = frame.edges.some((e) => e.weight !== null);

  const key = (u: number, v: number): string =>
    u < v ? `${u}-${v}` : `${v}-${u}`;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <span className="sr-only">
        Graphe de {frame.n} nœud(s) et {frame.edges.length} arête(s).
        {frame.visited.length > 0 &&
          ` Visités : ${frame.visited.join(", ")}.`}
      </span>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="chip chip-accent font-mono">
          nœuds = {frame.n}
        </span>
        <span className="chip font-mono">arêtes = {frame.edges.length}</span>
        {hasWeights && (
          <span className="chip font-mono">graphe pondéré</span>
        )}
        {frame.queue.length > 0 && (
          <span className="chip font-mono">
            file = [{frame.queue.join(", ")}]
          </span>
        )}
        {frame.status === "done" && (
          <span className="chip font-semibold text-ok-ink">✓ terminé</span>
        )}
      </div>

      <div className="max-w-full overflow-x-auto pb-1">
        <div className="relative" style={{ width: 340, height: 264 }}>
          <svg
            className="pointer-events-none absolute inset-0"
            width={340}
            height={264}
            aria-hidden
          >
            {frame.edges.map((e, k) => {
              const a = pts[e.u];
              const b = pts[e.v];
              if (!a || !b) return null;
              const seg = edgeSegment(a, b);
              const on = marked.has(key(e.u, e.v));
              const mx = (seg.x1 + seg.x2) / 2;
              const my = (seg.y1 + seg.y2) / 2;
              return (
                <g key={k}>
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke={on ? "#FF6B1A" : "#b9a06a"}
                    strokeWidth={on ? 3.4 : 2}
                    strokeLinecap="round"
                  />
                  {e.weight !== null && (
                    <>
                      <rect
                        x={mx - 13}
                        y={my - 9}
                        width={26}
                        height={18}
                        rx={9}
                        fill="var(--color-paper)"
                        stroke={on ? "#FF6B1A" : "#b9a06a"}
                        strokeWidth={1.4}
                      />
                      <text
                        x={mx}
                        y={my + 4}
                        textAnchor="middle"
                        className="font-mono"
                        fontSize={11}
                        fontWeight={700}
                        fill="#1c2b4a"
                      >
                        {e.weight}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {pts.map((p, i) => {
            const active = frame.active === i;
            const isVisited = visited.has(i);
            const inQueue = queued.has(i) && !isVisited && !active;
            return (
              <motion.div
                key={i}
                initial={anim ? { opacity: 0, scale: 0.7 } : false}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28 }}
                style={{ left: p.x - NODE_R, top: p.y - NODE_R }}
                className={[
                  "absolute flex flex-col items-center",
                  active ? "z-10" : "",
                ].join(" ")}
              >
                <div
                  className={[
                    "flex items-center justify-center rounded-full border-2 font-title text-base font-bold",
                    active
                      ? "border-accent-ink bg-accent text-navy shadow-[0_0_0_4px_rgba(255,107,26,0.22)]"
                      : isVisited
                        ? "border-ok bg-ok-soft text-ok-ink"
                        : "border-line bg-white text-navy",
                  ].join(" ")}
                  style={{ width: NODE_R * 2, height: NODE_R * 2 }}
                  aria-label={`nœud ${i}${isVisited ? ", visité" : ""}`}
                >
                  {i}
                </div>
                {inQueue && (
                  <span
                    className="absolute -inset-1.5 rounded-full border-2 border-dashed border-accent-ink/70"
                    aria-hidden
                    title="En attente dans la file"
                  />
                )}
                {frame.dist !== null && (
                  <span
                    className={[
                      "absolute -bottom-6 rounded-full border px-1.5 py-px font-mono text-[10px] font-bold",
                      frame.dist[i] === null
                        ? "border-line bg-paper text-muted"
                        : "border-[#c7d8f2] bg-info-soft text-info-ink",
                    ].join(" ")}
                    aria-label={`distance ${distText(frame.dist[i])}`}
                  >
                    d={distText(frame.dist[i])}
                  </span>
                )}
                {isVisited && !active && (
                  <span
                    className="absolute -top-2 -right-2 rounded-full border border-line bg-paper px-1 text-[10px] font-bold text-ok-ink"
                    title="Nœud visité"
                  >
                    ✓
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {frame.path && frame.path.length > 1 && (
        <motion.div
          key={`path:${frame.path.join("-")}`}
          initial={anim ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-lg border border-[#bfe7d2] bg-ok-soft px-2.5 py-1 font-mono text-[11px] font-bold text-ok-ink"
          aria-label={`plus court chemin : ${frame.path.join(" → ")}`}
        >
          chemin = {frame.path.join(" → ")}
        </motion.div>
      )}

      {frame.change && (
        <motion.div
          key={`${frame.change.label}:${frame.change.to}`}
          initial={anim ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-lg border border-[#ffd2ae] bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-ink"
          aria-label={`${frame.change.label} : ${frame.change.from} devient ${frame.change.to}`}
        >
          <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted">
            {frame.change.label}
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
        Graphe non orienté : chaque arête relie deux nœuds dans les deux sens —
        en orange, les arêtes du parcours ou du chemin retenu.
      </p>
    </div>
  );
}
