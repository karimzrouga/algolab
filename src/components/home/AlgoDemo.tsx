"use client";

import { useEffect, useRef, useSyncExternalStore, useState } from "react";
import { useAnim } from "@/lib/useAnim";

const POOL = [5, 2, 8, 1, 9, 3, 6];
const SORTED = [...POOL].sort((a, b) => a - b);
/** Valeurs absentes du tableau : la recherche peut aussi échouer. */
const TARGETS = [...POOL, 4, 7];
const MAX = Math.max(...POOL);

const HOT = "#FF6B1A";
const OK = "#5BC08A";
const COLD = "#DCE3F0";
const BASE = "#AFC3E0";

/** Une image de la démonstration. */
interface DemoStep {
  values: number[];
  /** barres en cours d'examen (orange) */
  hot: number[];
  /** barres définitivement en place ou trouvée (vert) */
  ok: number[];
  /** barres écartées de la fenêtre étudiée (gris clair) */
  cold: number[];
  /** libellé court affiché à droite */
  note: string;
}

interface DemoAlgo {
  id: string;
  label: string;
  caption: string;
  kind: "tri" | "recherche";
  build: (values: number[], target: number) => DemoStep[];
}

const range = (n: number): number[] =>
  Array.from({ length: n }, (_, k) => k);

const shot = (
  values: number[],
  note: string,
  hot: number[] = [],
  ok: number[] = [],
  cold: number[] = [],
): DemoStep => ({ values: [...values], hot, ok, cold, note });

function shuffle(list: number[]): number[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Tri                                                                */
/* ------------------------------------------------------------------ */

function bubble(values: number[]): DemoStep[] {
  const t = [...values];
  const n = t.length;
  const steps: DemoStep[] = [shot(t, "Tableau désordonné")];
  const settled: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      const swap = t[j] > t[j + 1];
      steps.push(
        shot(t, swap ? "À échanger…" : "Déjà en ordre", [j, j + 1], [
          ...settled,
        ]),
      );
      if (swap) {
        [t[j], t[j + 1]] = [t[j + 1], t[j]];
        steps.push(shot(t, "Échange", [j, j + 1], [...settled]));
      }
    }
    settled.push(n - 1 - i);
    steps.push(shot(t, "Le plus grand est en place", [], [...settled]));
  }
  settled.push(0);
  steps.push(shot(t, "Tableau trié ✓", [], [...settled]));
  return steps;
}

function selection(values: number[]): DemoStep[] {
  const t = [...values];
  const n = t.length;
  const steps: DemoStep[] = [shot(t, "Cherche le minimum")];
  const settled: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      const better = t[j] < t[min];
      steps.push(
        shot(
          t,
          better ? "Nouveau minimum !" : "Compare au minimum",
          [min, j],
          [...settled],
        ),
      );
      if (better) min = j;
    }
    if (min !== i) {
      steps.push(shot(t, "Échange avec la position i", [i, min], [...settled]));
      [t[i], t[min]] = [t[min], t[i]];
    }
    settled.push(i);
    steps.push(shot(t, `Position ${i} fixée`, [], [...settled]));
  }
  settled.push(n - 1);
  steps.push(shot(t, "Tableau trié ✓", [], [...settled]));
  return steps;
}

function insertion(values: number[]): DemoStep[] {
  const t = [...values];
  const n = t.length;
  const steps: DemoStep[] = [
    shot(t, "Le premier élément est déjà en place", [], [0]),
  ];
  for (let i = 1; i < n; i++) {
    let j = i;
    steps.push(shot(t, `Prend l'élément ${t[i]}`, [i], range(i)));
    while (j > 0 && t[j - 1] > t[j]) {
      steps.push(shot(t, "Décalage vers la droite", [j - 1, j], range(i)));
      [t[j - 1], t[j]] = [t[j], t[j - 1]];
      j--;
    }
    steps.push(shot(t, `Préfixe de ${i + 1} éléments trié`, [], range(i + 1)));
  }
  steps.push(shot(t, "Tableau trié ✓", [], range(n)));
  return steps;
}

