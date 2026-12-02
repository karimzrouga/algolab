export type BoxState =
  | "default"
  | "active"
  | "compared"
  | "swapped"
  | "visited"
  | "sorted"
  | "discarded"
  | "found";

/** Classes d'une case (tableau / matrice / chaîne) selon son état. */
export function boxClass(state: BoxState): string {
  const base =
    "flex h-12 w-14 items-center justify-center rounded-lg border-2 font-mono text-base font-semibold transition-colors sm:text-lg";
  switch (state) {
    case "active":
      return `${base} border-accent-ink bg-accent text-navy shadow-[0_0_0_4px_rgba(255,107,26,0.22)]`;
    case "swapped":
      return `${base} border-accent bg-accent-soft text-accent-ink`;
    case "compared":
      return `${base} border-accent bg-accent-soft text-accent-ink`;
    case "found":
      return `${base} border-ok bg-ok-soft text-ok-ink`;
    case "visited":
      return `${base} border-[#c7d8f2] bg-info-soft text-info-ink`;
    case "sorted":
      return `${base} border-[#bfe7d2] bg-ok-soft text-ok-ink`;
    case "discarded":
      return `${base} border-line bg-[#efece2] text-muted/70 line-through`;
    default:
      return `${base} border-line bg-white text-navy`;
  }
}

/** État visuel prioritaire d'une case de tableau. */
export function cellState(
  i: number,
  opts: {
    active?: number | null;
    compared?: [number, number] | null;
    swapped?: [number, number] | null;
    visited?: number[];
    sorted?: number[];
    discarded?: number[];
    found?: number | null;
  },
): BoxState {
  if (opts.active === i) return "active";
  if (opts.swapped?.includes(i)) return "swapped";
  if (opts.compared?.includes(i)) return "compared";
  if (opts.found === i) return "found";
  if (opts.discarded?.includes(i)) return "discarded";
  if (opts.visited?.includes(i)) return "visited";
  if (opts.sorted?.includes(i)) return "sorted";
  return "default";
}

/** Légende commune des couleurs (transmise aussi par le texte, jamais seule). */
export function Legend({ compact = false }: { compact?: boolean }) {
  const items: { label: string; cls: string }[] = [
    { label: "en cours", cls: "bg-accent border-accent-ink" },
    { label: "comparée", cls: "bg-accent-soft border-accent" },
    { label: "visitée", cls: "bg-info-soft border-[#c7d8f2]" },
    { label: "trouvée / triée", cls: "bg-ok-soft border-ok" },
    { label: "éliminée", cls: "bg-[#efece2] border-line" },
  ];
  return (
    <ul
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-muted ${
        compact ? "" : "justify-center"
      }`}
    >
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={`inline-block h-3 w-3 rounded border ${it.cls}`}
          />
          {it.label}
        </li>
      ))}
    </ul>
  );
}
