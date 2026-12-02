import {
  type Counters,
  type CounterKey,
  type Frame,
  type FrameBase,
  emptyCounters,
} from "./types";

/** Champs « métier » d'une image (sans les métadonnées gérées par le recorder). */
export type FrameContent<F extends Frame> = Omit<F, keyof FrameBase | "kind">;

export interface Recorder<F extends Frame> {
  /** images déjà produites, dans l'ordre d'exécution */
  readonly frames: F[];
  /** compteurs courants (mutés par bump) */
  readonly counters: Counters;
  /** lignes affichées par ecrire(...) */
  readonly output: string[];
  /** produit une nouvelle image de simulation */
  push: (anchor: string, explain: string, content: FrameContent<F>) => void;
  /** incrémente un compteur */
  bump: (key: CounterKey, by?: number) => void;
  /** ajoute une ligne à la sortie */
  print: (text: string) => void;
  /** nombre d'images */
  readonly size: number;
}

/**
 * Fabrique un enregistreur d'images pour un type de visualisation donné.
 * Chaque scénario garde sa propre logique métier, le recorder s'occupe du
 * cliché (états immuables) pour rendre la navigation avant/arrière fiable.
 */
export function recorder<F extends Frame>(kind: F["kind"]): Recorder<F> {
  const frames: F[] = [];
  const counters = emptyCounters();
  const output: string[] = [];

  const rec: Recorder<F> = {
    frames,
    counters,
    output,
    get size() {
      return frames.length;
    },
    push(anchor, explain, content) {
      const frame = {
        ...(content as F),
        kind,
        anchor,
        explain,
        counters: { ...counters },
        output: [...output],
      } as F;
      frames.push(frame);
    },
    bump(key, by = 1) {
      counters[key] += by;
    },
    print(text) {
      output.push(text);
    },
  };

  return rec;
}