function quick(values: number[]): DemoStep[] {
  const t = [...values];
  const n = t.length;
  const steps: DemoStep[] = [];
  const done: number[] = [];
  const outside = (lo: number, hi: number): number[] =>
    range(n).filter((k) => k < lo || k > hi);

  const sort = (lo: number, hi: number): void => {
    if (lo > hi) return;
    if (lo === hi) {
      done.push(lo);
      steps.push(shot(t, "Sous-table d'un seul élément", [], [...done]));
      return;
    }
    const pivot = t[hi];
    let i = lo;
    steps.push(shot(t, `Pivot = ${pivot}`, [hi], [...done], outside(lo, hi)));
    for (let j = lo; j < hi; j++) {
      const le = t[j] <= pivot;
      steps.push(
        shot(
          t,
          le ? `${t[j]} ≤ pivot` : `${t[j]} > pivot`,
          [j, hi],
          [...done],
          outside(lo, hi),
        ),
      );
      if (le) {
        if (i !== j) {
          [t[i], t[j]] = [t[j], t[i]];
          steps.push(
            shot(
              t,
              "Bascule vers la gauche",
              [i, j],
              [...done],
              outside(lo, hi),
            ),
          );
        }
        i++;
      }
    }
    if (i !== hi) {
      [t[i], t[hi]] = [t[hi], t[i]];
      steps.push(
        shot(
          t,
          "Le pivot prend sa place",
          [i, hi],
          [...done],
          outside(lo, hi),
        ),
      );
    }
    done.push(i);
    steps.push(
      shot(t, `Pivot à l'indice ${i}`, [], [...done], outside(lo, hi)),
    );
    sort(lo, i - 1);
    sort(i + 1, hi);
  };

  sort(0, n - 1);
  steps.push(shot(t, "Tableau trié ✓", [], range(n)));
  return steps;
}

/* ------------------------------------------------------------------ */
/* Recherche                                                           */
/* ------------------------------------------------------------------ */

function sequential(values: number[], target: number): DemoStep[] {
  const steps: DemoStep[] = [shot(values, `Cherche ${target}`)];
  for (let i = 0; i < values.length; i++) {
    steps.push(shot(values, `Indice ${i} : ${values[i]}`, [i]));
    if (values[i] === target) {
      steps.push(shot(values, `Trouvé à l'indice ${i} ✓`, [], [i]));
      return steps;
    }
  }
  steps.push(shot(values, `${target} est absent du tableau`));
  return steps;
}

function binary(values: number[], target: number): DemoStep[] {
  const n = values.length;
  const steps: DemoStep[] = [shot(values, `Cherche ${target}`)];
  let lo = 0;
  let hi = n - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cold = range(n).filter((k) => k < lo || k > hi);
    steps.push(shot(values, `Fenêtre [${lo}..${hi}]`, [mid], [], cold));
    if (values[mid] === target) {
      steps.push(shot(values, `Trouvé à l'indice ${mid} ✓`, [], [mid], cold));
      return steps;
    }
    if (values[mid] < target) {
      steps.push(
        shot(values, `${values[mid]} < ${target} → moitié droite`, [mid], [], cold),
      );
      lo = mid + 1;
    } else {
      steps.push(
        shot(values, `${values[mid]} > ${target} → moitié gauche`, [mid], [], cold),
      );
      hi = mid - 1;
    }
  }
  steps.push(shot(values, `${target} est absent du tableau`));
  return steps;
}

/* ------------------------------------------------------------------ */

const ALGOS: DemoAlgo[] = [
  {
    id: "bulles",
    label: "tri à bulles",
    kind: "tri",
    caption: "Orange : deux voisins comparés · vert : déjà en place.",
    build: (v) => bubble(v),
  },
  {
    id: "selection",
    label: "tri par sélection",
    kind: "tri",
    caption: "Orange : le minimum cherché dans le reste du tableau.",
    build: (v) => selection(v),
  },
  {
    id: "insertion",
    label: "tri par insertion",
    kind: "tri",
    caption: "Orange : l'élément glissé · vert : le préfixe déjà trié.",
    build: (v) => insertion(v),
  },
  {
    id: "rapide",
    label: "tri rapide",
    kind: "tri",
    caption: "Gris : hors de la partition · vert : pivots déjà placés.",
    build: (v) => quick(v),
  },
  {
    id: "sequentielle",
    label: "recherche séquentielle",
    kind: "recherche",
    caption: "Orange : la case examinée · vert : la valeur trouvée.",
    build: (v, t) => sequential(v, t),
  },
  {
    id: "dichotomique",
    label: "recherche dichotomique",
    kind: "recherche",
    caption: "Gris : écarté · orange : le milieu testé · vert : trouvé.",
    build: (v, t) => binary(v, t),
  },
];

interface Run {
  algo: DemoAlgo;
  steps: DemoStep[];
}

const subscribe = () => () => {};
/** Vrai côté client, faux côté serveur : signale la fin de l'hydratation. */
const isHydrated = () => true;
const isServer = () => false;

/** Première démonstration : déterministe, c'est elle qui est rendue par le serveur. */
const initialRun = (): Run => ({
  algo: ALGOS[0],
  steps: ALGOS[0].build(POOL, 6),
});

/**
 * Cycle suivant : un algorithme différent du précédent, au hasard.
 * Appelé uniquement dans le minuteur (jamais pendant le rendu).
 */
function nextRun(previousId: string): Run {
  const pool = ALGOS.filter((a) => a.id !== previousId);
  const algo = pool[Math.floor(Math.random() * pool.length)] ?? ALGOS[0];
  const values = algo.kind === "tri" ? shuffle(POOL) : SORTED;
  const target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
  return { algo, steps: algo.build(values, target) };
}

/**
 * Démonstration de la page d'accueil : un algorithme au hasard à chaque
 * cycle (tri ou recherche), rejoué en boucle.
 *
 * Optimisations : étapes précalculées une seule fois par cycle, cadence
 * adaptative (chaque démo dure ~7 s quelle que soit sa longueur), couleurs
 * calculées à la construction plutôt qu'à chaque rendu, minuteur suspendu
 * hors écran et animations coupées par `useAnim`.
 */
export function AlgoDemo() {
  const anim = useAnim();
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [run, setRun] = useState<Run>(initialRun);
  const [i, setI] = useState(0);
  const nRef = useRef(0);
  // Le serveur ignore la préférence de mouvement : il rend la première image
  // et le client fait pareil pendant l'hydratation. Le réglage (animations
  // coupées → état final) n'est appliqué qu'ensuite, sinon React signale un
  // décalage de texte (#418).
  const ready = useSyncExternalStore(subscribe, isHydrated, isServer);

  const { algo, steps } = run;
  const len = steps.length;
  const intervalMs = Math.round(Math.min(700, Math.max(170, 7500 / len)));

  // Ne tourne que si la carte est visible : aucune CPU dépensée hors écran.
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!anim || !visible) return;
    const id = window.setInterval(() => {
      let n = nRef.current + 1;
      if (n >= len) {
        n = 0;
        setRun(nextRun(algo.id));
      }
      nRef.current = n;
      setI(n);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [anim, visible, run, algo.id, len, intervalMs]);

  // animations désactivées → on affiche directement l'état final
  const step = ready ? (anim ? steps[i] : steps[len - 1]) : steps[0];
  const hot = new Set(step.hot);
  const ok = new Set(step.ok);
  const cold = new Set(step.cold);

  return (
    <div
      ref={hostRef}
      className="card pattern-circuit p-4 sm:p-5"
      aria-label={`Démonstration : ${algo.label}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span key={algo.id} className="chip chip-accent demo-in">
          Démo · {algo.label}
        </span>
        <span key={`n-${algo.id}`} className="demo-in text-[11px] font-semibold text-muted">
          {step.note}
        </span>
      </div>
      <div className="flex h-40 items-end gap-2 sm:gap-3">
        {step.values.map((v, idx) => (
          <div
            key={idx}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1"
          >
            <span className="text-[11px] font-bold text-navy">{v}</span>
            <div
              className="w-full max-w-9 rounded-t-md border border-black/5 transition-all duration-500"
              style={{
                height: `${Math.max(8, (v / MAX) * 72)}%`,
                background: ok.has(idx)
                  ? OK
                  : hot.has(idx)
                    ? HOT
                    : cold.has(idx)
                      ? COLD
                      : BASE,
              }}
            />
            <span className="text-[10px] font-semibold text-muted">{idx}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">{algo.caption}</p>
    </div>
  );
}
